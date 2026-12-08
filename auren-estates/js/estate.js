import * as THREE from "three";
import { builders, glazing, pave, ashlar } from "./architecture.js";
import { furnish } from "./furnishing.js";
import { staircase } from "./construction.js";
import { rainwaterDownpipe, roofPavilion } from "./systems.js";
import { randomGenerator } from "./materials.js";
import { placeModel } from "./assets.js";
import { createFoliage, placeTrees, facadeTexture } from "./vegetation.js";

const lowRock = new THREE.IcosahedronGeometry(1, 1);

function partition(b, m, min, max, z, y, h, door, material = m.concrete) {
  const width = door?.width || 1.34;
  const begin = door ? door.x - width / 2 : max;
  const end = door ? door.x + width / 2 : max;
  const left = begin - min;
  const right = max - end;
  for (const [x, w] of [
    [min + left / 2, left],
    [end + right / 2, right],
  ]) {
    if (w < 0.03) continue;
    b.box(material, x, y + h / 2, z, w, h, 0.173);
    b.box(m.darkWood, x, y + 0.069, z + 0.095, w, 0.105, 0.025, 0, false);
    b.box(m.darkWood, x, y + 0.069, z - 0.095, w, 0.105, 0.025, 0, false);
  }
  if (!door) return;
  const clear = 2.36;
  b.box(material, door.x, y + (h + clear) / 2, z, width, h - clear, 0.173);
  b.box(m.darkWood, door.x, y + clear, z, width + 0.09, 0.051, 0.24);
  for (const sign of [-1, 1])
    b.box(
      m.darkWood,
      door.x + sign * (width / 2 + 0.022),
      y + clear / 2,
      z,
      0.056,
      clear,
      0.24,
    );
}

