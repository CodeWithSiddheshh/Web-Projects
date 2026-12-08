import * as THREE from "three";
import { placeModel } from "./assets.js";
import { chandelier } from "./construction.js";

const cylinder = new THREE.CylinderGeometry(1, 1, 1, 32);

function disc(b, material, x, y, z, radius, height, depth = radius) {
  const mesh = b.mesh(cylinder, material, x, y, z);
  mesh.scale.set(radius, height, depth);
  return mesh;
}

export function coastalLiving(b, group, m, models) {
  const y = 0.26;
  const tableX = -4.7;
  const tableZ = -3.61;
  b.bevel(m.rug, -4.55, y + 0.019, -3.66, 3.06, 0.032, 2.61, 0.014);
  placeModel(models.modernSofa, group, -3.44, y, -3.62, 2.53, -Math.PI / 2, {
    height: 0.97,
    depth: 1.02,
  });
  for (const [x, z, yaw] of [
    [-5.26, -2.57, 2.57],
    [-5.21, -4.72, 0.49],
  ]) {
    placeModel(models.chair, group, x, y, z, 0.7, yaw, { depth: 0.78 });
  }
  disc(b, m.walnut, tableX, y + 0.184, tableZ, 0.27, 0.36, 0.4);
  disc(b, m.champagneStone, tableX, y + 0.39, tableZ, 0.44, 0.071, 0.62);
  b.bevel(
    m.tanFabric,
    tableX + 0.12,
    y + 0.439,
    tableZ + 0.15,
    0.21,
    0.026,
    0.15,
    0.008,
    0.19,
  );
  b.bevel(
    m.creamCeramic,
    tableX - 0.16,
    y + 0.512,
    tableZ - 0.17,
    0.13,
    0.168,
    0.12,
    0.033,
  );
  placeModel(models.planter, group, -5.97, y, -2.15, 0.42, 0, { height: 0.65 });

  const center = -3.68;
  b.box(m.walnut, -6.276, 1.54, center, 0.076, 2.38, 2.91);
  for (let i = 0; i < 9; i++)
    b.box(m.darkWood, -6.229, 1.54, -4.98 + i * 0.053, 0.024, 2.37, 0.019);
  b.box(m.frame, -6.216, 1.55, center, 0.054, 0.85, 1.51);
  b.box(m.dark, -6.183, 1.55, center, 0.017, 0.785, 1.445, 0, false);
  b.bevel(m.walnut, -6.08, 0.56, center, 0.39, 0.31, 2.15, 0.027);
  b.box(m.champagneStone, -6.07, 0.721, center, 0.394, 0.027, 2.18);
  b.box(m.lamp, -6.21, 2.703, center, 0.022, 0.012, 2.82, 0, false);
  chandelier(b, m, -4.36, -3.69, 2.772, 1.32);
}

export function coastalBedroom(b, group, m, models) {
  const y = 3.2;
  const bedX = -2.22;
  const bedZ = -3.96;
  b.bevel(m.rug, bedX, y + 0.021, -3.77, 3.25, 0.032, 2.62, 0.014);
  placeModel(models.bed, group, bedX, y + 0.026, bedZ, 1.96, 0, {
    height: 1.16,
    depth: 2.17,
  });
  b.box(m.walnut, bedX, 4.286, -5.274, 3.33, 2.118, 0.055);
  for (let i = 0; i < 5; i++)
    b.bevel(
      m.upholsteredLinen,
      bedX + (i - 2) * 0.554,
      4.528,
      -5.21,
      0.533,
      1.31,
      0.077,
      0.025,
    );
  b.box(m.lamp, bedX, 5.212, -5.204, 2.795, 0.013, 0.021, 0, false);
  for (const side of [-1, 1]) {
    const x = bedX + side * 1.257;
    placeModel(models.nightstand, group, x, y + 0.013, -4.7, 0.45, 0, {
      height: 0.53,
      depth: 0.43,
    });
    b.box(m.frame, x, 4.43, -5.145, 0.074, 0.212, 0.041);
    disc(b, m.opal, x, 4.435, -5.062, 0.067, 0.206);
  }
  // The wardrobe opens onto the clear aisle along the west side of the bed.
  placeModel(models.wardrobe, group, -4.414, y, -4.8, 1.06, Math.PI / 2, {
    height: 2.18,
    depth: 0.55,
  });
  b.box(m.walnut, -4.651, 4.331, -4.8, 0.089, 2.263, 1.1);
  b.box(m.walnut, -4.437, 5.43, -4.8, 0.53, 0.12, 1.1);
  placeModel(models.chair, group, -0.61, y, -3.53, 0.61, 0.33, { depth: 0.66 });
  disc(b, m.walnut, -0.52, y + 0.228, -4.07, 0.12, 0.448);
  disc(b, m.champagneStone, -0.52, y + 0.462, -4.07, 0.176, 0.042);
  b.bevel(m.creamCeramic, -0.52, y + 0.544, -4.07, 0.1, 0.126, 0.107, 0.03);
}

export function outdoorSeat(b, m, x, y, z, width, yaw) {
  const part = (material, u, v, w, span, height, depth, radius) => {
    const px = x + u * Math.cos(yaw) + w * Math.sin(yaw);
    const pz = z - u * Math.sin(yaw) + w * Math.cos(yaw);
    b.bevel(material, px, y + v, pz, span, height, depth, radius, yaw);
  };
  for (const u of [-width / 2 + 0.09, width / 2 - 0.09]) {
    part(m.walnut, u, 0.15, 0, 0.11, 0.3, 0.66, 0.024);
    part(m.walnut, u, 0.56, 0.005, 0.084, 0.065, 0.64, 0.023);
  }
  part(m.walnut, 0, 0.263, 0, width, 0.107, 0.67, 0.034);
  part(m.linen, 0, 0.36, 0.055, width - 0.15, 0.153, 0.56, 0.057);
  part(m.linen, 0, 0.594, -0.239, width - 0.17, 0.404, 0.171, 0.066);
  part(m.tanFabric, -width * 0.21, 0.551, -0.124, 0.259, 0.272, 0.117, 0.051);
}

export function outdoorTable(b, m, x, y, z) {
  disc(b, m.walnut, x, y + 0.17, z, 0.152, 0.34);
  disc(b, m.champagneStone, x, y + 0.358, z, 0.386, 0.063);
  b.bevel(
    m.creamCeramic,
    x + 0.1,
    y + 0.45,
    z - 0.087,
    0.113,
    0.123,
    0.12,
    0.033,
  );
}
