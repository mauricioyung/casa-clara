import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rooms, tour, walls, canStand, move } from '../js/plan.mjs';

test('footprints, elevations and all tour cameras fit the plan', () => {
  const areas = [];
  for (const { bounds: [x1, x2, z1, z2], shot: [x, z] } of Object.values(rooms)) {
    areas.push((x2 - x1) * (z2 - z1));
    assert.ok(x > x1 && x < x2 && z > z1 && z < z2);
    assert.ok(canStand(x, z), `Blocked camera at ${x}, ${z}`);
  }
  assert.deepEqual(areas, [54, 36, 36, 30, 24, 60]);
  assert.deepEqual(Object.values(rooms).map(room => room.height), [5.4, 5.4, 3, 3, 3, undefined]);
  assert.equal(new Set(tour).size, 6);
});

test('solid walls, glass, water and furniture stop movement even with a large step', () => {
  assert.ok(move({ x: 0, z: -5 }, 0, -3).z >= -5.7);
  assert.ok(move({ x: 0, z: -6.5 }, 0, -4).z >= -7);
  assert.ok(move({ x: -4, z: -4.5 }, 0, 3).z <= -3.85);
  assert.ok(move({ x: 2.5, z: 4.45 }, 2, 0).x <= 2.59);
  assert.ok(move({ x: 3, z: -7 }, 0, -3).z >= -8.45);
});

test('south, interior and two north openings allow walking in both directions', () => {
  for (const [x, z, dx, dz] of [
    [1, 7.15, 0, -1.6], [-4.5, 0.66, 0, -1.4], [0.25, 0.6, 0, -1.2],
    [5.5, 0.6, 0, -1.2], [-2.2, 3.2, 1.2, 0], [3, 3, 1, 0],
    [-6.15, 0.65, 0, -1.3], [-2.55, 0.65, 0, -1.3],
    [4.22, 0.65, 0, -1.3], [6.76, 0.42, 0, -0.76],
    [-4, -5.4, 0, -1.1], [4, -5.4, 0, -1.1],
  ]) {
    const end = move({ x, z }, dx, dz);
    assert.ok(Math.hypot(end.x - x - dx, end.z - z - dz) < 0.001, `Blocked route ${x}, ${z}`);
    const start = move(end, -dx, -dz);
    assert.ok(Math.hypot(start.x - x, start.z - z) < 0.001);
  }
});

test('only the approved spans widen and the laboratory keeps its partitions', () => {
  const divider = walls.find(({ axis, at }) => axis === 'x' && at === 0);
  assert.deepEqual(divider.gaps, [[-6.8, -2.15, 3], [-0.5, 1], [3.86, 7.12, 3]]);
  for (const [start, dx, dz] of [
    [{ x: -0.95, z: 0.65 }, 0, -1.3],
    [{ x: 1.7, z: 0.65 }, 0, -1.3],
    [{ x: -1.9, z: 1.35 }, 0.85, 0],
    [{ x: 3.1, z: 4.1 }, 0.85, 0],
  ]) {
    const stop = move(start, dx, dz);
    assert.ok(Math.hypot(stop.x - start.x, stop.z - start.z) < 0.5);
  }
});

test('garden windows provide views without adding walkable exits', () => {
  const glazing = walls.filter(wall => wall.windows);
  assert.deepEqual(glazing.map(({ axis, at }) => [axis, at]), [['x', 6], ['z', -7.5], ['z', 7.5]]);
  for (const wall of glazing) {
    for (const [a, b, sill, head] of wall.windows) {
      assert.ok(a >= wall.start && a < b && b <= wall.end && sill > 0 && sill < head && head < wall.height);
      assert.ok(wall.gaps.every(([left, right]) => b <= left || a >= right));
    }
  }
  assert.ok(move({ x: -6.5, z: 1.36 }, -2, 0).x >= -7.2);
  assert.ok(move({ x: 6.9, z: 5 }, 2, 0).x <= 7.2);
  assert.ok(move({ x: -0.72, z: 5.25 }, 0, 2).z <= 5.7);
});