function groundFacade(b, m, floor, site) {
  const [left, right, back, front] = floor.extent;
  const { y, height } = floor;
  const w = right - left;
  const middle = (left + right) / 2;
  const scenery = site.id === "hillside";
  const stone = scenery ? m.stone : m.facadeStone;
  const trim = scenery ? m.oak : m.frame;
  if (floor.open) {
    for (const z of [back, front]) {
      b.box(m.railGlass, middle, y + 0.53, z, w, 0.93, 0.03);
      b.box(m.frame, middle, y + 1.01, z, w, 0.043, 0.043);
    }
    for (const x of [left, right]) {
      if (x === left) {
        for (const [a, c] of [
          [back, -1.09],
          [1.09, front],
        ]) {
          b.box(m.railGlass, x, y + 0.53, (a + c) / 2, 0.035, 0.95, c - a);
          b.box(m.frame, x, y + 1.01, (a + c) / 2, 0.043, 0.045, c - a);
        }
        continue;
      }
      b.box(
        m.railGlass,
        x,
        y + 0.53,
        (back + front) / 2,
        0.035,
        0.95,
        front - back,
      );
      b.box(
        m.frame,
        x,
        y + 1.01,
        (back + front) / 2,
        0.043,
        0.045,
        front - back,
      );
    }
    const z = back + 1.9;
    for (const x of [left + 0.74, left + 4.56, left + 8.3])
      b.box(trim, x, y + 1.27, z, 0.12, 2.55, 3.55);
    for (let i = 0; i < 20; i++)
      b.box(trim, left + 0.68 + i * 0.4, y + 2.47, z, 0.092, 0.13, 3.66);
    return;
  }
  const storey = floor.id === "ground";
  const windowY = y + 0.14;
  const windowH = height - 0.34;
  const beam = y + height - 0.21;
  b.bevel(
    m.lightConcrete,
    middle,
    beam,
    front + 0.19,
    w + 1.05,
    0.35,
    scenery ? 1.8 : 1.22,
    0.044,
  );
  b.bevel(
    m.lightConcrete,
    middle,
    beam,
    back - 0.12,
    w + 0.59,
    0.32,
    scenery ? 0.77 : 0.63,
    0.043,
  );
  b.box(
    stone,
    right,
    y + 0.5 * height,
    (front + back) / 2,
    0.25,
    height,
    front - back + 0.3,
  );
  for (const [a, c] of [
    [back - 0.15, -1.08],
    [1.08, front + 0.15],
  ])
    b.box(stone, left, y + 0.5 * height, (a + c) / 2, 0.25, height, c - a);
  b.box(stone, left, y + (height + 2.4) * 0.5, 0, 0.29, height - 2.4, 2.16);
  if (floor.id === "basement" || floor.id === "garden") {
    const garage = floor.rooms.find((room) => room.type === "garage");
    const entrance = (garage.x0 + garage.x1) / 2;
    const side = garage.side < 0 ? back : front;
    const opening = Math.min(
      garage.x1 - garage.x0 - 0.9,
      site.id === "hillside" ? 6 : 8.3,
    );
    partition(
      b,
      m,
      left,
      right,
      side,
      y,
      height,
      { x: entrance, width: opening },
      stone,
    );
    b.box(
      stone,
      middle,
      y + 0.5 * height,
      garage.side < 0 ? front : back,
      w,
      height,
      0.27,
    );
    for (let j = 0; j < 5; j++)
      b.box(
        m.darkWood,
        entrance,
        y + 2.2 + j * 0.14,
        side + 0.15,
        opening,
        0.11,
        0.06,
      );
    return;
  }
  function facadeBand(z, bays, exteriorDoor) {
    bays.forEach((room) => {
      const x = (room.x0 + room.x1) / 2;
      const bw = room.x1 - room.x0;
      const hidden = ["bath", "powder", "dressing", "theatre"].includes(
        room.type,
      );
      if (room.type === "void") {
        glazing(b, m, x, z, bw - 0.35, windowY, windowH, 4);
        return;
      }
      if (hidden) {
        ashlar(b, m, x, z, bw - 0.052, y, height);
        return;
      }
      b.box(stone, room.x0 + 0.11, y + height / 2, z, 0.27, height, 0.31);
      b.box(stone, room.x1 - 0.115, y + height / 2, z, 0.26, height, 0.31);
      const opening =
        exteriorDoor &&
        exteriorDoor.x > room.x0 + 0.3 &&
        exteriorDoor.x < room.x1 - 0.3
          ? exteriorDoor
          : null;
      const sections = opening
        ? [
            [room.x0 + 0.26, opening.x - opening.width / 2],
            [opening.x + opening.width / 2, room.x1 - 0.26],
          ]
        : [[room.x0 + 0.26, room.x1 - 0.26]];
      for (const [a, c] of sections) {
        if (c - a < 0.3) continue;
        glazing(
          b,
          m,
          (a + c) / 2,
          z,
          c - a,
          windowY,
          windowH,
          Math.max(1, Math.round((c - a) / 1.65)),
        );
      }
      if (opening) {
        b.box(trim, opening.x, y + 2.4, z, opening.width + 0.12, 0.067, 0.15);
        for (const s of [-1, 1])
          b.box(
            trim,
            opening.x + s * (opening.width * 0.5 + 0.035),
            y + 1.22,
            z,
            0.065,
            2.43,
            0.16,
          );
      }
      if (scenery)
        for (let n = 0; n < 9; n++) {
          b.box(
            m.wood,
            room.x0 + 0.31 + n * 0.108,
            y + height / 2,
            z + (z === front ? 0.23 : -0.23),
            0.036,
            height - 0.3,
            0.125,
          );
        }
    });
  }
  const bays = floor.rooms.filter((room) => !room.external);
  const entry = floor.rooms.find((room) => room.type === "lobby");
  facadeBand(
    front,
    bays.filter((room) => room.side === 1),
    storey ? { x: entry.center, width: 1.62 } : null,
  );
  facadeBand(
    back,
    bays.filter((room) => room.side === -1),
    storey ? { x: -1.45, width: 1.58 } : null,
  );
  for (const x of [left - 0.025, right + 0.035]) {
    b.bevel(
      m.lightConcrete,
      x,
      y + height - 0.221,
      (back + front) / 2,
      0.6,
      0.35,
      front - back + 0.46,
      0.047,
    );
    for (const z of [back - 0.13, front + 0.28])
      b.box(trim, x, y + height / 2, z, 0.35, height, 0.35);
  }
  if (storey && !scenery) {
    for (const x of [-4.2, -0.5, 3.2])
      b.box(m.dark, x, y + 1.82, front + 1.56, 0.23, 3.62, 0.26);
    b.bevel(
      m.dark,
      middle - 1.44,
      3.73,
      front + 0.75,
      w * 0.64,
      0.31,
      2.4,
      0.04,
    );
    b.box(m.lamp, -0.47, 3.55, front + 1.43, 8.76, 0.023, 0.022, 0, false);
  }
}

