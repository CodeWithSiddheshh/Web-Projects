import * as THREE from "three";
import { randomGenerator } from "./materials.js";
import { furnish } from "./furnishing.js";
import { placeModel } from "./assets.js";
import { createFoliage, placeTrees } from "./vegetation.js";
import {
  coastalBedroom,
  coastalLiving,
  outdoorSeat,
  outdoorTable,
} from "./coastal-interiors.js";

const cube = new THREE.BoxGeometry(1, 1, 1);
const sphere = new THREE.IcosahedronGeometry(1, 1);
const dummy = new THREE.Object3D();
const rounded = new Map();

export function builders(group) {
  const batches = new Map();
  function box(material, x, y, z, w, h, d, yaw = 0, cast = true, tilt = 0) {
    const batchKey = material.uuid + cast;
    if (material.transparent) {
      const mesh = new THREE.Mesh(cube, material);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      mesh.rotation.set(0, yaw, tilt);
      group.add(mesh);
      return mesh;
    }
    if (!batches.has(batchKey))
      batches.set(batchKey, { material, cast, boxes: [] });
    batches.get(batchKey).boxes.push([x, y, z, w, h, d, yaw, tilt]);
  }
  function mesh(geometry, material, x, y, z, yaw = 0, cast = true) {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    object.rotation.y = yaw;
    object.castShadow = cast;
    object.receiveShadow = true;
    group.add(object);
    return object;
  }
  function bevel(material, x, y, z, w, h, d, radius = 0.04, yaw = 0) {
    const key = [w, h, d, radius].join(",");
    if (!rounded.has(key)) {
      const s = new THREE.Shape();
      const a = w / 2 - radius;
      const b = d / 2 - radius;
      s.moveTo(-a, -b);
      s.lineTo(a, -b);
      s.lineTo(a, b);
      s.lineTo(-a, b);
      s.closePath();
      const geometry = new THREE.ExtrudeGeometry(s, {
        depth: h - 2 * radius,
        bevelEnabled: true,
        bevelThickness: radius,
        bevelSize: radius,
        bevelSegments: 3,
        curveSegments: 3,
        steps: 1,
      });
      geometry.rotateX(-Math.PI / 2);
      geometry.translate(0, -h / 2 + radius, 0);
      rounded.set(key, geometry);
    }
    return mesh(rounded.get(key), material, x, y, z, yaw);
  }
  function finish() {
    for (const { material, cast, boxes } of batches.values()) {
      const instances = new THREE.InstancedMesh(cube, material, boxes.length);
      boxes.forEach(([x, y, z, w, h, d, yaw, tilt], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, yaw, tilt);
        dummy.scale.set(w, h, d);
        dummy.updateMatrix();
        instances.setMatrixAt(i, dummy.matrix);
      });
      instances.castShadow = cast;
      instances.receiveShadow = true;
      group.add(instances);
    }
    batches.clear();
  }
  return { box, mesh, bevel, finish };
}

export function glazing(
  builder,
  m,
  x,
  z,
  width,
  bottom,
  height,
  count,
  alongX = true,
) {
  const { box } = builder;
  const spacing = width / count;
  const put = (material, offset, y, span, h, thick, cast = true) =>
    box(
      material,
      x + (alongX ? offset : 0),
      y,
      z + (alongX ? 0 : offset),
      alongX ? span : thick,
      h,
      alongX ? thick : span,
      0,
      cast,
    );
  for (let i = 0; i < count; i++) {
    put(
      m.glass,
      (i + 0.5) * spacing - width / 2,
      bottom + height / 2,
      spacing - 0.052,
      height - 0.08,
      0.026,
      false,
    );
  }
  for (let i = 0; i <= count; i++)
    put(
      m.frame,
      i * spacing - width / 2,
      bottom + height / 2,
      0.052,
      height,
      0.079,
    );
  for (const y of [bottom + 0.028, bottom + height - 0.028])
    put(m.frame, 0, y, width, 0.056, 0.082);
}

export function ashlar(builder, m, x, z, width, start, height, alongX = true) {
  const courses = Math.round(height / 0.38);
  const course = height / courses;
  const rand = randomGenerator(Math.round((x + 40) * 90 + z * 8));
  for (let row = 0; row < courses; row++) {
    let pos = -width / 2;
    while (pos < width / 2 - 0.006) {
      const length = Math.min(width / 2 - pos, 0.66 + rand() * 1.64);
      const middle = pos + length / 2;
      builder.box(
        rand() < 0.14 ? m.darkStone : m.stone,
        x + (alongX ? middle : 0),
        start + (row + 0.5) * course,
        z + (alongX ? 0 : middle),
        alongX ? Math.max(0.006, length - 0.012) : 0.23,
        course - 0.009,
        alongX ? 0.23 : Math.max(0.006, length - 0.012),
      );
      pos += length;
    }
  }
}

export function pave(builder, material, x, z, w, d, y, columns, rows) {
  const cellX = w / columns;
  const cellZ = d / rows;
  for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
      builder.box(
        material,
        x - w / 2 + (i + 0.5) * cellX,
        y,
        z - d / 2 + (j + 0.5) * cellZ,
        cellX - 0.015,
        0.075,
        cellZ - 0.014,
        0,
        false,
      );
    }
  }
}

