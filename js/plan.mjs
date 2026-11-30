export const rooms = {
  office: { name: 'Executivo', bounds: [-7.5, 1.5, -6, 0], height: 5.4, shot: [-1.85, -0.6, -4.8, -5.4, 0.105], color: '#cdb99b' },
  library: { name: 'Biblioteca', bounds: [1.5, 7.5, -6, 0], height: 5.4, shot: [4, -0.85, 5.8, -5.1, 0.055], color: '#d7cbb5' },
  lounge: { name: 'Lounge', bounds: [-7.5, -1.5, 0, 6], height: 3, shot: [-3.2, 4.9, -7.25, 0.85], color: '#b4bba5' },
  lab: { name: 'Laboratório', bounds: [-1.5, 3.5, 0, 6], height: 3, shot: [-0.75, 1.1, 0.35, 5.4], color: '#c4cbc0' },
  cafe: { name: 'Café', bounds: [3.5, 7.5, 0, 6], height: 3, shot: [4.05, 5.48, 7.25, 1.4], color: '#d0bda1' },
  garden: { name: 'Jardim', bounds: [-7.5, 7.5, -10, -6], shot: [-6.45, -6.65, 1.55, -8.5, 0.205], color: '#94a687' },
};

export const tour = ['lab', 'lounge', 'office', 'garden', 'library', 'cafe'];

// Each gap has a start, end and, for unframed openings, a clear height in metres.
export const walls = [
  { axis: 'x', at: 6, start: -7.5, end: 7.5, height: 3, gaps: [[0, 2]], windows: [[-1.23, -0.21, 1.02, 2.48]] },
  { axis: 'x', at: 0, start: -7.5, end: 7.5, height: 5.4, gaps: [[-6.8, -2.15, 3], [-0.5, 1], [3.86, 7.12, 3]] },
  { axis: 'x', at: -6, start: -7.5, end: 7.5, height: 5.4, gaps: [[-5.55, -2.5], [2.5, 5.5]], glass: true },
  ...[-7.5, 7.5].flatMap(at => [
    { axis: 'z', at, start: -6, end: 0, height: 5.4, gaps: [] },
    { axis: 'z', at, start: 0, end: 6, height: 3, gaps: [],
      windows: at < 0 ? [[1.28, 4.72, 1.15, 2.62]] : [[3.38, 5.57, 1.1, 2.6]] },
  ]),
  { axis: 'z', at: 1.5, start: -6, end: 0, height: 5.4, gaps: [] },
  ...[-1.5, 3.5].map(at => ({ axis: 'z', at, start: 0, end: 6, height: 3, gaps: [[2, 4]] })),
];

export function solidSections({ start, end, gaps }) {
  return gaps.map(([a], i) => [i ? gaps[i - 1][1] : start, a])
    .concat([[gaps.at(-1)?.[1] ?? start, end]]);
}

export const obstacles = walls.flatMap(wall => solidSections(wall).map(([a, b]) =>
  wall.axis === 'x' ? [a, b, wall.at - 0.09, wall.at + 0.09] : [wall.at - 0.09, wall.at + 0.09, a, b]
));
obstacles.push(
  [-5.4, -2.6, -3.65, -2.55], [-4.35, -3.65, -2.35, -1.55], [-7.5, -6.85, -5.4, -0.65],
  [6.9, 7.5, -5.7, -0.6], [5.6, 6.65, -5.45, -4.4], [6.5, 6.9, -3.93, -3.05], [6.54, 6.99, -4.52, -4.08],
  [-7.15, -6.1, 1.65, 4.45], [-5.6, -4.2, 2.55, 3.35], [-6.6, -3.1, 5.75, 5.975],
  [-0.65, 1.75, 2.45, 3.55], [2.8, 3.45, 4.2, 5.65], [0.12, 0.78, 3.75, 4.42],
  [6.75, 7.45, 0.7, 3.7], [4.55, 5.45, 2.55, 3.45], [4.65, 5.35, 1.75, 2.45], [4.65, 5.35, 3.55, 4.25],
  [-5.6, 5.6, -9.65, -8.65], [-0.63, 0.63, -8.1, -7.05], [6.3, 7.2, -8.75, -6.8],
);

export function canStand(x, z) {
  const radius = 0.22;
  return Math.abs(x) <= 7.5 - radius && z >= -10 + radius && z <= 7.45 &&
    (z <= 6.09 || (x >= -radius && x <= 2 + radius)) &&
    obstacles.every(([left, right, north, south]) =>
      x <= left - radius || x >= right + radius || z <= north - radius || z >= south + radius);
}

export function move({ x, z }, dx, dz) {
  // Small steps prevent tunnelling and separate axes allow sliding along walls.
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
  for (let step = 0; step < steps; step++) {
    if (canStand(x + dx / steps, z)) x += dx / steps;
    if (canStand(x, z + dz / steps)) z += dz / steps;
  }
  return { x, z };
}

export function roomAt(x, z) {
  return Object.keys(rooms).find(key => {
    const [left, right, north, south] = rooms[key].bounds;
    return x >= left && x <= right && z >= north && z <= south;
  });
}