function roomShell(builder, m, floor, room, property) {
  const { x0, x1, side, type } = room;
  const { y, height, extent } = floor;
  const center = (x0 + x1) / 2;
  const sideZ = side * 1.47;
  const edge = extent[side < 0 ? 2 : 3];
  if (type === "void") {
    for (const z of [sideZ, edge]) {
      builder.box(
        m.railGlass,
        center,
        y + 0.56,
        z,
        x1 - x0 - 0.07,
        0.89,
        0.026,
      );
      builder.box(m.frame, center, y + 1.04, z, x1 - x0 - 0.04, 0.047, 0.036);
    }
    return;
  }
  if (!floor.open) {
    const door =
      floor.id === "ground" && type === "dining" ? -1.45 : room.center;
    partition(
      builder,
      m,
      x0,
      x1,
      sideZ,
      y,
      height,
      { x: door, width: type === "living" ? 2.0 : 1.55 },
      ["theatre", "gym", "gaming"].includes(type) ? m.darkWood : m.paleWall,
    );
    const neighboring = floor.rooms.find(
      (candidate) => candidate.x0 === x1 && candidate.side === side,
    );
    const linked =
      ["master", "dressing"].includes(type) &&
      ["dressing", "bath"].includes(neighboring?.type);
    if (linked) {
      const center = side * (Math.abs(sideZ) + 1.18);
      const min = Math.min(edge, sideZ),
        max = Math.max(edge, sideZ);
      for (const [a, b] of [
        [min, center - 0.57],
        [center + 0.57, max],
      ]) {
        builder.box(
          m.paleWall,
          x1,
          y + height / 2,
          (a + b) / 2,
          0.156,
          height,
          b - a,
        );
      }
      builder.box(
        m.paleWall,
        x1,
        y + (height + 2.36) / 2,
        center,
        0.156,
        height - 2.36,
        1.15,
      );
      for (const z of [center - 0.6, center + 0.6])
        builder.box(m.darkWood, x1, y + 1.18, z, 0.2, 2.36, 0.046);
    } else {
      builder.box(
        m.paleWall,
        x1,
        y + height / 2,
        (edge + sideZ) / 2,
        0.156,
        height,
        Math.abs(edge - sideZ),
      );
    }
  }
  const material =
    type === "garage"
      ? m.paving
      : ["bath", "powder", "outdoor", "roof"].includes(type)
        ? m.marble
        : m.oak;
  const span = x1 - x0;
  const depth = Math.abs(edge - sideZ);
  pave(
    builder,
    material,
    center,
    (edge + sideZ) / 2,
    span,
    depth,
    y - 0.037,
    Math.ceil(span / 1.45),
    Math.ceil(depth / 1.38),
  );
  if (!floor.open) {
    for (const x of [x0 + 0.44, x1 - 0.44])
      builder.box(
        m.lamp,
        x,
        y + height - 0.2,
        (edge + sideZ) / 2,
        0.026,
        0.016,
        depth * 0.63,
        0,
        false,
      );
  }
}

function fins(builder, m, left, right, z, y, height, wood) {
  for (let x = left; x < right; x += 0.235)
    builder.box(wood, x, y + height / 2, z, 0.09, height, 0.19);
}