function planting(group, m) {
  const trees = new THREE.Group();
  trees.name = "Courtyard trees";
  group.add(trees);
  const foliage = createFoliage();
  placeTrees(
    trees,
    m,
    foliage,
    [
      [-6.19, 0, 0.48, 3.65],
      [6.16, 0, 1.54, 4.2],
      [6.22, 0, 7.17, 2.78],
      [-6.26, 0, 3.2, 2.56],
      [-6.12, 0, 8.96, 2.92],
    ],
    273,
    false,
  );

  const rand = randomGenerator(138);
  const colors = [0x425638, 0x5c7245, 0x697c4d, 0x956c93, 0xe5d9cb, 0xc49e60];
  const groups = colors.map(() => []);
  const beds = [
    [-4.85, 10.23, 1.75, 0.4],
    [6.44, 9.53, 0.26, 0.68],
    [-6.33, 2.0, 0.39, 2.4],
    [6.32, 3.1, 0.34, 3.45],
    [-5.3, -0.38, 0.74, 0.45],
    [4.74, -1.12, 1.16, 0.21],
    [-0.91, 2.49, 0.92, 0.27],
  ];
  for (const [x, z, a, b] of beds)
    for (let i = 0; i < 26; i++) {
      const theta = rand() * Math.PI * 2,
        radius = Math.sqrt(rand());
      const xx = x + Math.cos(theta) * a * radius,
        zz = z + Math.sin(theta) * b * radius;
      const size = 0.074 + rand() * 0.21;
      groups[i % 3].push([
        xx,
        0.06 + size * 0.53,
        zz,
        size,
        size * (0.65 + rand() * 0.22),
        size * 0.88,
      ]);
      if (i % 3 === 0) {
        for (let j = 0; j < 4; j++)
          groups[3 + ((i / 3) % 3)].push([
            xx + (rand() - 0.5) * size,
            0.14 + size * 0.88 + rand() * 0.12,
            zz + (rand() - 0.5) * size,
            0.055,
            0.045,
            0.055,
          ]);
      }
    }
  groups.forEach((plants, index) => {
    const material = new THREE.MeshStandardMaterial({
      color: colors[index],
      roughness: 0.92,
    });
    const batch = new THREE.InstancedMesh(sphere, material, plants.length);
    plants.forEach(([x, y, z, a, b, c], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, rand() * 6, 0);
      dummy.scale.set(a, b, c);
      dummy.updateMatrix();
      batch.setMatrixAt(i, dummy.matrix);
    });
    batch.castShadow = true;
    batch.receiveShadow = true;
    group.add(batch);
  });
}

function pathStone(b, material, x, z, index) {
  const rand = randomGenerator(1244 + index);
  const outline = new THREE.Shape();
  for (let i = 0; i < 9; i++) {
    const angle = (i * Math.PI * 2) / 9;
    const radius = 0.81 + rand() * 0.19;
    const px = Math.cos(angle) * radius * (index % 2 ? 0.68 : 0.8);
    const pz = Math.sin(angle) * radius * (index % 2 ? 0.41 : 0.47);
    if (i === 0) outline.moveTo(px, pz);
    else outline.lineTo(px, pz);
  }
  outline.closePath();
  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: 0.043,
    bevelEnabled: true,
    bevelSize: 0.034,
    bevelThickness: 0.023,
    bevelSegments: 2,
    steps: 1,
  });
  geometry.rotateX(-Math.PI / 2);
  return b.mesh(geometry, material, x, 0.017, z, (rand() - 0.5) * 0.54);
}

function glassGuard(b, m, x, z, length, alongX = true) {
  const sections = Math.ceil(length / 1.24);
  const span = length / sections;
  const put = (material, offset, y, width, height, depth) =>
    b.box(
      material,
      x + (alongX ? offset : 0),
      y,
      z + (alongX ? 0 : offset),
      alongX ? width : depth,
      height,
      alongX ? depth : width,
      0,
      false,
    );
  put(m.frame, 0, 3.239, length, 0.076, 0.068);
  put(m.frame, 0, 4.247, length, 0.04, 0.046);
  for (let i = 0; i < sections; i++)
    put(
      m.railGlass,
      (i + 0.5) * span - length / 2,
      3.753,
      span - 0.011,
      0.978,
      0.019,
    );
}

function pitchedRoof(b, m) {
  const x = -0.78;
  const z = -4.48;
  const eave = 5.75;
  const half = 4.33;
  const rise = 1.65;
  const slope = Math.atan2(rise, half);
  const width = Math.hypot(half, rise);
  const depth = 6.13;
  const gable = new THREE.Shape();
  const wallHalf = 4.045;
  gable.moveTo(-wallHalf, 0);
  gable.lineTo(wallHalf, 0);
  gable.lineTo(wallHalf, rise * (1 - wallHalf / half));
  gable.lineTo(0, rise);
  gable.lineTo(-wallHalf, rise * (1 - wallHalf / half));
  gable.closePath();
  const infill = new THREE.ExtrudeGeometry(gable, {
    depth: 0.19,
    bevelEnabled: false,
  });
  for (const wallZ of [-7.302, -1.865])
    b.mesh(infill, m.ivoryPlaster, x, eave - 0.031, wallZ);
  b.box(m.ivoryPlaster, x, 5.698, z, 8.11, 0.111, 5.62);
  for (const sign of [-1, 1]) {
    const slopeX = x + (sign * half) / 2;
    b.box(
      m.ivoryPlaster,
      x + sign * (wallHalf - 0.08),
      5.769,
      z,
      0.182,
      0.226,
      5.6,
    );
    b.box(
      m.walnut,
      slopeX,
      eave + rise / 2 - 0.04,
      z,
      width + 0.036,
      0.112,
      depth,
      0,
      true,
      -sign * slope,
    );
    b.box(
      m.zinc,
      slopeX,
      eave + rise / 2 + 0.031,
      z,
      width + 0.048,
      0.054,
      depth,
      0,
      true,
      -sign * slope,
    );
    for (let i = 0; i < 18; i++)
      b.box(
        m.zincSeam,
        slopeX,
        eave + rise / 2 + 0.069,
        z - depth / 2 + 0.115 + i * 0.348,
        width - 0.023,
        0.032,
        0.015,
        0,
        true,
        -sign * slope,
      );
    for (const end of [-1, 1])
      b.box(
        m.zincSeam,
        slopeX,
        eave + rise / 2 - 0.035,
        z + (end * depth) / 2,
        width,
        0.155,
        0.051,
        0,
        true,
        -sign * slope,
      );
    b.box(
      m.zincSeam,
      x + sign * (half + 0.024),
      eave - 0.012,
      z,
      0.119,
      0.106,
      depth + 0.035,
    );
    b.box(
      m.zincSeam,
      x + sign * (wallHalf - 0.037),
      4.455,
      -7.287,
      0.054,
      2.42,
      0.061,
    );
    b.box(
      m.zincSeam,
      x + (sign * (half + wallHalf)) / 2,
      5.669,
      -7.287,
      half - wallHalf,
      0.057,
      0.063,
    );
  }
  b.box(m.zincSeam, x, eave + rise + 0.067, z, 0.182, 0.067, depth + 0.024);
}

