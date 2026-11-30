import { walls, solidSections } from './plan.mjs';

export function buildHouse(T, scene) {
  const material = (color, roughness = 0.78, extras = {}) =>
    new T.MeshStandardMaterial({ color, roughness, ...extras });
  const textured = (base, grain, mineral = false) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    let seed = 71;
    const random = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
    for (let i = 0; i < 1450; i++) {
      const x = random() * 256;
      const y = random() * 256;
      ctx.strokeStyle = i % 2 ? '#f8e0bb0c' : '#34241614';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 8, y + 1, x + 17, y + grain / 4, x + grain, y + 2);
      ctx.stroke();
    }
    if (mineral) {
      for (let i = 0; i < 24; i++) {
        const y = random() * 256;
        ctx.strokeStyle = i % 3 ? '#6c514416' : '#fff5da35';
        ctx.lineWidth = 0.45 + random() * 1.45;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(80, y + 11, 165, y - 13, 256, y + 3);
        ctx.stroke();
      }
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return material(0xffffff, 0.77, { map });
  };
  const cream = textured('#E9DFCF', 19);
  const wood = textured('#503527', 150);
  const stone = textured('#B5A58D', 28, true);
  const jade = textured('#485747', 8);
  const leather = textured('#A26A46', 12);
  const brass = material(0xa58959, 0.39, { metalness: 0.48 });
  const graphite = material(0x303331);
  const bronze = material(0x61432f, 0.4, { metalness: 0.48 });
  const linen = textured('#DBC9AC', 7);
  const ember = material(0xffae56, 0.7, { emissive: 0xff701e, emissiveIntensity: 1.2 });
  const glass = material(0xafd0c7, 0.16, { transparent: true, opacity: 0.16, depthWrite: false });
  const glow = material(0xffe2a9, 0.55, { emissive: 0xe6a662, emissiveIntensity: 0.46 });
  const screen = material(0x283d42, 0.48, { emissive: 0x31474c, emissiveIntensity: 0.27 });
  const lawn = textured('#667355', 13);
  const gravel = textured('#87745b', 15);
  const water = material(0x537a72, 0.29, { metalness: 0.28 });
  const foliage = [0x47633d, 0x344e36, 0x6c804a, 0x81894d].map(color => material(color));
  const books = [0xa8855a, 0x53604b, 0xc8b99c, 0x754b35, 0xd1c1a8, 0x38483e].map(color => material(color));
  const geometries = {
    box: new T.BoxGeometry(),
    round: new T.SphereGeometry(0.5, 16, 12),
    cylinder: new T.CylinderGeometry(0.5, 0.5, 1, 24),
  };
  const roof = new T.Group();
  const cutaway = new T.Group();
  scene.add(roof, cutaway);
  roof.visible = false;
  function mesh(shape, finish, x, y, z, w, h, d, group = scene) {
    const part = new T.Mesh(geometries[shape], finish);
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.castShadow = finish !== glass && finish !== glow;
    part.receiveShadow = part.castShadow;
    group.add(part);
    return part;
  }
  const box = (...args) => mesh('box', ...args);
  const soft = (...args) => mesh('round', ...args);
  const cylinder = (...args) => mesh('cylinder', ...args);
  function line(finish, a, b, width) {
    const delta = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const part = cylinder(finish, ...a.map((v, i) => (v + b[i]) / 2), width, delta.length(), width);
    part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
  }
  function ring(finish, x, y, z, radius, tube, arc = Math.PI * 2) {
    const part = new T.Mesh(new T.TorusGeometry(radius, tube, 9, 48, arc), finish);
    part.position.set(x, y, z);
    scene.add(part);
    return part;
  }

  box(stone, 0, -0.17, 0, 15, 0.31, 12);
  // Large-format flush stone joints keep a continuous floor between rooms.
  for (let x = -6.75; x < 7.5; x += 1.5) for (let z = -5.25; z < 6; z += 1.5) {
    const tile = box(stone, x, -0.016, z, 1.495, 0.031, 1.495);
    tile.castShadow = false;
  }
  box(stone, 1, -0.04, 6.75, 2, 0.07, 1.5);
  for (let z = 7.73; z <= 9.5; z += 0.56) box(stone, 1, -0.054, z, 1.82, 0.077, 0.48);
  box(gravel, 0, -0.22, -1, 22, 0.12, 24);

  function segment(wall, a, b, finish, y, h, thickness, group = scene) {
    const size = b - a;
    const center = (a + b) / 2;
    return wall.axis === 'x'
      ? box(finish, center, y, wall.at, size, h, thickness, group)
      : box(finish, wall.at, y, center, thickness, h, size, group);
  }
  for (const wall of walls) {
    const group = (wall.at === 6 && wall.axis === 'x') || (wall.at === 7.5 && wall.axis === 'z') ? cutaway : scene;
    const windows = wall.windows ?? [];
    const cuts = [...wall.gaps, ...windows].sort(([a], [b]) => a - b);
    for (const [a, b] of solidSections({ ...wall, gaps: cuts })) {
      segment(wall, a, b, wall.glass ? glass : cream, wall.height / 2, wall.height, wall.glass ? 0.048 : 0.18, group);
      if (!wall.glass) segment(wall, a, b, wood, 0.075, 0.15, 0.208, group);
    }
    for (const [a, b, sill, head] of windows) {
      segment(wall, a, b, cream, sill / 2, sill, 0.18, group);
      segment(wall, a, b, wood, 0.075, 0.15, 0.208, group);
      segment(wall, a, b, cream, (head + wall.height) / 2, wall.height - head, 0.18, group);
      segment(wall, a, b, glass, (sill + head) / 2, head - sill, 0.035, group);
      for (const y of [sill, head]) segment(wall, a, b, graphite, y, 0.055, 0.19, group);
      for (const x of [a, (a + b) / 2, b]) {
        segment(wall, x - 0.025, x + 0.025, graphite, (sill + head) / 2, head - sill, 0.19, group);
      }
    }
    for (const [a, b, clearHeight] of wall.gaps) {
      const opening = clearHeight ?? (wall.glass ? 3.05 : 2.5);
      // Reveal the full span in the roofless view and restore the tall wall above it during the walk.
      segment(wall, a, b, wall.glass ? glass : cream, (opening + wall.height) / 2,
        wall.height - opening, 0.14, clearHeight ? roof : group);
      if (clearHeight) continue;
      for (const edge of [a, b]) segment(wall, edge - 0.028, edge + 0.028, graphite, opening / 2, opening, 0.19, group);
      segment(wall, a, b, graphite, opening, 0.06, 0.18, group);
    }
    if (wall.glass) {
      for (const [a, b] of solidSections(wall)) {
        const panels = Math.ceil((b - a) / 1.38);
        for (let i = 0; i <= panels; i++) {
          const x = a + (b - a) * i / panels;
          segment(wall, x - 0.028, x + 0.028, graphite, 2.7, 5.4, 0.14);
        }
      }
      segment(wall, -7.5, 7.5, graphite, 5.35, 0.1, 0.2);
    }
  }
  for (const [z, height] of [[-3, 5.4], [3, 3]]) {
    box(wood, 0, height + 0.08, z, 15.25, 0.16, 6.18, roof);
    for (let x = -7.45; x < 7.5; x += 0.29) box(wood, x, height - 0.046, z, 0.17, 0.09, 6.01, roof);
  }
  for (const offset of [0.16, 0.235]) {
    const mark = ring(brass, 0.98, 2.76, 6.1, offset, 0.024, 1.55 * Math.PI);
    mark.rotation.z = Math.PI * 0.225;
  }

  function chair(x, z, rotation = 0, upholstery = leather, wide = false) {
    const group = new T.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotation;
    scene.add(group);
    const w = wide ? 1 : 0.66;
    const d = wide ? 0.86 : 0.64;
    box(wood, 0, 0.38, 0, w, 0.12, d, group);
    soft(upholstery, 0, 0.49, -0.02, w * 1.03, 0.26, d, group);
    const back = soft(upholstery, 0, 0.78, d * 0.41, w * 1.04, 0.76, 0.24, group);
    back.rotation.x = 0.16;
    for (const a of [-1, 1]) {
      if (wide) box(wood, a * 0.46, 0.61, 0, 0.09, 0.09, d, group);
      for (const b of [-1, 1]) box(graphite, a * w * 0.37, 0.18, b * d * 0.32, 0.067, 0.36, 0.067, group);
    }
    for (const part of [...group.children]) scene.attach(part);
    scene.remove(group);
  }
  function worktop(x, z, w, d, h, finish, oval = false) {
    if (oval) cylinder(finish, x, h - 0.047, z, w, 0.094, d);
    else box(finish, x, h - 0.047, z, w, 0.094, d);
    for (const sign of [-1, 1]) {
      box(wood, x + sign * w * 0.32, (h - 0.09) / 2, z, 0.16, h - 0.09, d * 0.69);
    }
  }
  function shelves(x, z, modules, tiers) {
    const depth = 0.5;
    for (let i = 0; i <= modules; i++) box(wood, x, 0.31 + tiers * 0.24, z + i * 0.9, depth, tiers * 0.48, 0.045);
    for (let j = 0; j <= tiers; j++) {
      box(wood, x, 0.33 + j * 0.48, z + modules * 0.45, depth, 0.051, modules * 0.9);
      if (j < tiers) box(glow, x + (x < 0 ? 0.25 : -0.25), 0.31 + j * 0.48, z + modules * 0.45, 0.018, 0.018, modules * 0.88);
      if (j === tiers) continue;
      for (let i = 0; i < modules; i++) for (let k = 0; k < 5; k++) {
        if ((i + j * 2 + k * 3) % 7 === 0 || (x < 0 && i === 2 && j >= tiers - 2)) continue;
        const h = 0.22 + ((i + j + k * 2) % 5) * 0.033;
        box(books[(i * 3 + j + k) % books.length], x, 0.36 + j * 0.48 + h * 0.5, z + i * 0.9 + 0.15 + k * 0.13, 0.32, h, 0.093);
      }
    }
  }

  function signature(x, y, z, rotation, width) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#263c33';
    ctx.fillRect(0, 0, 512, 128);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e9d5a5';
    ctx.font = '48px Georgia, serif';
    ctx.fillText('Casa Clara', 256, 82);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const sign = new T.Mesh(new T.PlaneGeometry(width, width / 4),
      new T.MeshBasicMaterial({ map }));
    sign.position.set(x, y, z);
    sign.rotation.y = rotation;
    scene.add(sign);
  }

  function shelfPlant(x, y, z) {
    cylinder(stone, x, y + 0.074, z, 0.19, 0.15, 0.19);
    for (let i = 0; i < 5; i++) {
      soft(foliage[i % 4], x + Math.sin(i * 2) * 0.14, y + 0.18 + i % 3 * 0.055,
        z + Math.cos(i * 2) * 0.17, 0.18, 0.23, 0.18).rotation.z = Math.sin(i) * 0.55;
    }
  }

  // E01 · Executivo
  worktop(-4, -3.1, 2.8, 1.1, 0.74, wood, true);
  cylinder(wood, -4, 0.65, -3.1, 2.72, 0.068, 1.04);
  chair(-4, -1.96);
  shelves(-7.19, -5.35, 5, 7);
  box(graphite, -6.924, 2.06, -1.91, 0.065, 1.04, 1.58);
  box(screen, -6.88, 2.06, -1.91, 0.025, 0.99, 1.53);
  signature(-6.85, 2.06, -1.91, Math.PI / 2, 1.46);
  for (const z of [-4.89, -3.98, -1.31]) shelfPlant(-6.91, 3.71, z);
  box(graphite, -4, 0.95, -3.35, 0.62, 0.37, 0.045);
  box(screen, -4, 0.95, -3.32, 0.58, 0.32, 0.018);
  box(jade, -4.47, 0.752, -3.04, 0.23, 0.024, 0.30);
  box(brass, -4.32, 0.772, -3.05, 0.012, 0.014, 0.19);
  box(wood, -4.94, 0.758, -3.11, 0.35, 0.036, 0.35);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2 === 0) {
    box(stone, -5.086 + i * 0.042, 0.78, -3.256 + j * 0.042, 0.042, 0.009, 0.042);
  }
  cylinder(brass, -4.99, 0.765, -3.4, 0.2, 0.048, 0.2);
  line(brass, [-4.99, 0.78, -3.4], [-4.98, 1.16, -3.42], 0.023);
  soft(brass, -4.98, 1.17, -3.42, 0.28, 0.15, 0.24);
  cylinder(cream, -3.02, 0.86, -3.18, 0.21, 0.24, 0.21);
  line(wood, [-3.02, 0.94, -3.18], [-3.02, 1.25, -3.18], 0.035);
  for (let i = 0; i < 7; i++) soft(foliage[i % 4], -3.02 + Math.sin(i * 2) * 0.12, 1.2 + i % 3 * 0.09, -3.18 + Math.cos(i * 2) * 0.11, 0.16, 0.15, 0.13);
  for (const rotation of [0, 0.9, 1.8]) ring(brass, -6.99, 2.96, -3.16, 0.145, 0.015).rotation.y = rotation;
  soft(bronze, -7.07, 3.45, -3.16, 0.23, 0.36, 0.15).rotation.z = -0.46;
  ring(glow, -4, 3.39, -3.1, 0.86, 0.035).rotation.x = Math.PI / 2;
  for (const x of [-4.77, -3.23]) line(brass, [x, 3.39, -3.1], [x, 5.39, -3.1], 0.015);

  // E02 · Biblioteca
  shelves(7.2, -5.65, 5, 9);
  box(jade, 7.173, 2.26, -0.55, 0.11, 1.35, 0.86);
  signature(7.11, 2.45, -0.55, -Math.PI / 2, 0.82);
  for (const z of [-5.27, -2.74, -1.23]) shelfPlant(6.97, 4.66, z);
  chair(6.12, -4.93, -0.35, leather, true);
  cylinder(wood, 6.77, 0.48, -4.3, 0.42, 0.07, 0.42);
  cylinder(brass, 6.77, 0.23, -4.3, 0.18, 0.43, 0.18);
  for (const z of [-3.72, -3.12]) line(brass, [6.66, 0.05, z], [7.02, 3.22, z - 0.19], 0.036);
  for (let i = 0; i < 10; i++) {
    const y = 0.23 + i * 0.3;
    line(brass, [6.66 + y * 0.112, y, -3.72 - y * 0.06], [6.66 + y * 0.112, y, -3.12 - y * 0.06], 0.035);
  }
  soft(leather, 5.9, 0.34, -4.22, 0.57, 0.21, 0.54);
  cylinder(graphite, 5.9, 0.13, -4.22, 0.33, 0.26, 0.33);
  soft(stone, 6.77, 0.72, -4.3, 0.28, 0.28, 0.28);
  ring(brass, 6.77, 0.72, -4.3, 0.166, 0.014).rotation.z = 0.35;
  box(linen, 5.97, 0.016, -4.74, 2.4, 0.027, 2.2);

  // E03 · Lounge
  box(linen, -5.28, 0.018, 3.18, 3.6, 0.034, 3.7);
  box(jade, -6.65, 0.34, 3.05, 1.02, 0.45, 2.8);
  box(jade, -7.02, 0.79, 3.05, 0.24, 0.73, 2.8);
  for (const z of [1.78, 4.32]) soft(jade, -6.63, 0.62, z, 1.02, 0.42, 0.28);
  for (const z of [2.19, 3.05, 3.91]) {
    soft(jade, -6.56, 0.62, z, 0.91, 0.25, 0.82);
    soft(linen, -6.85, 0.86, z, 0.25, 0.42, 0.58).rotation.z = 0.24;
  }
  signature(-4.85, 1.94, 5.886, Math.PI, 1.78);
  box(linen, -6.04, 0.024, 3.18, 0.022, 0.038, 3.55);
  box(linen, -4.06, 0.024, 3.18, 0.022, 0.038, 3.55);
  worktop(-4.9, 2.95, 1.4, 0.8, 0.43, stone, true);
  box(wood, -4.8, 0.446, 2.98, 0.32, 0.031, 0.23);
  box(stone, -4.75, 0.47, 2.98, 0.23, 0.02, 0.17);
  box(stone, -1.65, 0.55, 5.15, 0.27, 1.1, 1.63);
  box(graphite, -1.801, 0.54, 5.15, 0.026, 0.36, 1.44);
  box(glow, -1.822, 0.467, 5.15, 0.02, 0.06, 1.34);
  for (let i = 0; i < 13; i++) {
    const h = 0.047 + Math.abs(Math.sin(i * 2.4)) * 0.16;
    soft(i % 3 ? ember : glow, -1.836, 0.48 + h / 2, 4.53 + i * 0.103, 0.036, h, 0.08);
  }
  for (let i = 0; i < 24; i++) {
    box(i % 3 ? linen : stone, -5.28, 0.036, 1.4 + i * 0.152, 3.46, 0.004, 0.026);
  }

  // E04 · Laboratório
  worktop(0.55, 3, 2.4, 1.1, 0.82, wood);
  chair(0.45, 4.08, 0, linen);
  for (let i = 0; i < 5; i++) box([linen, jade, leather, stone, brass][i], -0.38 + i * 0.4, 0.832, 2.89, 0.31, 0.024, 0.38);
  box(wood, 3.12, 0.4, 4.93, 0.65, 0.8, 1.45);
  box(stone, 3.12, 0.826, 4.93, 0.66, 0.055, 1.46);
  for (let i = 0; i < 4; i++) box([wood, linen, jade, stone][i], 3.09, 0.87 + i * 0.032, 4.66, 0.36 - i * 0.03, 0.028, 0.39 - i * 0.02);
  for (const z of [4.47, 4.93, 5.39]) box(brass, 2.786, 0.61, z, 0.025, 0.025, 0.16);
  // Mount the gallery across the south wall above the entrance.
  box(graphite, 1.6, 2.74, 5.875, 3, 0.34, 0.08, cutaway);
  box(screen, 1.6, 2.74, 5.823, 2.95, 0.29, 0.022, cutaway);
  for (let i = 0; i < 7; i++) box(i % 2 ? brass : jade, 0.35 + i * 0.41, 2.74, 5.807, 0.22, 0.045 + i % 3 * 0.044, 0.013, cutaway);

  box(wood, 2.62, 1.79, 5.872, 1.12, 0.7, 0.064, cutaway);
  for (let i = 0; i < 6; i++) {
    box([linen, stone, jade][i % 3], 2.29 + i % 3 * 0.31, 1.62 + Math.floor(i / 3) * 0.32,
      5.825, 0.24, 0.25, 0.02, cutaway);
    box(brass, 2.29 + i % 3 * 0.31, 1.57 + Math.floor(i / 3) * 0.32,
      5.81, 0.16, 0.012, 0.008, cutaway);
  }
  ring(glow, 0.55, 2.61, 3, 0.62, 0.026).rotation.x = Math.PI / 2;

  // E05 · Café
  box(wood, 7.1, 0.47, 2.2, 0.7, 0.94, 3);
  box(stone, 7.1, 0.98, 2.2, 0.75, 0.09, 3);
  for (let i = 0; i < 4; i++) {
    box(brass, 6.737, 0.75, 1.04 + i * 0.77, 0.025, 0.028, 0.19);
    if (i < 3) box(graphite, 6.747, 0.47, 1.42 + i * 0.78, 0.012, 0.81, 0.019);
  }
  for (const height of [1.54, 1.92]) {
    box(wood, 7.25, height, 2.6, 0.35, 0.05, 1.95);
    box(glow, 7.108, height - 0.032, 2.6, 0.025, 0.013, 1.87);
    for (let i = 0; i < 6; i++) cylinder(i % 2 ? stone : linen, 7.22, height + 0.107, 1.81 + i * 0.26, 0.13 + i % 2 * 0.03, 0.17, 0.13);
  }
  box(graphite, 7.1, 1.25, 1.36, 0.39, 0.45, 0.68);
  box(brass, 6.895, 1.26, 1.36, 0.035, 0.24, 0.53);
  box(graphite, 6.82, 1.079, 1.36, 0.24, 0.07, 0.66);
  for (const z of [1.19, 1.48]) {
    cylinder(brass, 6.83, 1.22, z, 0.1, 0.12, 0.1);
    cylinder(linen, 6.72, 1.145, z, 0.09, 0.09, 0.09);
  }
  for (let i = 0; i < 34; i++) {
    box(wood, 6.739, 0.46, 0.77 + i * 0.086, 0.039, 0.79, 0.045);
  }
  line(graphite, [5, 2.99, 3], [5, 2.37, 3], 0.021);
  soft(bronze, 5, 2.28, 3, 0.59, 0.28, 0.59);
  cylinder(glow, 5, 2.194, 3, 0.49, 0.025, 0.49);
  for (const z of [2.43, 2.71, 2.99]) {
    cylinder(linen, 7.06, 1.073, z, 0.14, 0.092, 0.14);
    ring(linen, 7.06, 1.081, z + 0.07, 0.036, 0.012).rotation.y = Math.PI / 2;
  }
  cylinder(wood, 5, 0.72, 3, 0.9, 0.08, 0.9);
  cylinder(brass, 5, 0.35, 3, 0.12, 0.7, 0.12);
  cylinder(wood, 5, 0.025, 3, 0.55, 0.05, 0.55);
  chair(5, 2.1, Math.PI);
  chair(5, 3.9);
  cylinder(linen, 5, 0.817, 3, 0.15, 0.11, 0.15);

  // E06 · Jardim
  box(stone, 8.92, 0.024, -0.51, 2.28, 0.08, 6.7);
  box(water, 8.92, 0.072, -0.51, 1.95, 0.024, 6.26);
  box(stone, 0.75, 0.84, -9.73, 2.75, 1.68, 0.27);
  box(graphite, 0.75, 1.34, -9.561, 1.22, 0.075, 0.15);
  for (let i = 0; i < 18; i++) {
    box(glass, 0.17 + i * 0.068, 0.67, -9.48 - i % 3 * 0.014,
      0.068, 1.31 + i % 3 * 0.018, 0.029);
  }
  box(lawn, 0, -0.075, -8, 15, 0.14, 4);
  for (let i = 0; i < 17; i++) {
    box(stone, -7 + i * 0.88, 0.007, -6.56 + Math.sin(i * 0.7) * 0.1,
      0.63 + i % 3 * 0.067, 0.025, 0.78 + i % 4 * 0.055).rotation.y = Math.sin(i * 2.4) * 0.12;
  }
  box(graphite, 0, -0.024, -9.15, 11.25, 0.09, 1.03);
  box(water, 0, 0.014, -9.15, 10.98, 0.026, 0.83);
  for (let i = 0; i < 14; i++) box(water, Math.sin(i * 4) * 4.9, 0.033, -9.48 + (i % 6) * 0.13, 0.6 + (i % 3) * 0.47, 0.005, 0.02);
  for (const z of [-8.65, -6.93]) box(stone, 6.72, 0.22, z, 0.37, 0.44, 0.25);
  for (const x of [6.4, 6.54, 6.68, 6.82, 6.96]) box(wood, x, 0.48, -7.79, 0.12, 0.09, 1.99);
  line(wood, [0, 0, -7.58], [-0.22, 1.4, -7.54], 0.36);
  line(wood, [-0.22, 1.4, -7.54], [0.35, 2.88, -7.59], 0.24);
  for (let i = 0; i < 7; i++) {
    const x = Math.sin(i * 2.4) * 1.4;
    const z = -7.58 + Math.cos(i * 2.4) * 0.83;
    const y = 2.72 + i % 3 * 0.38;
    line(wood, [-0.13, 1.65 + i % 3 * 0.21, -7.54], [x, y, z], 0.095);
    for (let k = 0; k < 5; k++) {
      soft(foliage[(i + k) % 4], x + Math.sin(k * 4) * 0.44, y + k % 3 * 0.21, z + Math.cos(k * 4) * 0.43, 0.53 + k * 0.1, 0.28 + (k % 3) * 0.08, 0.51 + k * 0.09);
    }
  }
  for (let i = 0; i < 28; i++) {
    const x = -7.17 + i * 0.531;
    for (let k = 0; k < 4; k++) {
      const leaf = soft(foliage[(i + k) % 4], x + Math.sin(i * 5 + k) * 0.22,
        0.32 + (i % 3) * 0.15 + k * 0.11, -9.75 + Math.sin(k * 2) * 0.15,
        0.3 + (i % 2) * 0.15, 0.51 + i % 3 * 0.17, 0.35);
      leaf.rotation.z = Math.sin(i + k) * 0.61;
    }
    if (i % 2) continue;
    const z = -8.22 + Math.sin(i * 2) * 0.28;
    for (let k = 0; k < 5; k++) {
      const leaf = soft(foliage[(i + k) % 4], x + (k - 2) * 0.095, 0.17 + k % 2 * 0.16, z + Math.cos(k * 2) * 0.14, 0.12, 0.54, 0.22);
      leaf.rotation.z = (k - 2) * 0.42;
    }
  }

  // A narrow planted screen inside the north boundary frames the garden.
  for (const x of [-6.9, -5.8, -3.9, -1.7, 1.9, 4.1, 5.3, 7.1]) {
    const height = 1.28 + Math.abs(Math.sin(x * 5)) * 0.68;
    line(wood, [x, 0, -9.8], [x + 0.14, height, -9.72], 0.053);
    for (let j = 0; j < 9; j++) {
      const leaf = soft(foliage[j % 4], x + Math.sin(j * 3) * 0.35,
        height * 0.47 + j * 0.1, -9.77 + Math.sin(j * 7) * 0.13, 0.57, 0.39, 0.28);
      leaf.rotation.z = Math.sin(j + x) * 0.65;
    }
  }

  // Side planting joins the north courtyard to the two beds framing the south entrance.
  for (const x of [-8.92, 8.92]) box(lawn, x, -0.076, -0.3, 2.83, 0.14, 19.37);
  box(lawn, -4.22, -0.076, 7.83, 8.04, 0.14, 3.65);
  box(lawn, 5.22, -0.076, 7.83, 6.04, 0.14, 3.65);

  function understory(x, z, size, phase) {
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + phase;
      const leaf = soft(foliage[(i + phase) % 4], x + Math.cos(angle) * size * 0.28,
        size * (0.24 + (i % 3) * 0.07), z + Math.sin(angle) * size * 0.28,
        size * 0.27, size * (0.63 - (i % 2) * 0.12), size * 0.29);
      leaf.rotation.set(-Math.sin(angle) * 0.88, angle, Math.cos(angle) * 0.88);
    }
  }

  function gardenTree(x, z, height, phase) {
    line(wood, [x, 0, z], [x - 0.12, height * 0.68, z], height * 0.065);
    for (let i = 0; i < 5; i++) {
      const angle = i * 2.4 + phase;
      const bx = x + Math.cos(angle) * height * 0.19;
      const bz = z + Math.sin(angle) * height * 0.19;
      const by = height * (0.67 + (i % 3) * 0.077);
      line(wood, [x - 0.08, height * 0.48, z], [bx, by, bz], height * 0.028);
      soft(foliage[(i + phase) % 4], bx, by + 0.08, bz, height * 0.45, height * 0.28, height * 0.41);
      soft(foliage[(i + 1 + phase) % 4], bx + 0.12, by + 0.24, bz - 0.09,
        height * 0.34, height * 0.22, height * 0.34);
    }
  }

  for (const side of [-1, 1]) {
    for (let i = 0; i < 26; i++) {
      const z = -9.28 + i * 0.72;
      if (side > 0 && z > -4.1 && z < 3.1) continue;
      understory(side * (8.58 + (i % 3) * 0.48), z, 0.74 + (i % 4) * 0.23, i);
    }
    for (const [i, z] of [-7.4, -1.72, 2.78, 6.74].entries()) {
      if (side > 0 && z > -4.1 && z < 3.1) continue;
      gardenTree(side * (9.08 + (i % 2) * 0.43), z, (side < 0 ? 3.9 : 3.12) + (i % 2) * 0.4, i);
    }
  }
  for (const [left, right] of [[-7.55, -0.57], [2.57, 7.55]]) {
    for (let i = 0; i < 13; i++) {
      const x = left + i * (right - left) / 12;
      understory(x, 6.78 + (i % 3) * 0.87, 0.7 + (i % 4) * 0.22, i);
    }
  }
  for (const side of [-1, 1]) {
    for (const [i, z] of [0.94, 3.92, 5.65].entries()) {
      if (side > 0 && z < 3.1) continue;
      understory(side * 8.09, z, 1.28 + i * 0.13, i + 1);
    }
  }
  for (const [i, x] of [-6.9, -5.1, -3.7, -1.4, 1.9, 4.3].entries()) {
    understory(x, -7.41 - i % 2 * 0.41, 0.58 + i % 3 * 0.26, i);
  }
  gardenTree(-2.25, 8.3, 2.9, 2);
  gardenTree(-0.76, 7.18, 2.36, 3);
  gardenTree(4.47, 8.43, 2.76, 1);

  const hemisphere = new T.HemisphereLight(0xeceaff, 0xb79c75, 2.4);
  const sun = new T.DirectionalLight(0xffe6c2, 2.1);
  sun.position.set(-3, 11, -13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 44 });
  sun.shadow.normalBias = 0.03;
  const lamps = [
    [-4, 3.18, -3.1, 18], [6.25, 3.1, -3.2, 14], [-4.9, 2.56, 3, 12],
    [0.55, 2.64, 3, 14], [5.5, 2.6, 2.75, 12], [0.3, 0.64, -8.03, 6],
    [-2.1, 0.54, 5.15, 3], [-4.8, 0.32, -7.24, 2.3], [4.5, 0.32, -7.3, 2.3],
  ].map(([x, y, z, intensity], i) => {
    if (i > 0 && i < 4) cylinder(glow, x, y + 0.15, z, 0.32, 0.045, 0.32);
    if (i === 5 || i > 6) {
      cylinder(graphite, x, 0.12, z, 0.13, 0.24, 0.13);
      cylinder(glow, x, 0.247, z, 0.095, 0.026, 0.095);
    }
    const lamp = new T.PointLight(0xffcf91, intensity, 9);
    lamp.position.set(x, y, z);
    scene.add(lamp);
    return { lamp, intensity };
  });
  scene.add(sun, hemisphere);
  scene.background = new T.Color();
  function light(mode) {
    const night = mode === 'night';
    const dusk = mode === 'evening';
    hemisphere.intensity = night ? 0.8 : dusk ? 1.53 : 1.96;
    sun.intensity = night ? 0.08 : dusk ? 1.65 : 2.4;
    sun.color.set(dusk ? 0xffb173 : 0xffe6c2);
    sun.position.set(dusk ? -12 : -3, dusk ? 6 : 11, -13);
    glow.emissiveIntensity = night ? 0.78 : dusk ? 0.62 : 0.36;
    scene.background.set(night ? 0x283d4b : dusk ? 0xdbb28b : 0xcdd8cc);
    for (const { lamp, intensity } of lamps) lamp.intensity = intensity * (night ? 2.1 : dusk ? 0.78 : 0.38);
  }

  // Batch repeated opaque parts by geometry/material. Groups with animated visibility stay separate.
  for (const group of [scene, roof, cutaway]) {
    const buckets = new Map();
    for (const part of group.children) {
      if (!part.isMesh || part.material.transparent || !Object.values(geometries).includes(part.geometry)) continue;
      const key = [part.geometry.id, part.material.id, part.castShadow].join('/');
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(part);
    }
    for (const parts of buckets.values()) {
      if (parts.length < 3) continue;
      const first = parts[0];
      const batch = new T.InstancedMesh(first.geometry, first.material, parts.length);
      batch.castShadow = first.castShadow;
      batch.receiveShadow = first.receiveShadow;
      parts.forEach((part, i) => {
        part.updateMatrix();
        batch.setMatrixAt(i, part.matrix);
      });
      group.remove(...parts);
      group.add(batch);
    }
  }
  return { roof, cutaway, light };
}