function poolCourt(group, m, property, water, details) {
  const b = builders(group);
  const [x, z, w, d] = property.pool;
  const wood = property.id === "hillside" ? m.oak : m.darkWood;
  const material = property.id === "hillside" ? m.stone : m.concrete;
  const deckEdge = z + d / 2;
  const cutLeft = x - w / 2;
  const cutRight = x + w / 2;
  const frontEdge = property.floors[1].extent[2];
  const north = z - d / 2;
  const padWest = -13.5;
  const padEast = 13.4;
  if (frontEdge > deckEdge)
    pave(
      b,
      material,
      0.05,
      (frontEdge + deckEdge) / 2,
      26.9,
      frontEdge - deckEdge,
      -0.057,
      20,
      3,
    );
  pave(
    b,
    material,
    (padWest + cutLeft) / 2,
    z,
    cutLeft - padWest,
    d,
    -0.056,
    9,
    5,
  );
  pave(
    b,
    material,
    (cutRight + padEast) / 2,
    z,
    padEast - cutRight,
    d,
    -0.056,
    3,
    5,
  );
  pave(b, material, -0.05, north - 0.84, 26.9, 1.66, -0.056, 19, 2);
  b.box(m.tile, x, -0.82, z, w, 0.075, d);
  for (let i = 0; i < 3; i++)
    b.box(
      m.tile,
      cutLeft + 0.87,
      -0.19 - i * 0.19,
      deckEdge - (i + 0.4) * 0.29,
      1.31,
      0.17,
      0.32,
    );
  for (const side of [-1, 1]) {
    b.bevel(
      m.lightConcrete,
      x,
      -0.027,
      z + (side * d) / 2,
      w + 0.22,
      0.14,
      0.19,
      0.031,
    );
    b.bevel(
      m.lightConcrete,
      x + (side * w) / 2,
      -0.027,
      z,
      0.19,
      0.14,
      d + 0.16,
      0.025,
    );
    b.box(m.tile, x + (side * w) / 2, -0.42, z, 0.11, 0.75, d);
    b.box(m.tile, x, -0.42, z + (side * d) / 2, w, 0.75, 0.11);
    for (const offset of [-0.29, 0, 0.29])
      b.box(
        m.poolLight,
        x + w * offset,
        -0.2,
        z + side * (d / 2 - 0.062),
        0.22,
        0.034,
        0.035,
      );
  }
  const terrace = new THREE.Group();
  terrace.position.set(-7.85, -0.018, -12.81);
  group.add(terrace);
  details.set("garden", {
    types: ["outdoor"],
    stage(models) {
      const furniture = builders(terrace);
      furnish(
        furniture,
        terrace,
        m,
        "outdoor",
        6.45,
        5.69,
        property.id,
        models,
      );
      furniture.finish();
    },
  });
  for (const xL of [1.33, 3.03, 4.71]) {
    b.bevel(wood, xL, 0.18, deckEdge + 0.94, 0.67, 0.14, 1.54, 0.041);
    b.bevel(m.linen, xL, 0.3, deckEdge + 0.92, 0.61, 0.13, 1.42, 0.055);
    b.bevel(m.linen, xL, 0.47, deckEdge + 1.5, 0.61, 0.15, 0.49, 0.059).rotateX(
      -0.59,
    );
  }
  for (const [xx, zz, ww, dd] of [
    [-12.24, -12.05, 1.13, 6.2],
    [11.9, -12.24, 1.51, 5.42],
    [-7.8, -15.2, 5.88, 0.88],
  ]) {
    b.box(material, xx, 0.1, zz, ww, 0.29, dd);
    b.box(m.soil, xx, 0.259, zz, ww - 0.14, 0.037, dd - 0.12);
  }
  const pool = water.pool.clone();
  pool.position.set(x, -0.106, z);
  pool.scale.set(w / 9.86, d / 4.28, 1);
  group.add(pool);
  b.finish();
}

