import * as THREE from "three";
import { placeModel, stageVehicle } from "./assets.js";
import { rooftopSystems } from "./systems.js";
import { chandelier } from "./construction.js";

const oval = new THREE.SphereGeometry(1, 20, 12);
const round = new THREE.CylinderGeometry(1, 1, 1, 24);
const ring = new THREE.TorusGeometry(1, 0.085, 10, 30);
const leaf = new THREE.SphereGeometry(1, 7, 5);

export function furnish(
  builder,
  group,
  m,
  type,
  w,
  d,
  style,
  models = {},
  ceiling = 2.72,
) {
  const { box, bevel, mesh } = builder;
  const wood = style === "metropolitan" ? m.darkWood : m.oak || m.wood;
  const stone = style === "hillside" ? m.stone : m.marble || m.floor;
  const metal = style === "metropolitan" ? m.frame : m.bronze;
  const fabric = style === "hillside" ? m.tanFabric : m.linen;
  const half = w / 2;
  const far = -d / 2 + 0.48;
  const safeWidth = Math.max(1.4, w - 0.75);
  const near = d / 2 - 0.45;
  const roomDepth = -d * 0.16;

  function cylindrical(material, x, y, z, r, height) {
    const part = mesh(round, material, x, y, z);
    part.scale.set(r, height, r);
    return part;
  }
  function ellipse(material, x, y, z, a, b, c) {
    const part = mesh(oval, material, x, y, z);
    part.scale.set(a, b, c);
    return part;
  }
  function plant(x, z, height = 0.68) {
    if (placeModel(models.planter, group, x, 0, z, 0.4 + height * 0.22, 0.48))
      return;
    cylindrical(m.ceramic, x, 0.16, z, 0.19, 0.31);
    for (let index = 0; index < 9; index++) {
      const theta = index * 2.4;
      const h = height * (0.59 + Math.sin(theta) * 0.16);
      const stem = cylindrical(
        m.bark,
        x + Math.cos(theta) * 0.07,
        0.3 + h / 2,
        z + Math.sin(theta) * 0.09,
        0.011,
        h,
      );
      stem.rotation.z = Math.sin(theta) * 0.26;
      const frond = mesh(
        leaf,
        m.leaf[index % 3],
        x + Math.cos(theta) * h * 0.59,
        0.29 + h,
        z + Math.sin(theta) * h * 0.46,
        theta,
        false,
      );
      frond.scale.set(h * 0.55, 0.045, 0.12);
    }
  }
  function books(x, y, z, count = 5) {
    for (let i = 0; i < count; i++)
      box(
        [wood, m.rustFabric, m.linen, m.dark][i % 4],
        x + i * 0.048,
        y + 0.085 + (i % 3) * 0.027,
        z,
        0.039,
        0.174 + (i % 3) * 0.052,
        0.138,
        0,
        false,
      );
  }
  function picture(x, y, z, width = 1.08) {
    box(wood, x, y, z, width, 0.79, 0.039);
    box(m.linen, x, y, z + 0.025, width - 0.08, 0.705, 0.018, 0, false);
    box(
      m.tanFabric,
      x - width * 0.13,
      y - 0.064,
      z + 0.037,
      width * 0.43,
      0.29,
      0.012,
      0,
      false,
      -0.24,
    );
    box(
      m.rustFabric,
      x + width * 0.16,
      y + 0.084,
      z + 0.039,
      width * 0.28,
      0.25,
      0.013,
      0,
      false,
      0.18,
    );
  }
  function seat(x, z, yaw = 0, scale = 1) {
    if (placeModel(models.chair, group, x, 0, z, 0.72 * scale, yaw)) return;
    const local = (dx, dz) => [
      x + (dx * Math.cos(yaw) + dz * Math.sin(yaw)) * scale,
      z + (-dx * Math.sin(yaw) + dz * Math.cos(yaw)) * scale,
    ];
    for (const ax of [-0.27, 0.27])
      for (const az of [-0.25, 0.25]) {
        const [px, pz] = local(ax, az);
        box(wood, px, 0.19 * scale, pz, 0.055, 0.38 * scale, 0.055, yaw);
      }
    bevel(
      fabric,
      x,
      0.405 * scale,
      z,
      0.63 * scale,
      0.14,
      0.57 * scale,
      0.046,
      yaw,
    );
    const [bx, bz] = local(0, -0.26);
    bevel(
      fabric,
      bx,
      0.7 * scale,
      bz,
      0.6 * scale,
      0.47 * scale,
      0.11,
      0.045,
      yaw,
    ).rotateX(-0.11);
    for (const px of [-0.29, 0.29]) {
      const [ax, az] = local(px, -0.035);
      bevel(wood, ax, 0.62 * scale, az, 0.06, 0.071, 0.53 * scale, 0.022, yaw);
    }
  }
  function sofa(x, z, width = 2.5, yaw = 0) {
    if (
      placeModel(models.modernSofa, group, x, 0, z, width, yaw, {
        height: 1.05,
        depth: 1.07,
      })
    )
      return;
    const groupBox = (material, dx, y, dz, ww, hh, dd, r) => {
      const a = x + dx * Math.cos(yaw) + dz * Math.sin(yaw);
      const b = z - dx * Math.sin(yaw) + dz * Math.cos(yaw);
      return bevel(material, a, y, b, ww, hh, dd, r, yaw);
    };
    groupBox(wood, 0, 0.16, 0, width * 0.98, 0.16, 0.86, 0.038);
    groupBox(fabric, 0, 0.37, 0, width, 0.28, 0.94, 0.085);
    groupBox(fabric, 0, 0.76, -0.38, width, 0.61, 0.21, 0.092);
    for (const dx of [-width * 0.459, width * 0.459])
      groupBox(fabric, dx, 0.55, 0.02, 0.19, 0.37, 0.87, 0.084);
    for (let i = 0; i < 3; i++) {
      groupBox(
        fabric,
        (i - 1) * width * 0.28,
        0.535,
        0.07,
        width * 0.272,
        0.19,
        0.66,
        0.057,
      );
      groupBox(
        i === 0 ? m.tanFabric : i === 2 ? m.rustFabric : fabric,
        (i - 1) * width * 0.267,
        0.78,
        -0.235,
        width * 0.235,
        0.34,
        0.15,
        0.064,
      );
    }
  }
  function pendant(x, z, top = 2.85, r = 0.23) {
    const wire = top - 0.48;
    cylindrical(m.frame, x, top - 0.22, z, 0.014, 0.44);
    const shade = cylindrical(m.bronze, x, wire, z, r, 0.12);
    shade.material = metal;
    cylindrical(m.lamp, x, wire - 0.071, z, r * 0.82, 0.023).castShadow = false;
  }
  function rug(x, z, ww, dd) {
    bevel(m.rug, x, 0.024, z, ww, 0.032, dd, 0.015);
    for (const offset of [-1, 1])
      box(
        fabric,
        x,
        0.043,
        z + offset * (dd * 0.5 - 0.1),
        ww - 0.19,
        0.006,
        0.018,
        0,
        false,
      );
  }
  function dining(outside = false) {
    const width = Math.min(safeWidth * 0.57, 3.14);
    const zz = roomDepth - 0.31;
    const depth = Math.min(1.2, d * 0.36);
    const table = placeModel(models.diningTable, group, 0, 0, zz, width, 0, {
      height: 0.8,
      depth,
    });
    const tableHeight = table
      ? models.diningTable.size.y * table.children[0].scale.y
      : 0.825;
    if (!table) {
      bevel(outside ? wood : stone, 0, 0.78, zz, width, 0.09, depth, 0.033);
      for (const xx of [-width * 0.38, width * 0.38])
        box(wood, xx, 0.4, zz, 0.15, 0.72, 0.56);
    }
    for (const xx of [-width * 0.33, 0, width * 0.33]) {
      for (const sign of [-1, 1]) {
        const chairZ = zz + sign * (depth * 0.5 + 0.49);
        const yaw = sign > 0 ? Math.PI : 0;
        if (
          !placeModel(models.diningChair, group, xx, 0, chairZ, 0.48, yaw, {
            height: 0.96,
            depth: 0.62,
          })
        )
          seat(xx, chairZ, yaw, 0.86);
        cylindrical(
          m.porcelain,
          xx,
          tableHeight + 0.014,
          zz + sign * depth * 0.3,
          0.105,
          0.019,
        );
        cylindrical(
          m.glass,
          xx + 0.15,
          tableHeight + 0.07,
          zz + sign * depth * 0.31,
          0.029,
          0.112,
        );
        box(
          m.linen,
          xx - 0.175,
          tableHeight + 0.005,
          zz + sign * depth * 0.29,
          0.1,
          0.01,
          0.15,
          0,
          false,
        );
      }
    }
    ellipse(m.ceramic, 0, tableHeight + 0.106, zz, 0.126, 0.1, 0.129);
    if (!outside) {
      for (const x of [-0.65, 0.65]) pendant(x, zz, 2.78, 0.21);
      bevel(wood, -half + 0.41, 0.51, far + 0.43, 0.66, 0.92, 1.48, 0.034);
    } else {
      for (const x of [-half + 0.35, half - 0.35]) plant(x, far + 0.32, 1.11);
    }
  }
  function living(compact = false, outside = false) {
    const width = Math.min(safeWidth * 0.64, 3.4);
    const farSeat = -d * 0.3;
    const tablePosition = -d * 0.03;
    if (!outside)
      rug(0, -d * 0.025, Math.min(safeWidth, 4.62), Math.min(d * 0.74, 3.43));
    sofa(0, farSeat, width);
    const tableWidth = Math.min(1.5, width * 0.76);
    const ovalTop = new THREE.CylinderGeometry(1, 1, 0.064, 44);
    const top = mesh(
      ovalTop,
      outside ? m.oak : m.marble,
      0,
      0.425,
      tablePosition,
    );
    top.scale.set(tableWidth * 0.5, 1, 0.415);
    for (const side of [-1, 1])
      bevel(
        wood,
        side * tableWidth * 0.235,
        0.21,
        tablePosition,
        0.15,
        0.4,
        0.42,
        0.039,
      );
    const book = bevel(
      m.dark,
      0.17,
      0.466,
      tablePosition - 0.095,
      0.245,
      0.023,
      0.174,
      0.009,
    );
    book.rotation.y = 0.18;
    bevel(
      m.linen,
      0.16,
      0.486,
      tablePosition - 0.085,
      0.205,
      0.018,
      0.152,
      0.006,
      0.29,
    );
    cylindrical(m.ceramic, -0.27, 0.523, tablePosition + 0.085, 0.069, 0.133);
    const seatX = Math.min(0.71, safeWidth * 0.21);
    const chairZ = Math.min(near - 0.32, d * 0.27);
    for (const side of [-1, 1])
      seat(side * seatX, chairZ, Math.PI + side * 0.12, compact ? 0.8 : 0.94);
    if (safeWidth > 3.5) plant(half - 0.46, far + 0.16);
    if (!outside) {
      chandelier(builder, m, 0, tablePosition, ceiling, compact ? 1.07 : 1.51);
      if (safeWidth > 2.15) {
        const side = style === "coastal" && !compact ? -1 : 1;
        const x = side * (half - 0.2);
        bevel(wood, x, 0.29, tablePosition, 0.35, 0.57, 1.48, 0.043);
        box(wood, x + side * 0.08, 1.125, tablePosition, 0.095, 1.11, 1.66);
        box(m.frame, x + side * 0.014, 1.23, tablePosition, 0.066, 0.7, 1.26);
        box(m.dark, x - side * 0.025, 1.23, tablePosition, 0.022, 0.66, 1.21);
        box(
          m.lamp,
          x - side * 0.035,
          0.611,
          tablePosition,
          0.022,
          0.013,
          1.15,
          0,
          false,
        );
      }
    } else {
      for (const side of [-1, 1]) {
        const x = side * (half - 0.34);
        plant(x, far + 0.53, 0.7);
        cylindrical(m.frame, x, 0.16, near - 0.27, 0.076, 0.32);
        cylindrical(m.opal, x, 0.35, near - 0.27, 0.062, 0.1).castShadow =
          false;
      }
    }
    if (style === "hillside" && compact && !outside && d > 4.4) {
      bevel(m.darkStone, 0, 0.79, far - 0.08, 1.85, 1.31, 0.3, 0.041);
      box(m.dark, 0, 0.65, far + 0.095, 1.26, 0.52, 0.07);
      box(m.lamp, 0, 0.424, far + 0.137, 1.13, 0.042, 0.025, 0, false);
    }
  }
  function genkan() {
    const x = -half + 0.34;
    const displayZ = far + 0.85;
    const span = Math.min(1.66, d * 0.56);
    rug(
      half * 0.26,
      near - 0.36,
      Math.min(safeWidth * 0.65, 1.34),
      Math.min(d * 0.41, 1.16),
    );
    bevel(wood, x, 0.85, displayZ, 0.52, 0.055, span, 0.023);
    bevel(wood, x, 0.13, displayZ, 0.51, 0.055, span, 0.018);
    for (const stop of [-1, 1])
      box(
        wood,
        x,
        0.48,
        displayZ + stop * (span * 0.5 - 0.04),
        0.51,
        0.71,
        0.058,
      );
    box(m.darkWood, x - 0.245, 0.48, displayZ, 0.043, 0.71, span);
    box(wood, x, 0.496, displayZ, 0.49, 0.041, span - 0.095);
    box(
      m.lamp,
      x + 0.105,
      0.798,
      displayZ,
      0.024,
      0.013,
      span - 0.16,
      0,
      false,
    );
    for (const [shelf, y] of [0.17, 0.526].entries()) {
      for (const side of [-1, 1])
        placeModel(
          models.shoe,
          group,
          x + 0.004,
          y,
          displayZ + 0.27 * (shelf - 0.5) + side * 0.152,
          0.115,
          Math.PI / 2 + side * 0.09,
          { height: 0.12, depth: 0.275 },
        );
    }
    const benchZ = Math.min(near - 0.44, displayZ + span * 0.5 + 0.48);
    bevel(wood, x, 0.42, benchZ, 0.46, 0.095, 0.79, 0.034);
    bevel(m.tanFabric, x, 0.493, benchZ, 0.4, 0.072, 0.7, 0.028);
    for (const z of [benchZ - 0.29, benchZ + 0.29])
      box(wood, x, 0.199, z, 0.35, 0.39, 0.042);
    cylindrical(m.ceramic, x, 0.965, displayZ - 0.32, 0.091, 0.18);
    plant(half - 0.32, far + 0.2, 0.59);
  }
  function kitchen() {
    const width = Math.min(safeWidth, 5.8);
    const cabinet = far + 0.23;
    const appliance = width * 0.27;
    const gap = 0.79;
    for (const [a, b] of [
      [-width / 2, appliance - gap * 0.5],
      [appliance + gap * 0.5, width / 2],
    ]) {
      if (b - a > 0.17) {
        bevel(wood, (a + b) * 0.5, 0.46, cabinet, b - a, 0.88, 0.64, 0.033);
        bevel(
          stone,
          (a + b) * 0.5,
          0.937,
          cabinet,
          b - a + 0.035,
          0.065,
          0.72,
          0.021,
        );
      }
    }
    placeModel(models.range, group, appliance, 0.006, cabinet, 0.72, 0, {
      height: 1.03,
      depth: 0.75,
    });
    placeModel(
      models.cabinet,
      group,
      -width * 0.433,
      0.022,
      cabinet - 0.015,
      0.71,
      0,
      { height: 2.12, depth: 0.66 },
    );
    box(m.bronze, -width * 0.17, 0.94, cabinet + 0.06, 0.47, 0.021, 0.3);
    const tap = mesh(ring, m.bronze, -width * 0.17, 1.09, cabinet - 0.04);
    tap.scale.set(0.095, 0.11, 0.08);
    for (let i = 0; i < Math.floor(width / 0.58); i++) {
      const x = -width / 2 + 0.29 + i * 0.58;
      if (Math.abs(x - appliance) < 0.49) continue;
      box(m.darkWood, x, 0.46, cabinet + 0.324, 0.017, 0.72, 0.013);
      box(m.bronze, x + 0.22, 0.65, cabinet + 0.35, 0.11, 0.018, 0.027);
    }
    placeModel(
      models.toaster,
      group,
      -width * 0.06,
      0.976,
      cabinet - 0.05,
      0.22,
      0,
      { height: 0.22, depth: 0.31 },
    );
    const island = Math.min(safeWidth * 0.65, 3.3);
    const zz = far + Math.min(1.9, d * 0.43);
    bevel(wood, 0, 0.43, zz, island, 0.82, 0.89, 0.037);
    bevel(stone, 0, 0.89, zz, island + 0.16, 0.12, 1.04, 0.044);
    for (const x of [-island * 0.3, island * 0.3]) {
      const stoolZ = zz + 0.78;
      placeModel(models.stool, group, x, 0.002, stoolZ, 0.44, 0, {
        height: 0.66,
        depth: 0.49,
      });
      pendant(x, zz, 2.75, 0.23);
    }
    cylindrical(m.ceramic, 0.34, 0.97, zz, 0.14, 0.047);
  }
  function bed(primary) {
    const width = Math.min(primary ? 1.95 : 1.58, safeWidth * 0.62);
    const zz = far + 1.1;
    rug(
      0,
      zz + 0.5,
      Math.min(safeWidth, width + 1.06),
      Math.min(3.15, d * 0.68),
    );
    placeModel(models.bed, group, 0, 0.029, zz, width, 0, {
      height: 1.19,
      depth: 2.18,
    });
    for (const sign of [-1, 1]) {
      if (half - width / 2 > 0.39) {
        const x = sign * (width / 2 + 0.29);
        placeModel(models.nightstand, group, x, 0.016, zz - 0.67, 0.48, 0, {
          height: 0.55,
          depth: 0.44,
        });
        cylindrical(metal, x, 0.69, zz - 0.68, 0.031, 0.25);
        cylindrical(m.lamp, x, 0.85, zz - 0.68, 0.108, 0.17);
      }
    }
    if (half > 2.12) seat(half - 0.55, far + 1.85, 1.3, 0.88);
    placeModel(
      models.wardrobe,
      group,
      -half + 0.3,
      0.006,
      far + 1.58,
      0.96,
      Math.PI / 2,
      { height: 1.93, depth: 0.54 },
    );
    if (!primary && half > 1.7)
      plant(half - 0.28, Math.min(near - 0.16, far + 1.68), 0.68);
    if (primary && d > 4.4)
      bevel(
        fabric,
        0,
        0.29,
        zz + 1.31,
        Math.min(1.56, width),
        0.42,
        0.45,
        0.07,
      );
  }
  function bath(full) {
    const zz = far + 0.22;
    const sink = Math.min(full ? 1.57 : 1.18, safeWidth * 0.7);
    const basinX = -half + sink * 0.5 + 0.29;
    placeModel(
      full ? models.vanity : models.sink,
      group,
      basinX,
      0.008,
      zz,
      Math.min(sink, 0.94),
      0,
      { height: 0.93, depth: 0.58 },
    );
    box(metal, basinX, 1.54, zz - 0.343, sink * 0.91, 0.72, 0.043);
    box(m.mirror, basinX, 1.54, zz - 0.315, sink * 0.86, 0.67, 0.017, 0, false);
    box(m.lamp, basinX, 1.96, zz - 0.29, sink * 0.91, 0.017, 0.03, 0, false);
    if (!full) {
      placeModel(
        models.toilet,
        group,
        half - 0.46,
        0.008,
        far + 0.36,
        0.43,
        0,
        { height: 0.79, depth: 0.73 },
      );
      return;
    }
    const left = -half + 0.51;
    const right = half - 0.55;
    const showerZ = Math.min(near - 0.36, d * 0.24);
    const tubZ = far + 0.9;
    const toiletZ = near - 0.43;
    placeModel(models.tub, group, right, 0.013, tubZ, 1.53, Math.PI / 2, {
      height: 0.59,
      depth: 0.72,
    });
    placeModel(
      models.toilet,
      group,
      right,
      0.009,
      toiletZ,
      0.44,
      -Math.PI / 2,
      { height: 0.78, depth: 0.69 },
    );
    box(wood, half - 0.32, 0.86, toiletZ - 0.56, 0.55, 1.7, 0.085);
    box(
      m.lamp,
      half - 0.57,
      1.01,
      toiletZ - 0.57,
      0.016,
      0.29,
      0.031,
      0,
      false,
    );
    bevel(stone, left, 0.041, showerZ, 0.92, 0.065, 1.12, 0.02);
    box(m.railGlass, left + 0.43, 1.11, showerZ + 0.16, 0.024, 2.03, 0.79);
    box(metal, left + 0.43, 2.13, showerZ + 0.16, 0.039, 0.034, 0.79);
    box(m.railGlass, left, 1.11, showerZ + 0.56, 0.9, 2.03, 0.025);
    placeModel(
      models.shower,
      group,
      left,
      1.93,
      showerZ + 0.38,
      0.32,
      Math.PI,
      { height: 0.25, depth: 0.31 },
    );
    box(metal, left, 1.52, showerZ + 0.48, 0.026, 1.06, 0.025);
    box(metal, left, 0.078, showerZ + 0.31, 0.49, 0.014, 0.064);
    for (let i = 0; i < 8; i++)
      box(
        m.dark,
        left - 0.198 + i * 0.056,
        0.088,
        showerZ + 0.31,
        0.027,
        0.008,
        0.034,
        0,
        false,
      );
    const rackZ = (showerZ + zz) * 0.5;
    for (const y of [0.88, 1.03])
      box(metal, -half + 0.14, y, rackZ, 0.21, 0.023, 0.42);
    bevel(m.linen, -half + 0.15, 0.956, rackZ, 0.215, 0.11, 0.3, 0.027);
    cylindrical(m.ceramic, basinX + 0.36, 0.98, zz, 0.049, 0.115);
  }
  function office(open = false) {
    const span = Math.min(2.15, safeWidth * 0.69);
    const z = open ? 0.29 : far + d * 0.3;
    const deskX = open ? -0.85 : 0;
    const depth = open ? 0.47 : 0.75;
    bevel(wood, deskX, 0.775, z, span, 0.068, depth, 0.033);
    for (const x of [-span * 0.43, span * 0.43])
      box(metal, deskX + x, 0.393, z, 0.095, 0.72, depth - 0.12);
    seat(deskX, z - (open ? 0.54 : 0.62), 0, 0.77);
    bevel(m.frame, deskX + 0.21, 0.826, z - 0.09, 0.43, 0.017, 0.29, 0.008);
    box(m.dark, deskX + 0.21, 0.949, z - 0.212, 0.43, 0.24, 0.017);
    books(deskX - span * 0.34, 0.816, z + 0.09, 5);
    const side = -half + 0.24;
    for (let i = 0; i < (open ? 2 : 5); i++) {
      const y = 0.29 + i * 0.4;
      box(wood, side, y, far + 0.57, 0.48, 0.045, open ? 0.52 : 1.16);
      books(side - 0.17, y + 0.023, far + (open ? 0.57 : 0.94), 6);
    }
    if (!open) {
      box(wood, side, 1.05, far + 0.02, 0.49, 2.1, 0.052);
      box(wood, side, 1.05, far + 1.15, 0.49, 2.1, 0.052);
      plant(half - 0.4, far + 0.23);
    }
  }
  function cinema() {
    const sw = Math.min(safeWidth * 0.83, 4.9);
    box(m.dark, 0, 1.56, far - 0.22, sw + 0.13, 1.78, 0.09);
    box(m.projection, 0, 1.56, far - 0.162, sw, 1.67, 0.019);
    box(m.lamp, 0, 0.6, far - 0.14, sw, 0.025, 0.012, 0, false);
    for (const x of [-half + 0.15, half - 0.15]) {
      for (let i = 0; i < 5; i++)
        box(m.darkWood, x, 1.38, far + 0.55 + i * 0.58, 0.13, 2.22, 0.1);
    }
    for (let row = 0; row < 2; row++) {
      const z = far + 1.72 + row * Math.min(1.1, d * 0.2);
      for (let col = -1; col <= 1; col++) {
        const x = col * 0.81;
        placeModel(
          models.theatreChair,
          group,
          x,
          row * 0.13,
          z,
          0.68,
          Math.PI,
          { height: 0.96, depth: 0.78 },
        );
      }
      if (row) box(m.darkWood, 0, 0.065, z, 2.67, 0.13, 0.8);
      box(m.lamp, -1.45, 0.049, z, 0.1, 0.02, 0.35, 0, false);
    }
  }
  function fitness() {
    const x = -half + 0.78;
    bevel(m.frame, x, 0.14, far + 1.12, 0.72, 0.15, 1.62, 0.052);
    bevel(m.dark, x, 0.226, far + 1.12, 0.58, 0.033, 1.4, 0.012);
    for (const s of [-1, 1]) {
      box(metal, x + s * 0.31, 0.57, far + 0.54, 0.052, 0.91, 0.052);
      box(m.dark, x + s * 0.31, 1.02, far + 0.75, 0.07, 0.075, 0.52);
    }
    box(m.frame, x, 1.11, far + 0.47, 0.48, 0.19, 0.13);
    box(
      m.mirror,
      0,
      1.33,
      far - 0.27,
      Math.min(2.9, safeWidth * 0.58),
      1.54,
      0.046,
      0,
      false,
    );
    const benchX = half - 0.87;
    bevel(m.dark, benchX, 0.44, far + 1.2, 0.44, 0.16, 1.05, 0.054);
    for (const z of [far + 0.82, far + 1.54])
      box(metal, benchX, 0.211, z, 0.42, 0.41, 0.065);
    for (let i = 0; i < 5; i++) {
      const xx = half - 0.64 - i * 0.23;
      const z = far + 0.35;
      cylindrical(m.dark, xx, 0.092, z, 0.08, 0.12).rotateZ(Math.PI / 2);
      cylindrical(m.dark, xx + 0.13, 0.092, z, 0.077, 0.12).rotateZ(
        Math.PI / 2,
      );
      box(m.bronze, xx + 0.065, 0.093, z, 0.14, 0.032, 0.032);
    }
    bevel(m.rustFabric, -0.25, 0.028, near - 0.65, 1.61, 0.036, 0.61, 0.016);
  }
  function garage() {
    const bays = style === "metropolitan" ? 3 : 2;
    const span = Math.min((w - 0.6) / bays, 2.94);
    for (let i = 0; i < bays; i++) {
      const x = (i - (bays - 1) / 2) * span;
      const z = far + 2.52;
      stageVehicle(
        i % 2 === 0 ? models.car : models.secondCar,
        group,
        x,
        0.016,
        z,
        Math.min(4.42, d - 0.75),
      );
      for (const dx of [-span * 0.46, span * 0.46])
        box(m.linen, x + dx, 0.02, z, 0.038, 0.012, 4.58, 0, false);
      box(m.lamp, x, 2.76, z, 0.059, 0.027, 3.82, 0, false);
    }
    placeModel(
      models.cabinet,
      group,
      half - 0.58,
      0.007,
      far + 0.65,
      0.98,
      Math.PI / 2,
      { height: 0.86, depth: 0.57 },
    );
    box(m.frame, half - 0.58, 0.891, far + 0.65, 0.7, 0.063, 1.43);
    for (let i = 0; i < 5; i++)
      box(
        m.bronze,
        half - 0.63,
        1.05 + i * 0.135,
        far - 0.12,
        0.13,
        0.045,
        0.05,
      );
  }
  function roofPlanting(full) {
    const length = Math.min(d * 0.65, 2.46);
    for (const side of full ? [-1, 1] : [-1]) {
      const x = side * (half - 0.35);
      const z = far + length * 0.53;
      bevel(stone, x, 0.155, z, 0.52, 0.29, length, 0.026);
      box(m.soil, x, 0.305, z, 0.43, 0.021, length - 0.1, 0, false);
      for (let i = 0; i < Math.floor(length / 0.46); i++) {
        placeModel(
          models.fern,
          group,
          x,
          0.316,
          z - length * 0.5 + 0.22 + i * 0.46,
          0.41,
          i * 1.37,
          { height: 0.68 },
        );
      }
      box(m.lamp, x, 0.191, z + length * 0.5, 0.31, 0.035, 0.019, 0, false);
    }
  }

  switch (type) {
    case "systems":
      rooftopSystems(builder, group, m, w, d, style, models);
      break;
    case "living":
      living();
      break;
    case "lounge":
    case "reception":
      living(true);
      break;
    case "balcony":
      living(true, true);
      break;
    case "dining":
      dining();
      break;
    case "outdoor":
      dining(true);
      break;
    case "garden":
      dining(true);
      roofPlanting(true);
      break;
    case "kitchen":
      kitchen();
      break;
    case "master":
      bed(true);
      break;
    case "bedroom":
      bed(false);
      break;
    case "bath":
      bath(true);
      break;
    case "powder":
      bath(false);
      break;
    case "office":
      office();
      break;
    case "guest-office":
      office(true);
      break;
    case "gym":
      fitness();
      break;
    case "theatre":
      cinema();
      break;
    case "garage":
      garage();
      break;
    case "gaming":
      living(true);
      if (d > 4) {
        bevel(wood, half - 0.92, 0.76, near - 1.2, 1.04, 0.14, 1.43, 0.046);
        box(m.dark, half - 0.92, 0.85, near - 1.2, 0.85, 0.027, 1.22);
        for (const s of [-1, 1]) {
          box(
            m.bronze,
            half - 0.92 + s * 0.31,
            0.91,
            near - 1.2,
            0.052,
            0.094,
            1.06,
          );
          cylindrical(
            m.porcelain,
            half - 0.92 + s * 0.22,
            0.895,
            near - 1.2,
            0.034,
            0.051,
          );
        }
        cylindrical(m.porcelain, half - 0.9, 0.881, near - 1.08, 0.033, 0.043);
      }
      break;
    case "dressing":
      for (const sign of [-1, 1]) {
        placeModel(
          models.wardrobe,
          group,
          sign * (half - 0.29),
          0,
          far + 1.05,
          1.27,
          (sign * Math.PI) / 2,
          { height: 2.15, depth: 0.55 },
        );
      }
      box(
        m.mirror,
        0,
        1.32,
        far - 0.29,
        Math.min(1.2, safeWidth * 0.42),
        1.44,
        0.043,
        0,
        false,
      );
      break;
    case "roof":
      living(true, true);
      roofPlanting(false);
      bevel(wood, half - 0.67, 0.53, far + 0.88, 0.88, 1.06, 1.7, 0.044);
      bevel(stone, half - 0.67, 1.08, far + 0.88, 1.0, 0.1, 1.87, 0.024);
      for (const x of [half - 0.88, half - 0.46])
        cylindrical(m.glass, x, 1.18, far + 0.78, 0.056, 0.15);
      break;
    case "lobby":
    case "genkan":
      genkan();
      break;
  }
}
