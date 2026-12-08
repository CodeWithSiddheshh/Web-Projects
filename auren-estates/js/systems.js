import * as THREE from "three";
import { placeModel } from "./assets.js";

function slopedSurface(width, length, drop) {
  const g = new THREE.PlaneGeometry(width, length, 12, 12);
  g.rotateX(-Math.PI / 2);
  const positions = g.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const z = positions.getZ(i);
    positions.setY(i, drop * (z / length + 0.5));
  }
  g.computeVertexNormals();
  return g;
}

export function rooftopSystems(b, group, m, w, d, style, models) {
  const hill = style === "hillside";
  const apronW = Math.min(5.8, w - 0.53),
    apronD = Math.min(3.65, d - 0.62);
  const centerZ = -d / 2 + apronD * 0.5 + 0.24;
  const drop = 0.074;
  b.mesh(
    slopedSurface(apronW, apronD, drop),
    m.paving,
    0,
    0.043,
    centerZ,
    0,
    false,
  );
  const channelZ = centerZ - apronD * 0.5;
  b.box(m.frame, 0, 0.057, channelZ, apronW, 0.05, 0.146);
  for (let i = 0; i < Math.floor(apronW / 0.065); i++)
    b.box(
      m.bronze,
      -apronW * 0.5 + i * 0.065,
      0.092,
      channelZ,
      0.02,
      0.025,
      0.135,
    );
  b.box(m.dark, -apronW * 0.5 + 0.19, 0.105, channelZ, 0.26, 0.04, 0.16);

  const count = Math.max(2, Math.min(4, Math.floor((apronW - 0.75) / 1.11)));
  const railW = count * 1.07;
  const start = -(count - 1) * 0.55;
  const frameGeom = new THREE.BoxGeometry(1.045, 0.057, 1.72);
  const fieldGeom = new THREE.BoxGeometry(0.97, 0.024, 1.643);
  const rackZ = centerZ - 0.05;
  const tilt = hill ? 0.2 : 0.25;
  for (let index = 0; index < count; index++) {
    const x = start + index * 1.1;
    const frame = b.mesh(frameGeom, m.frame, x, 0.444, rackZ);
    frame.rotation.x = tilt;
    b.mesh(fieldGeom, m.solar, x, 0.483, rackZ, 0, false).rotation.x = tilt;
    for (const z of [rackZ - 0.69, rackZ + 0.69]) {
      const height = 0.37 + Math.sin(tilt) * (rackZ - z);
      b.box(m.frame, x, height * 0.5 + 0.052, z, 0.052, height, 0.052);
      b.box(m.frame, x, 0.085, z, 0.19, 0.046, 0.18);
    }
  }
  for (const z of [rackZ - 0.56, rackZ + 0.56])
    b.box(
      m.frame,
      0,
      0.44 + Math.sin(tilt) * (rackZ - z),
      z,
      railW,
      0.043,
      0.072,
    );

  const tx = apronW * 0.5 + 0.17;
  const tz = centerZ - 0.12;
  const tank = b.mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 1.02, 36),
    m.rainTank,
    tx,
    0.54,
    tz,
  );
  for (const y of [0.16, 0.38, 0.65, 0.91])
    b.mesh(
      new THREE.CylinderGeometry(0.362, 0.362, 0.023, 36),
      m.frame,
      tx,
      y,
      tz,
    );
  tank.receiveShadow = true;
  b.mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.075, 32),
    m.frame,
    tx,
    1.09,
    tz,
  );
  b.box(m.lightConcrete, tx, 0.055, tz, 0.92, 0.102, 0.92);
  b.box(m.frame, tx - 0.75, 0.51, tz - 0.08, 0.49, 0.57, 0.19);
  for (let i = 0; i < 5; i++)
    b.box(
      m.bronze,
      tx - 0.75,
      0.32 + i * 0.062,
      tz + 0.026,
      0.34,
      0.016,
      0.025,
    );
  const pipe = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-apronW * 0.5 + 0.16, 0.1, channelZ),
      new THREE.Vector3(-apronW * 0.5 + 0.16, 0.13, channelZ - 0.17),
      new THREE.Vector3(tx, 0.16, channelZ - 0.27),
      new THREE.Vector3(tx, 0.19, tz - 0.43),
      new THREE.Vector3(tx, 0.24, tz - 0.35),
    ],
    false,
    "centripetal",
  );
  b.mesh(new THREE.TubeGeometry(pipe, 40, 0.039, 10, false), m.bronze, 0, 0, 0);

  for (const x of [-apronW * 0.5 + 0.26, apronW * 0.5 - 0.26]) {
    b.box(m.frame, x, 0.23, centerZ + apronD * 0.44, 0.064, 0.279, 0.106);
    b.box(
      m.lamp,
      x,
      0.337,
      centerZ + apronD * 0.44,
      0.07,
      0.051,
      0.113,
      0,
      false,
    );
    placeModel(models.fern, group, x, 0.02, channelZ - 0.145, 0.49, x);
  }
}