function contextSite(group, m, property, foliage) {
  const b = builders(group);
  const hill = property.id === "hillside";
  const sites = [];
  const random = randomGenerator(hill ? 3557 : 7289);
  if (hill) {
    const colours = [m.darkStone, m.rock, m.gravel];
    for (let i = 0; i < 31; i++) {
      const x = (random() - 0.5) * 105;
      const z = -21 - random() * 50;
      const y = -6.5 + Math.sin(x * 0.06 + z * 0.12) * 2.45;
      const rock = b.mesh(
        lowRock,
        colours[i % 3],
        x,
        y - 1.5,
        z,
        random() * 6.2,
        false,
      );
      rock.scale.set(
        3.0 + random() * 9.6,
        2.8 + random() * 4.5,
        3 + random() * 11,
      );
      sites.push([x, y + 0.52, z, 5.3 + random() * 8.2]);
    }
    for (let i = 0; i < 15; i++) {
      const x = -30 + (i % 8) * 8;
      const z = 14 + Math.floor(i / 8) * 5 + random() * 9;
      sites.push([x, -2.7, z, 5 + random() * 6]);
    }
    b.box(m.soil, 0, -7.46, -15, 205, 1, 160, 0, false);
  } else {
    b.box(m.concrete, 0, -4.13, 2, 130, 1.3, 130, 0, false);
    const buildings = [m.cityGlass, m.cityStone, m.citySteel].map(
      (material, index) => {
        const facade = material.clone();
        facade.map = facadeTexture(
          index * 35 + 905,
          ["#7a8587", "#898783", "#61686d"][index],
        );
        facade.color.setHex(0xc3c9ca);
        return facade;
      },
    );
    for (let i = 0; i < 24; i++) {
      const x = ((i % 12) - 5.5) * 7.6 + random() * 2;
      const z = -35 - Math.floor(i / 12) * 18 - random() * 7.5;
      const h = 9 + random() * 22;
      const w = 3.5 + random() * 4.0;
      b.box(
        buildings[i % 3],
        x,
        -3 + h / 2,
        z,
        w,
        h,
        4.5 + random() * 2,
        0,
        false,
      );
      for (let tier = 2; tier < h - 1; tier += 1.55)
        b.box(
          m.cityBand,
          x,
          -3 + tier,
          z + 2.1,
          w * 0.91,
          0.046,
          0.05,
          0,
          false,
        );
    }
    for (let i = 0; i < 10; i++)
      sites.push([-37 + i * 7.6, -3.49, -23.8, 3.7 + random() * 2.5]);
  }
  b.finish();
  placeTrees(group, m, foliage, sites, hill ? 592 : 201, hill);
}

function sitePlinth(base, m, property, details, foliage) {
  const b = builders(base);
  const hill = property.id === "hillside";
  const plinth = hill ? m.rock : m.darkStone;
  const earth = hill ? m.soil : m.gravel;
  const floor = property.floors[0].y;
  b.bevel(plinth, -0.32, floor - 0.36, -2.04, 35.5, 0.65, 32.5, 0.075);
  b.bevel(earth, -0.33, floor - 0.88, -2.04, 35.83, 0.42, 32.83, 0.064);
  for (const xx of [-14.4, 14.4]) {
    const runs =
      xx < 0
        ? [
            [-14.8, -1.29],
            [1.29, 10.7],
          ]
        : [[-14.8, 10.7]];
    for (const [start, end] of runs) {
      const z = (start + end) / 2;
      b.box(plinth, xx, floor / 2 - 0.18, z, 2.2, -floor + 0.29, end - start);
      b.box(earth, xx, -0.085, z, 2.27, 0.11, end - start);
    }
    for (let i = 0; i < 12; i++) {
      const z = 9.55 - i * 2.14;
      if (xx > 0 || Math.abs(z) > 2.15)
        b.box(m.grass, xx, -0.016, z, 1.85, 0.034, 1.72, 0, false);
    }
  }
  if (hill) {
    for (let i = 0; i < 4; i++) {
      b.bevel(
        m.stone,
        -8 + i * 0.45,
        -0.31 - i * 0.73,
        -15.52 - i * 0.61,
        11.35,
        0.38,
        1.23,
        0.029,
      );
      b.box(
        m.grass,
        -8 + i * 0.45,
        -0.095 - i * 0.73,
        -15.48 - i * 0.61,
        10.97,
        0.039,
        1.11,
      );
    }
  }
  const front = property.floors[1].extent[3];
  const entry = property.floors[1].rooms.find((r) => r.type === "lobby");
  pave(b, m.paving, entry.center, front + 2.15, 5.7, 4.32, -0.049, 8, 5);
  if (property.id === "metropolitan") {
    const motor = property.floors[0].rooms.find(
      (room) => room.type === "garage",
    );
    const x = motor.center;
    const z = property.floors[0].extent[2];
    b.bevel(m.darkStone, x, floor - 0.073, z - 3.71, 10, 0.133, 7.19, 0.035);
    for (const side of [-1, 1]) {
      b.box(plinth, x + side * 5.05, floor + 0.87, z - 3.55, 0.21, 1.87, 7.14);
      b.box(
        m.lamp,
        x + side * 4.94,
        floor + 0.61,
        z - 3.54,
        0.027,
        0.034,
        6.5,
        0,
        false,
      );
    }
    for (let j = 0; j < 7; j++)
      b.box(
        m.deckLine,
        x,
        floor + 0.008,
        z - 0.39 - j * 0.88,
        6.97,
        0.013,
        0.032,
        0,
        false,
      );
  } else {
    pave(b, m.stone, -6.72, 10.39, 11.8, 5.14, floor - 0.07, 11, 6);
  }
  for (let i = 0; i < 8; i++) {
    const x = entry.center + (i % 2 === 0 ? -1 : 1) * 2.89;
    const z = front + 0.34 + Math.floor(i / 2) * 0.94;
    b.box(m.frame, x, 0.17, z, 0.09, 0.37, 0.09);
    b.box(m.lamp, x, 0.361, z, 0.087, 0.029, 0.087, 0, false);
  }
  b.finish();
  const sites = [
    [-13.7, 0, -11.65, hill ? 4.6 : 3.19],
    [12.5, 0, -11.8, hill ? 4.4 : 3.2],
    [-13.7, 0, 4.23, hill ? 3.7 : 2.6],
    [12.45, 0, 4.0, hill ? 3.6 : 2.8],
    [-6.15, -0.05, -15.1, hill ? 3.9 : 2.15],
    [-11.2, -0.06, -12.72, hill ? 4.5 : 2.55],
  ];
  if (hill) sites.push([7.9, -1.0, -16, 4.78], [-12.5, -1.5, -15.9, 6.12]);
  const placeholders = new THREE.Group();
  base.add(placeholders);
  placeTrees(
    placeholders,
    m,
    foliage,
    sites.slice(0, 2),
    hill ? 555 : 408,
    hill,
  );
  placeTrees(base, m, foliage, sites.slice(2), hill ? 556 : 409, hill);
  details.set("landscape", {
    types: ["landscape", "outdoor"],
    stage(models) {
      const specimens = hill ? models.tree : models.cypress;
      if (specimens) {
        placeholders.visible = false;
        for (const [x, y, z, h] of sites.slice(0, 2)) {
          placeModel(
            specimens,
            base,
            x,
            y,
            z,
            h * (hill ? 0.61 : 0.35),
            x * 0.4,
            { height: h },
          );
        }
      }
      for (const [x, z] of [
        [-12.23, -11.02],
        [-12.2, -13.04],
        [11.96, -10.92],
        [11.97, -13.33],
        [-7.98, -15.18],
      ]) {
        placeModel(models.fern, base, x, 0.25, z, 1.0, x * 0.91);
      }
      for (const x of [entry.center - 1.94, entry.center + 1.94])
        placeModel(models.planter, base, x, 0.002, front + 0.85, 0.62, x);
    },
  });
}