function fittedKitchen(b, group, m, models) {
  const steel = new THREE.MeshStandardMaterial({
    color: 0xc3c9ca,
    metalness: 0.68,
    roughness: 0.31,
  });
  const black = new THREE.MeshStandardMaterial({
    color: 0x232626,
    metalness: 0.3,
    roughness: 0.22,
  });
  const enamel = new THREE.MeshStandardMaterial({
    color: 0xaaa49a,
    roughness: 0.49,
  });
  const floor = 0.256;
  const back = -6.74;
  const side = 5.98;

  // Both runs use the same cabinet construction, with the return facing into the aisle.
  function cabinets(
    x,
    z,
    widths,
    { height = 0.72, y = 0.48, returnRun = false } = {},
  ) {
    const width = widths.reduce((sum, panel) => sum + panel, 0);
    const depth = height < 0.55 ? 0.35 : 0.62;
    const yaw = returnRun ? -Math.PI / 2 : 0;
    const body = (material, u, v, w, h, d, offset = 0) =>
      b.box(
        material,
        returnRun ? x - offset : x + u,
        floor + v,
        returnRun ? z + u : z + offset,
        w,
        h,
        d,
        yaw,
      );
    body(m.darkWood, width * 0.5, y, width, height, depth);
    if (height > 0.55)
      body(m.dark, width * 0.5, 0.064, width, 0.116, depth - 0.12, -0.045);
    let cursor = 0;
    for (const panel of widths) {
      const center = cursor + panel * 0.5;
      body(
        m.oak,
        center,
        y,
        panel - 0.018,
        height - 0.016,
        0.028,
        depth * 0.5 + 0.012,
      );
      body(
        m.bronze,
        center,
        y + height * 0.33,
        panel * 0.4,
        0.015,
        0.022,
        depth * 0.5 + 0.038,
      );
      cursor += panel;
    }
  }

  const fridge = 1.43;
  b.bevel(steel, fridge, floor + 1.076, back, 0.89, 2.15, 0.67, 0.025);
  b.box(black, fridge, floor + 1.12, back + 0.338, 0.856, 2.02, 0.018);
  for (const x of [fridge - 0.217, fridge + 0.217])
    b.box(steel, x, floor + 1.452, back + 0.36, 0.416, 1.353, 0.039);
  for (const [y, h] of [
    [0.331, 0.329],
    [0.653, 0.295],
  ])
    b.box(steel, fridge, floor + y, back + 0.362, 0.851, h, 0.04);
  for (const x of [fridge - 0.046, fridge + 0.046])
    b.box(m.frame, x, floor + 1.36, back + 0.397, 0.018, 0.53, 0.026);
  for (const y of [0.443, 0.756])
    b.box(m.frame, fridge, floor + y, back + 0.397, 0.61, 0.018, 0.026);

  cabinets(1.91, back, [0.66, 0.66, 0.57]);
  cabinets(4.57, back, [0.55, 0.53, 0.62]);
  cabinets(side, -6.38, [0.41], { returnRun: true });
  cabinets(side, -5.97, [0.58], { height: 0.62, y: 0.43, returnRun: true });
  cabinets(side, -5.39, [0.43, 0.44], { returnRun: true });
  b.box(m.marble, 4.094, floor + 0.868, back, 4.368, 0.063, 0.704);
  b.box(m.marble, side, floor + 0.868, -6.18, 0.704, 0.063, 0.42);
  b.box(m.marble, side, floor + 0.868, -4.96, 0.704, 0.063, 0.88);
  for (const x of [side - 0.276, side + 0.276])
    b.box(m.marble, x, floor + 0.868, -5.68, 0.152, 0.063, 0.56);
  b.box(steel, side, floor + 0.757, -5.68, 0.43, 0.019, 0.59);
  for (const x of [side - 0.212, side + 0.212])
    b.box(steel, x, floor + 0.811, -5.68, 0.022, 0.112, 0.59);
  for (const z of [-5.968, -5.392])
    b.box(steel, side, floor + 0.811, z, 0.427, 0.112, 0.022);
  b.box(
    black,
    side,
    floor + 0.771,
    -5.69,
    0.058,
    0.009,
    0.058,
    Math.PI / 4,
    false,
  );
  b.box(m.frame, 6.252, floor + 1.011, -5.68, 0.029, 0.258, 0.029);
  b.box(m.frame, 6.151, floor + 1.134, -5.68, 0.226, 0.026, 0.029);
  b.box(m.frame, 6.052, floor + 1.106, -5.68, 0.027, 0.071, 0.029);

  const hob = 4.155;
  b.box(black, hob, floor + 0.463, back, 0.844, 0.746, 0.638);
  b.box(steel, hob, floor + 0.764, back + 0.331, 0.809, 0.121, 0.048);
  b.box(black, hob, floor + 0.487, back + 0.332, 0.778, 0.361, 0.05);
  b.box(m.frame, hob, floor + 0.635, back + 0.378, 0.641, 0.022, 0.044);
  b.box(
    enamel,
    hob,
    floor + 0.435,
    back + 0.359,
    0.642,
    0.121,
    0.006,
    0,
    false,
  );
  for (const x of [hob - 0.3, hob + 0.3])
    b.box(m.frame, x, floor + 0.764, back + 0.361, 0.047, 0.047, 0.018);
  b.box(black, hob, floor + 0.904, back, 0.807, 0.015, 0.506);
  const burner = new THREE.RingGeometry(0.097, 0.1, 32).rotateX(-Math.PI / 2);
  for (const x of [hob - 0.203, hob + 0.203])
    for (const z of [back - 0.118, back + 0.118]) {
      b.mesh(burner, enamel, x, floor + 0.914, z, 0, false);
    }

  b.box(m.marble, 4.1, floor + 1.21, -7.035, 4.36, 0.69, 0.044);
  b.box(m.marble, 6.285, floor + 1.21, -5.76, 0.044, 0.69, 2.51);
  cabinets(1.91, back - 0.14, [0.56, 0.6, 0.62], { height: 0.45, y: 1.792 });
  cabinets(4.66, back - 0.14, [0.56, 0.56, 0.5], { height: 0.45, y: 1.792 });
  cabinets(side + 0.15, -6.66, [0.55, 0.56, 0.55], {
    height: 0.45,
    y: 1.792,
    returnRun: true,
  });
  b.bevel(steel, hob, floor + 1.646, back - 0.03, 0.857, 0.106, 0.498, 0.025);
  b.box(steel, hob, floor + 2.045, back - 0.106, 0.329, 0.72, 0.29);
  b.box(black, hob, floor + 1.587, back - 0.03, 0.55, 0.008, 0.261, 0, false);
  for (const x of [hob - 0.31, hob + 0.31])
    b.box(
      m.lamp,
      x,
      floor + 1.586,
      back - 0.005,
      0.115,
      0.009,
      0.051,
      0,
      false,
    );
  for (const [x, width] of [
    [2.79, 1.69],
    [5.46, 1.53],
  ])
    b.box(m.lamp, x, floor + 1.558, -6.745, width, 0.009, 0.019, 0, false);
  placeModel(models.toaster, group, 2.48, floor + 0.9, back, 0.24, 0, {
    height: 0.2,
    depth: 0.29,
  });

  const island = 3.38;
  const islandZ = -4.7;
  b.box(m.dark, island, floor + 0.09, islandZ, 1.88, 0.17, 0.62);
  b.box(m.darkWood, island, floor + 0.477, islandZ, 2.04, 0.727, 0.76);
  for (const x of [
    island - 0.765,
    island - 0.255,
    island + 0.255,
    island + 0.765,
  ]) {
    b.box(m.oak, x, floor + 0.484, islandZ - 0.389, 0.482, 0.717, 0.032);
    b.box(m.bronze, x, floor + 0.757, islandZ - 0.414, 0.184, 0.018, 0.021);
  }
  b.bevel(
    m.marble,
    island,
    floor + 0.869,
    islandZ + 0.042,
    2.27,
    0.076,
    0.939,
    0.027,
  );
  for (const x of [island - 1.095, island + 1.095])
    b.box(m.marble, x, floor + 0.44, islandZ + 0.04, 0.078, 0.824, 0.9);
  for (const x of [island - 0.44, island + 0.44])
    placeModel(models.stool, group, x, floor, -3.96, 0.43, 0, {
      height: 0.67,
      depth: 0.47,
    });
  for (const x of [2.94, 3.82]) {
    b.box(m.frame, x, 2.61, islandZ, 0.018, 0.31, 0.018);
    b.bevel(m.bronze, x, 2.447, islandZ, 0.252, 0.088, 0.252, 0.022);
    b.box(m.opal, x, 2.397, islandZ, 0.194, 0.016, 0.194, 0, false);
  }
}