export function roofRail(b, m, floor, entry = null) {
  const [left, right, back, front] = floor.extent;
  for (const [a, c, z] of [
    [left, right, back],
    ...(entry
      ? [
          [left, entry[0], front],
          [entry[1], right, front],
        ]
      : [[left, right, front]]),
  ]) {
    b.box(m.railGlass, (a + c) * 0.5, floor.y + 0.53, z, c - a, 0.93, 0.034);
    b.box(m.frame, (a + c) * 0.5, floor.y + 1.01, z, c - a, 0.04, 0.055);
    for (let x = a + 0.13; x < c; x += 1.55)
      b.box(m.frame, x, floor.y + 0.5, z, 0.031, 0.99, 0.054);
  }
  for (const x of [left, right]) {
    b.box(
      m.railGlass,
      x,
      floor.y + 0.53,
      (back + front) * 0.5,
      0.034,
      0.93,
      front - back,
    );
    b.box(
      m.frame,
      x,
      floor.y + 1.01,
      (back + front) * 0.5,
      0.055,
      0.04,
      front - back,
    );
  }
}

export function roofPavilion(b, m, w, d, style) {
  const span = Math.min(5.45, w - 0.39);
  const depth = Math.min(4.05, d - 0.5);
  const z = -d * 0.12;
  const timber = style === "metropolitan" ? m.frame : m.oak;
  const fall = style === "hillside" ? 0.15 : 0.1;
  const height = 0.19;
  const rafterY = 2.83;
  const roof = new THREE.BoxGeometry(
    span + 0.62,
    height,
    depth + 0.64,
    1,
    1,
    1,
  );
  const skin = new THREE.BoxGeometry(span + 0.66, 0.036, depth + 0.68);
  for (const geometry of [roof, skin]) {
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++)
      positions.setY(i, positions.getY(i) + fall * positions.getZ(i));
    geometry.computeVertexNormals();
  }
  b.mesh(roof, timber, 0, rafterY, z);
  b.mesh(skin, m.frame, 0, rafterY + height * 0.53, z);
  for (const x of [-span * 0.45, span * 0.45])
    for (const zz of [z - depth * 0.43, z + depth * 0.43]) {
      const y = rafterY + (zz - z) * fall - height * 0.46;
      b.box(timber, x, y / 2, zz, 0.154, y, 0.154);
      b.box(m.frame, x, 0.065, zz, 0.225, 0.13, 0.225);
    }
  for (const x of [-span * 0.3, 0, span * 0.3]) {
    b.box(m.bronze, x, rafterY - 0.108, z, 0.39, 0.029, 0.089);
    b.box(m.lamp, x, rafterY - 0.129, z, 0.315, 0.015, 0.064, 0, false);
  }
  const lipZ = z - (depth + 0.64) * 0.5;
  const gutterY = rafterY + (lipZ - z) * fall - 0.006;
  b.box(m.frame, 0, gutterY, lipZ, span + 0.7, 0.086, 0.151);
  b.box(m.bronze, 0, gutterY + 0.05, lipZ - 0.068, span + 0.73, 0.074, 0.022);
  const pipeX = -span * 0.45;
  const pipeZ = z - depth * 0.43;
  const downpipe = new THREE.CatmullRomCurve3([
    new THREE.Vector3(pipeX, gutterY, lipZ),
    new THREE.Vector3(pipeX, gutterY - 0.15, pipeZ),
    new THREE.Vector3(pipeX, 0.21, pipeZ),
    new THREE.Vector3(pipeX, 0.12, pipeZ - 0.23),
  ]);
  b.mesh(
    new THREE.TubeGeometry(downpipe, 27, 0.034, 10, false),
    m.bronze,
    0,
    0,
    0,
  );
  for (let i = 0; i < 8; i++)
    b.box(m.frame, pipeX, 0.034, pipeZ - 0.31 + i * 0.027, 0.27, 0.032, 0.01);
}

export function rainwaterDownpipe(b, m, floor, groundY) {
  const [, right, back] = floor.extent;
  const x = right + 0.15,
    z = back + 0.42;
  const high = floor.y - 0.1,
    low = groundY + 0.29;
  const drop = high - low;
  if (drop < 0.3) return;
  b.mesh(
    new THREE.CylinderGeometry(0.052, 0.052, drop, 14),
    m.bronze,
    x,
    (high + low) * 0.5,
    z,
  );
  const elbow = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(x, low + 0.07, z),
      new THREE.Vector3(x, low, z),
      new THREE.Vector3(x + 0.11, low - 0.06, z),
      new THREE.Vector3(x + 0.35, low - 0.08, z),
    ],
    false,
    "centripetal",
  );
  b.mesh(
    new THREE.TubeGeometry(elbow, 16, 0.054, 10, false),
    m.bronze,
    0,
    0,
    0,
  );
  b.bevel(m.rainTank, x + 0.66, groundY + 0.31, z, 0.85, 0.6, 1.09, 0.061);
  b.box(m.frame, x + 0.67, groundY + 0.624, z, 0.66, 0.035, 0.74);
  for (let y = low + 0.5; y < high - 0.15; y += 1.65)
    b.box(m.frame, x - 0.037, y, z, 0.18, 0.047, 0.12);
}