export function createEstate(m, property, water) {
  const villa = new THREE.Group();
  const base = new THREE.Group();
  const floors = new Map();
  const details = new Map();
  const context = new THREE.Group();
  const roof = new THREE.Group();
  const courtyard = new THREE.Group();
  villa.add(base, context, roof, courtyard);
  const foliage = createFoliage();
  contextSite(context, m, property, foliage);
  sitePlinth(base, m, property, details, foliage);
  poolCourt(courtyard, m, property, water, details);

  const stairs = builders(base);
  staircase(stairs, m, property);
  rainwaterDownpipe(stairs, m, property.floors.at(-1), property.floors[0].y);
  stairs.finish();
  for (const floor of property.floors) {
    const structure = new THREE.Group();
    const ceiling = new THREE.Group();
    floors.set(floor.id, { structure, ceiling });
    villa.add(structure, ceiling);
    const b = builders(structure);
    const cap = builders(ceiling);
    const [left, right, back, front] = floor.extent;
    const middle = (left + right) / 2;
    const width = right - left;
    const height = floor.height;
    const y = floor.y;
    const voidArea = floor.rooms.find((room) => room.type === "void");
    if (voidArea) {
      b.bevel(
        m.concrete,
        middle,
        y - 0.144,
        (front - 1.47) / 2,
        width,
        0.286,
        front + 1.47,
        0.04,
      );
      b.bevel(
        m.concrete,
        (left + voidArea.x0) / 2,
        y - 0.144,
        (back - 1.47) / 2,
        voidArea.x0 - left,
        0.286,
        -back - 1.47,
        0.037,
      );
      b.box(
        m.frame,
        voidArea.x0,
        y + 0.9,
        (back - 1.47) / 2,
        0.055,
        0.045,
        -back - 1.47,
      );
    } else {
      b.bevel(
        m.concrete,
        middle,
        y - 0.145,
        (front + back) / 2,
        width,
        0.288,
        front - back,
        0.045,
      );
    }
    pave(
      b,
      m.marble || m.floor,
      middle,
      0,
      width,
      2.9,
      y - 0.036,
      Math.ceil(width / 1.44),
      3,
    );
    groundFacade(b, m, floor, property);

    if (!floor.open) {
      const living = floor.id === "ground" && property.id === "metropolitan";
      const leftDivider = living ? 3.42 : right;
      cap.box(
        property.id === "hillside" ? m.oak : m.paleWall,
        (left + leftDivider) / 2,
        y + height - 0.143,
        (front + back) / 2,
        leftDivider - left,
        0.085,
        front - back - 0.18,
      );
      if (living)
        cap.box(
          m.paleWall,
          (right + leftDivider) / 2,
          y + height - 0.142,
          (front - 1.47) / 2,
          right - leftDivider,
          0.083,
          front + 1.47,
        );
      for (let x = left + 1; x < right; x += 2.15)
        cap.box(m.lamp, x, y + height - 0.191, 0, 0.107, 0.012, 0.32, 0, false);
    }

    for (const room of floor.rooms) {
      if (room.external) continue;
      roomShell(b, m, floor, room, property);
      if (room.type === "void") continue;
      const [x, z, w, d] = room.plan;
      const furnishings = new THREE.Group();
      furnishings.position.set(x + w / 2, y, z + d / 2);
      if (room.side > 0) furnishings.rotation.y = Math.PI;
      structure.add(furnishings);
      const furniture = builders(furnishings);
      if (room.type === "dining" && floor.id === "ground")
        furnishings.position.x += 1.48;
      if (room.type === "roof") roofPavilion(furniture, m, w, d, property.id);
      if (room.type === "systems")
        furnish(furniture, furnishings, m, room.type, w, d, property.id);
      furniture.finish();
      if (room.type !== "systems")
        details.set(room.id, {
          types: [room.type],
          stage(models) {
            const doubleHeight =
              property.id === "metropolitan" && room.id === property.living;
            const ceiling = doubleHeight
              ? property.floors[2].y + property.floors[2].height - 0.186
              : height - 0.186;
            furnish(
              furniture,
              furnishings,
              m,
              room.type,
              w,
              d,
              property.id,
              models,
              ceiling,
            );
            furniture.finish();
          },
        });
    }
    b.finish();
    cap.finish();
  }
  const top = property.floors.at(-1);
  if (!top.open) {
    const topBuilder = builders(roof);
    const [l, r, b, f] = top.extent;
    const y = top.y + top.height;
    topBuilder.bevel(
      m.darkWood,
      (l + r) / 2,
      y + 0.041,
      (b + f) / 2,
      r - l + 1.48,
      0.23,
      f - b + 1.49,
      0.063,
    );
    topBuilder.bevel(
      m.dark,
      (l + r) / 2,
      y + 0.183,
      (b + f) / 2,
      r - l + 1.31,
      0.11,
      f - b + 1.25,
      0.038,
    );
    topBuilder.box(
      m.gravel,
      (l + r) / 2,
      y + 0.245,
      (b + f) / 2,
      r - l + 0.36,
      0.064,
      f - b + 0.32,
      0,
      false,
    );
    fins(
      topBuilder,
      m,
      l - 0.45,
      r + 0.44,
      f + 0.48,
      y - 0.52,
      0.32,
      m.paleWood,
    );
    topBuilder.finish();
  }
  context.visible = false;

  return {
    villa,
    details,
    update(state) {
      const { cutaway, floorView = null, coast } = state;
      const chosen = property.floors.findIndex(
        (floor) => floor.id === floorView,
      );
      context.visible = coast > 0.5 && chosen < 0;
      roof.visible = chosen < 0;
      roof.position.y = cutaway * 2.1;
      courtyard.visible = chosen < 0 || property.floors[chosen].id === "ground";
      for (const [index, floor] of property.floors.entries()) {
        const { structure, ceiling } = floors.get(floor.id);
        const lift = chosen < 0 ? Math.max(index - 1, 0) * 1.56 * cutaway : 0;
        structure.visible = chosen < 0 || index <= chosen;
        structure.position.y = ceiling.position.y = lift;
        ceiling.visible = (chosen < 0 || index < chosen) && cutaway < 0.25;
      }
    },
  };
}