export function createArchitecture(m, pool, property) {
  const villa = new THREE.Group();
  const site = new THREE.Group();
  const ground = new THREE.Group();
  const upper = new THREE.Group();
  const roof = new THREE.Group();
  const details = new Map();
  villa.add(site, ground, upper, roof);
  const staged = (id, parent, types, assemble) => {
    const group = new THREE.Group();
    parent.add(group);
    details.set(id, {
      types,
      stage(models) {
        const builder = builders(group);
        assemble(builder, group, models);
        builder.finish();
      },
    });
    return group;
  };
  const furnished = (id, parent, type, x, y, z, w, d, yaw = 0) => {
    const group = staged(id, parent, [type], (b, node, models) =>
      furnish(b, node, m, type, w, d, "coastal", models),
    );
    group.position.set(x, y, z);
    group.rotation.y = yaw;
  };

  const court = builders(site);
  const doorway = property.entrance;
  court.bevel(m.darkStone, 0, -0.6, 1.44, 14.3, 0.44, 19.47, 0.072);
  const [poolX, poolZ, poolWidth, poolDepth] = property.pool;
  const poolLeft = poolX - poolWidth / 2 - 0.229;
  const poolRight = poolX + poolWidth / 2 + 0.229;
  const poolBack = poolZ - poolDepth / 2 - 0.219;
  const poolFront = poolZ + poolDepth / 2 + 0.219;
  const turf = (left, right, back, front, material, top = 0) =>
    court.box(
      material,
      (left + right) / 2,
      top - 0.09,
      (back + front) / 2,
      right - left,
      0.18,
      front - back,
      0,
      false,
    );
  turf(-7.15, poolLeft, -8.25, 11.12, m.grass);
  turf(poolRight, 7.15, -8.25, 11.12, m.grass);
  turf(poolLeft, poolRight, -8.25, poolBack, m.gravel);
  turf(poolLeft, poolRight, poolFront, 11.12, m.gravel);
  turf(-6.79, -5.88, -0.42, 10.24, m.soil, 0.014);
  turf(5.92, 6.81, -0.38, 9.72, m.soil, 0.014);
  pool.position.set(poolX, -0.07, poolZ);
  pool.scale.set(poolWidth / 9.86, poolDepth / 4.28, 1);
  site.add(pool);
  court.box(m.tile, poolX, -0.343, poolZ, poolWidth, 0.08, poolDepth, 0, false);
  for (const sign of [-1, 1]) {
    court.box(
      m.tile,
      poolX + (sign * poolWidth) / 2,
      -0.189,
      poolZ,
      0.12,
      0.33,
      poolDepth + 0.08,
    );
    court.box(
      m.tile,
      poolX,
      -0.189,
      poolZ + (sign * poolDepth) / 2,
      poolWidth + 0.12,
      0.33,
      0.12,
    );
    court.bevel(
      m.lightConcrete,
      poolX + sign * (poolWidth / 2 + 0.11),
      0.037,
      poolZ,
      0.24,
      0.1,
      poolDepth + 0.5,
      0.035,
    );
    court.bevel(
      m.lightConcrete,
      poolX,
      0.037,
      poolZ + sign * (poolDepth / 2 + 0.1),
      poolWidth + 0.48,
      0.1,
      0.24,
      0.034,
    );
  }
  for (const z of [1.7, 3.48, 5.26, 7.03])
    court.box(
      m.poolLight,
      poolX - poolWidth / 2 + 0.079,
      -0.17,
      z,
      0.024,
      0.073,
      0.22,
      0,
      false,
    );
  for (let i = 0; i < 3; i++)
    court.box(
      m.floor,
      poolX,
      -0.115 - i * 0.08,
      -0.47 + i * 0.29,
      poolWidth - 0.23,
      0.08,
      0.33,
    );

  court.box(m.champagneStone, 4.37, 0.008, 9.891, 4.48, 0.086, 1.57);
  pave(court, m.champagneStone, 4.37, 9.891, 4.49, 1.57, 0.024, 6, 2);
  for (const x of [3.25, 5.21])
    outdoorSeat(
      court,
      m,
      x,
      0.062,
      10.18,
      0.88,
      Math.PI + (x < 4 ? 0.23 : -0.23),
    );
  outdoorTable(court, m, 4.23, 0.062, 10.07);
  for (const x of [2.24, 6.34]) {
    court.box(m.frame, x, 0.167, 10.49, 0.073, 0.23, 0.073);
    court.box(m.lamp, x, 0.231, 10.448, 0.034, 0.071, 0.015, 0, false);
  }

  const path = [
    [0.13, 10.39],
    [0.49, 9.54],
    [0.92, 8.71],
    [0.94, 7.83],
    [0.62, 6.99],
    [0.33, 6.12],
    [0.16, 5.31],
    [0.46, 4.46],
    [0.84, 3.6],
    [0.82, 2.75],
    [0.39, 2.17],
    [0.13, 1.46],
    [doorway.x + 0.09, 0.75],
    [doorway.x, 0.065],
  ];
  const steppingStone = new THREE.MeshStandardMaterial({
    color: 0xe8e1d5,
    roughness: 0.84,
    normalMap: m.lightConcrete.normalMap,
  });
  steppingStone.normalScale.setScalar(0.12);
  path.forEach(([x, z], i) => pathStone(court, steppingStone, x, z, i));
  const stepWidth = doorway.right - doorway.left;
  const tread = 0.3;
  const riser = (doorway.bottom - 0.012) / 3;
  for (let i = 0; i < 3; i++) {
    const top = (i + 1) * riser;
    const front = doorway.z + 1.34 - i * tread;
    const back = i === 2 ? doorway.z - 0.22 : front - tread;
    court.box(
      m.champagneStone,
      doorway.x,
      (top - 0.035) / 2,
      (back + front) / 2,
      stepWidth,
      top + 0.035,
      front - back,
    );
  }

  court.bevel(m.darkWood, -3.85, 0.064, 5.65, 4.61, 0.19, 5.9, 0.046);
  for (let i = 0; i < 26; i++)
    court.box(
      i % 7 === 0 ? m.paleWood : m.oak,
      -6.05 + i * 0.175,
      0.17,
      5.65,
      0.168,
      0.047,
      5.85,
      0,
      false,
    );
  for (const x of [-5.93, -1.77])
    for (const z of [3.06, 8.23])
      court.box(m.oak, x, 1.35, z, 0.17, 2.44, 0.17);
  for (const z of [3.06, 8.23])
    court.box(m.darkWood, -3.85, 2.53, z, 4.43, 0.18, 0.17);
  for (let i = 0; i < 13; i++)
    court.box(m.paleWood, -5.99 + i * 0.35, 2.66, 5.65, 0.1, 0.12, 5.69);
  court.box(m.lamp, -3.86, 2.47, 5.73, 1.32, 0.023, 0.046, 0, false);
  furnished(
    "garden-dining",
    site,
    "outdoor",
    -3.86,
    0.19,
    5.58,
    3.88,
    3.45,
    Math.PI / 2,
  );

  for (const side of [-1, 1]) {
    court.box(m.taupePlaster, side * 6.93, 0.49, 1.46, 0.22, 0.98, 19.06);
    court.box(m.champagneStone, side * 6.93, 1.01, 1.46, 0.29, 0.084, 19.06);
  }
  court.box(m.taupePlaster, 0, 0.54, -8.18, 13.94, 1.08, 0.24);
  for (const [x, w] of [
    [-3.83, 6.23],
    [4.32, 5.23],
  ]) {
    ashlar(court, m, x, 10.86, w, 0, 0.72);
    court.box(m.lightConcrete, x, 0.748, 10.86, w, 0.091, 0.31);
  }
  for (const x of [-0.72, 1.71])
    court.bevel(m.paleWall, x, 0.59, 10.86, 0.31, 1.19, 0.36, 0.04);
  for (let i = 0; i < 13; i++)
    court.box(m.oak, -0.52 + i * 0.156, 0.56, 10.88, 0.128, 1.04, 0.087);
  for (const y of [0.22, 0.92])
    court.box(m.frame, 0.4, y, 10.823, 2.15, 0.055, 0.045);
  court.box(m.bronze, 0.54, 0.66, 10.797, 0.3, 0.055, 0.043);
  court.finish();
  planting(site, m);
  staged("planters", site, ["landscape"], (_b, group, models) => {
    for (const [x, z, w] of [
      [-6.42, 7.88, 0.71],
      [-1.74, 9.48, 0.67],
      [6.31, 10.52, 0.41],
      [5.92, 1.03, 0.71],
      [-4.95, -0.45, 0.62],
    ]) {
      placeModel(models.fern, group, x, 0, z, w, 0, { height: 0.62 });
    }
  });

  const lower = builders(ground);
  lower.bevel(m.champagneStone, 0, 0.097, -4.5, 13.12, 0.29, 5.66, 0.044);
  pave(lower, m.floor, 0, -4.48, 12.63, 5.13, 0.217, 11, 5);
  lower.box(m.taupePlaster, 0, 1.712, -7.19, 13.12, 3.024, 0.23);
  lower.box(m.ivoryPlaster, -6.43, 1.712, -4.48, 0.26, 3.024, 5.46);
  lower.box(m.taupePlaster, 6.43, 1.712, -5.87, 0.24, 3.024, 2.63);
  glazing(lower, m, 6.39, -3.265, 2.67, 0.255, 2.52, 2, false);
  glazing(lower, m, -3.86, -1.8, 4.85, 0.255, 2.52, 3);
  glazing(lower, m, 3.595, -1.8, 5.36, 0.255, 2.52, 3);
  for (const x of [-6.39, -1.33, 0.81, 6.38])
    lower.box(m.champagneStone, x, 1.55, -1.79, 0.21, 2.78, 0.31);
  lower.box(m.champagneStone, 0, 2.909, -1.8, 13.02, 0.292, 0.39);
  lower.box(m.champagneStone, 6.43, 2.909, -4.48, 0.25, 0.292, 5.5);
  lower.box(m.champagneStone, -6.43, 2.909, -4.48, 0.28, 0.292, 5.5);
  lower.box(m.taupePlaster, -5.59, 3.1, -5.82, 1.79, 0.257, 2.95);
  lower.box(m.taupePlaster, 4.8, 3.097, -5.96, 3.3, 0.269, 2.72);
  lower.box(m.champagneStone, 4.82, 3.211, -7.246, 3.32, 0.056, 0.14);
  lower.box(m.oak, doorway.x, 2.708, -1.83, 1.95, 0.218, 0.18);
  lower.box(m.frame, doorway.x, 0.258, doorway.z - 0.22, 3.83, 0.018, 0.094);
  lower.box(m.frame, doorway.x, 2.619, doorway.z - 0.22, 3.86, 0.047, 0.108);
  for (const x of [doorway.left, doorway.right])
    lower.box(m.frame, x, 1.436, doorway.z - 0.097, 0.048, 2.348, 0.155);
  lower.box(m.lamp, -0.27, 2.57, -1.68, 1.37, 0.021, 0.04, 0, false);
  lower.box(m.taupePlaster, -5.45, 1.49, -0.77, 1.49, 2.98, 0.48);
  ashlar(lower, m, -5.45, -0.5, 1.34, 0, 2.96);
  lower.box(m.ivoryPlaster, 0, 2.827, -3.669, 12.64, 0.11, 3.85);
  lower.box(m.ivoryPlaster, 3.39, 2.827, -6.352, 5.89, 0.11, 1.516);
  lower.box(m.ivoryPlaster, -5.563, 2.827, -6.35, 1.55, 0.11, 1.518);
  lower.box(m.lamp, -3.21, 2.761, -2.12, 3.5, 0.017, 0.039, 0, false);
  lower.box(m.lamp, 3.7, 2.761, -2.14, 3.4, 0.017, 0.039, 0, false);
  lower.box(m.walnut, -0.18, 1.25, -7.054, 1.23, 2.04, 0.047);
  for (let i = 0; i < 7; i++)
    lower.box(
      m.darkWood,
      -0.708 + i * 0.175,
      1.25,
      -7.025,
      0.018,
      2.035,
      0.016,
    );
  const stairs = property.stairs;
  const rise = (property.floors[1].y - property.floors[0].y) / stairs.count;
  const run = stairs.step * (stairs.count - 1);
  const slope = Math.atan2(rise, stairs.step);
  for (let i = 0; i < stairs.count; i++) {
    const x = stairs.x + i * stairs.step;
    const top = property.floors[0].y + (i + 1) * rise;
    lower.box(
      m.walnut,
      x,
      top - rise / 2,
      stairs.z,
      stairs.step + 0.007,
      rise,
      1.18,
    );
    if (i % 3 === 0 || i === stairs.count - 1)
      lower.box(m.frame, x, top + 0.47, stairs.z + 0.564, 0.038, 0.94, 0.043);
  }
  lower.box(
    m.frame,
    stairs.x + run / 2,
    property.floors[0].y + (rise * (stairs.count + 1)) / 2 + 0.94,
    stairs.z + 0.564,
    Math.hypot(run, rise * (stairs.count - 1)) + 0.1,
    0.052,
    0.061,
    0,
    true,
    slope,
  );
  for (const offset of [-0.38, 0.38])
    lower.box(
      m.frame,
      stairs.x + run / 2 + 0.064,
      property.floors[0].y + (rise * (stairs.count + 1)) / 2 - 0.207,
      stairs.z + offset,
      Math.hypot(run, rise * (stairs.count - 1)) + 0.18,
      0.151,
      0.087,
      0,
      true,
      slope,
    );
  for (const [x, y] of [
    [-4.41, 0.86],
    [-2.94, 1.68],
    [-1.47, 2.49],
  ]) {
    lower.box(m.frame, x, y, -7.066, 0.164, 0.075, 0.024, 0, false);
    lower.box(m.lamp, x, y - 0.026, -7.049, 0.117, 0.019, 0.011, 0, false);
  }
  lower.finish();

  const doors = [-1, 1].map((side) => {
    const panel = new THREE.Group();
    panel.name = side < 0 ? "Left entrance door" : "Right entrance door";
    const b = builders(panel);
    const width = (doorway.right - doorway.left) / 2 - 0.026;
    const height = doorway.top - doorway.bottom;
    const y = (doorway.top + doorway.bottom) / 2;
    b.box(m.glass, 0, y, 0, width - 0.073, height - 0.095, 0.019, 0, false);
    for (const x of [-width / 2, width / 2])
      b.box(m.frame, x, y, 0, 0.043, height, 0.067);
    for (const rail of [doorway.bottom + 0.024, doorway.top - 0.025])
      b.box(m.frame, 0, rail, 0, width, 0.051, 0.067);
    for (const z of [-0.061, 0.061])
      b.box(m.bronze, -side * (width / 2 - 0.095), 1.32, z, 0.025, 0.28, 0.039);
    b.finish();
    ground.add(panel);
    const center = doorway.x + side * (width / 2 + 0.01);
    panel.position.set(center, 0, doorway.z - 0.22);
    return { panel, side, center };
  });
  let openAmount;

  staged("living", ground, ["living"], (b, group, models) =>
    coastalLiving(b, group, m, models),
  );
  staged("kitchen", ground, ["kitchen"], (b, group, models) =>
    fittedKitchen(b, group, m, models),
  );
  furnished(
    "inside-dining",
    ground,
    "dining",
    5.53,
    0.256,
    -3.16,
    3.4,
    1.45,
    Math.PI / 2,
  );

  const first = builders(upper);
  const {
    x: bathX,
    hingeZ,
    width: bathWidth,
    bottom: bathBottom,
    top: bathTop,
  } = property.bathEntrance;
  const bathHeight = bathTop - bathBottom;
  const bathMid = (bathTop + bathBottom) / 2;
  first.box(m.champagneStone, -0.78, 3.053, -3.64, 8.08, 0.274, 3.94);
  first.box(m.champagneStone, 1.722, 3.053, -6.458, 3.074, 0.274, 1.696);
  first.box(m.floor, -0.78, 3.194, -3.64, 7.9, 0.012, 3.94, 0, false);
  first.box(m.floor, 1.72, 3.194, -6.458, 3.06, 0.012, 1.696, 0, false);
  first.box(m.ivoryPlaster, -0.78, 4.435, -7.2, 8.08, 2.51, 0.2);
  first.box(m.taupePlaster, 3.16, 4.435, -4.54, 0.2, 2.51, 5.38);
  first.box(m.ivoryPlaster, -2.3, 4.435, -5.38, 4.65, 2.51, 0.138);
  first.box(m.champagneStone, 1.04, 4.435, -6.32, 0.14, 2.51, 1.76);
  first.box(m.champagneStone, 1.04, 4.435, -2.991, 0.14, 2.51, 2.41);
  first.box(m.walnut, 1.04, 5.546, -4.82, 0.156, 0.285, 1.27);
  for (const z of [hingeZ + 0.017, hingeZ - bathWidth - 0.017])
    first.box(m.darkWood, bathX, bathMid, z, 0.17, bathHeight, 0.033);
  first.box(
    m.darkWood,
    bathX,
    bathTop + 0.016,
    hingeZ - bathWidth / 2,
    0.17,
    0.036,
    bathWidth + 0.065,
  );
  const slider = property.balconyEntrance;
  const sliderMid = (slider.back + slider.front) / 2;
  const sliderSpan = slider.front - slider.back;
  const sliderHeight = slider.top - slider.bottom;
  const sliderY = (slider.top + slider.bottom) / 2;
  for (const [back, front] of [
    [-7.28, slider.back],
    [slider.front, -1.67],
  ]) {
    first.box(
      m.ivoryPlaster,
      slider.x,
      4.435,
      (back + front) / 2,
      0.2,
      2.51,
      front - back,
    );
  }
  glazing(
    first,
    m,
    slider.x,
    (slider.back + sliderMid) / 2,
    sliderSpan / 2,
    slider.bottom,
    sliderHeight,
    1,
    false,
  );
  first.box(m.frame, slider.x, sliderY, slider.front, 0.1, sliderHeight, 0.043);
  first.box(
    m.frame,
    slider.x,
    slider.top - 0.032,
    sliderMid,
    0.136,
    0.069,
    sliderSpan,
  );
  first.box(
    m.frame,
    slider.x,
    slider.bottom + 0.012,
    sliderMid,
    0.138,
    0.026,
    sliderSpan,
  );
  first.box(
    m.ivoryPlaster,
    slider.x,
    5.674,
    sliderMid,
    0.201,
    0.055,
    sliderSpan,
  );
  glazing(first, m, -1.855, -1.77, 5.57, 3.2, 2.45, 4);
  first.box(m.taupePlaster, 2.097, 4.435, -1.77, 2.334, 2.51, 0.22);
  for (let i = 0; i < 12; i++)
    first.box(m.walnut, 1.055 + i * 0.178, 4.44, -1.63, 0.052, 2.46, 0.077);
  first.box(m.lamp, -2.54, 5.63, -1.96, 3.94, 0.017, 0.026, 0, false);

  // The wing slab and the walkway meet at the bedroom threshold without a step.
  first.box(m.champagneStone, -1.581, 3.054, -0.969, 9.696, 0.274, 1.391);
  first.box(m.champagneStone, -5.62, 3.054, -3.005, 1.62, 0.274, 2.66);
  first.box(m.champagneStone, 4.851, 3.054, -2.456, 3.168, 0.274, 4.37);
  pave(first, m.champagneStone, -1.581, -0.97, 9.696, 1.39, 3.163, 11, 2);
  pave(first, m.champagneStone, -5.62, -3.005, 1.62, 2.66, 3.163, 2, 3);
  pave(first, m.champagneStone, 4.851, -2.456, 3.168, 4.37, 3.163, 4, 5);
  for (const x of [-6.06, -4.28, -2.59, -0.83, 1.32, 2.93, 5.97])
    first.box(m.frame, x, 2.929, -1.26, 0.086, 0.141, 1.72);
  glassGuard(first, m, 0, -0.305, 12.8);
  glassGuard(first, m, -6.4, -2.307, 4.004, false);
  glassGuard(first, m, -5.614, -4.309, 1.572);
  glassGuard(first, m, 6.4, -2.45, 4.292, false);
  glassGuard(first, m, 4.818, -4.594, 3.164);
  outdoorSeat(first, m, 3.73, 3.2, -3.5, 1.48, Math.PI / 2);
  outdoorSeat(first, m, 5.79, 3.2, -3.86, 0.81, -1.21);
  outdoorTable(first, m, 4.79, 3.2, -3.5);
  first.finish();
  staged("bedroom", upper, ["master"], (b, group, models) =>
    coastalBedroom(b, group, m, models),
  );
  staged("balcony-planters", upper, ["balcony"], (_b, group, models) => {
    for (const [x, z, w] of [
      [6.05, -0.71, 0.4],
      [5.03, -4.28, 0.43],
      [-6.06, -3.93, 0.43],
    ]) {
      placeModel(models.planter, group, x, 3.2, z, w, 0, { height: 0.6 });
    }
  });

  const balconyPanel = new THREE.Group();
  balconyPanel.name = "Balcony sliding door";
  const balconyTrack = slider.x + 0.044;
  const balconyCenter = (sliderMid + slider.front) / 2;
  const leafWidth = sliderSpan / 2 - 0.035;
  const glassDoor = builders(balconyPanel);
  glassDoor.box(
    m.glass,
    0,
    sliderY,
    0,
    leafWidth - 0.04,
    sliderHeight - 0.1,
    0.021,
    0,
    false,
  );
  for (const x of [-leafWidth / 2, leafWidth / 2])
    glassDoor.box(m.frame, x, sliderY, 0, 0.039, sliderHeight - 0.048, 0.042);
  for (const y of [slider.bottom + 0.051, slider.top - 0.053])
    glassDoor.box(m.frame, 0, y, 0, leafWidth, 0.056, 0.045);
  for (const z of [-0.042, 0.042])
    glassDoor.box(m.frame, -leafWidth / 2 + 0.1, 4.28, z, 0.027, 0.25, 0.029);
  glassDoor.finish();
  balconyPanel.position.set(balconyTrack, 0, balconyCenter);
  balconyPanel.rotation.y = -Math.PI / 2;
  upper.add(balconyPanel);

  const bathPanel = new THREE.Group();
  bathPanel.name = "Bathroom privacy door";
  bathPanel.position.set(bathX, bathBottom, hingeZ);
  const doorFrame = builders(bathPanel);
  doorFrame.bevel(
    m.walnut,
    0,
    bathHeight * 0.5,
    -bathWidth * 0.5,
    0.047,
    bathHeight - 0.018,
    bathWidth - 0.018,
    0.008,
  );
  for (const sign of [-1, 1]) {
    const x = sign * 0.025;
    doorFrame.box(
      m.darkWood,
      x,
      bathHeight * 0.5,
      -bathWidth + 0.075,
      0.005,
      bathHeight - 0.09,
      0.009,
    );
    doorFrame.box(
      m.frame,
      sign * 0.028,
      1.035,
      -bathWidth + 0.126,
      0.012,
      0.097,
      0.042,
    );
    doorFrame.box(
      m.bronze,
      sign * 0.052,
      1.052,
      -bathWidth + 0.126,
      0.049,
      0.025,
      0.028,
    );
    doorFrame.box(
      m.bronze,
      sign * 0.073,
      1.052,
      -bathWidth + 0.189,
      0.019,
      0.022,
      0.136,
    );
  }
  doorFrame.finish();
  upper.add(bathPanel);

  staged("bathroom", upper, ["bath"], (b, group, models) => {
    b.box(m.champagneStone, 2.12, 4.36, -7.075, 2.08, 2.28, 0.047);
    b.box(m.champagneStone, 3.052, 4.36, -4.46, 0.045, 2.28, 5.1);
    placeModel(models.vanity, group, 1.74, 3.22, -6.6, 0.83, 0, {
      height: 0.91,
      depth: 0.52,
    });
    b.box(m.mirror, 1.74, 4.68, -6.881, 0.82, 0.77, 0.041, 0, false);
    b.box(m.lamp, 1.74, 5.095, -6.857, 0.85, 0.035, 0.07, 0, false);
    placeModel(models.tub, group, 2.63, 3.23, -6.06, 1.38, Math.PI / 2, {
      height: 0.65,
      depth: 0.68,
    });
    placeModel(models.toilet, group, 2.6, 3.2, -3.23, 0.48, 0, {
      height: 0.83,
      depth: 0.73,
    });
    b.bevel(m.champagneStone, 2.18, 3.25, -2.31, 1.39, 0.09, 0.74, 0.032);
    b.box(m.railGlass, 2.08, 4.19, -2.72, 1.21, 1.88, 0.026);
    b.box(m.frame, 2.09, 5.14, -2.72, 1.26, 0.039, 0.037);
    placeModel(models.shower, group, 2.64, 5.335, -2.3, 0.29, 0, {
      height: 0.21,
    });
    b.box(m.bronze, 2.63, 4.44, -2.005, 0.036, 1.27, 0.032);
    b.box(m.linen, 1.18, 4.06, -2.49, 0.079, 0.45, 0.24);
    b.box(m.bronze, 1.183, 4.33, -2.49, 0.11, 0.032, 0.35);
  });

  const cap = builders(roof);
  pitchedRoof(cap, m);
  cap.finish();

  return {
    villa,
    details,
    update({
      cutaway = 0,
      floorView,
      door = 0,
      bathDoor = 0,
      balconyDoor = 0,
    }) {
      ground.visible = true;
      upper.visible = floorView !== "ground";
      roof.visible = !floorView;
      if (upper.position.y !== 1.15 * cutaway) {
        upper.position.y = 1.15 * cutaway;
        roof.position.y = 2.3 * cutaway;
        upper.updateMatrix();
        roof.updateMatrix();
      }
      if (openAmount !== door) {
        openAmount = door;
        for (const { panel, side, center } of doors) {
          panel.position.set(center + side * door * 0.96, 0, doorway.z - 0.22);
          panel.updateMatrix();
        }
      }
      const bathAngle = -Math.PI * 0.5 * bathDoor;
      if (bathPanel.rotation.y !== bathAngle) {
        bathPanel.rotation.y = bathAngle;
        bathPanel.updateMatrix();
      }
      const balconyZ = balconyCenter - sliderSpan * 0.5 * balconyDoor;
      if (balconyPanel.position.z !== balconyZ) {
        balconyPanel.position.z = balconyZ;
        balconyPanel.updateMatrix();
      }
    },
  };
}
