import * as THREE from "three";

export function chandelier(builder, m, x, z, ceiling, width = 1.3) {
  const { mesh, box } = builder;
  const bodyY = Math.min(ceiling - 0.4, 3.18);
  const mount = new THREE.CylinderGeometry(0.115, 0.115, 0.033, 24);
  mesh(mount, m.bronze, x, ceiling - 0.019, z);
  for (const side of [-1, 1]) {
    box(
      m.bronze,
      x + side * width * 0.26,
      (ceiling - 0.035 + bodyY) / 2,
      z,
      0.014,
      ceiling - bodyY - 0.035,
      0.014,
    );
  }
  box(m.bronze, x, ceiling - 0.044, z, width * 0.59, 0.024, 0.066);
  box(m.bronze, x, bodyY, z, width, 0.038, 0.068);
  const diffuser = new THREE.SphereGeometry(0.106, 18, 12);
  diffuser.scale(1, 0.83, 1);
  for (const [index, spread] of [-0.44, -0.22, 0, 0.22, 0.44].entries()) {
    const xx = x + spread * width;
    const zz = z + (index % 2 === 0 ? -0.13 : 0.13);
    box(m.bronze, xx, bodyY, z, 0.026, 0.027, 0.3);
    box(m.bronze, xx, bodyY - 0.044, zz, 0.061, 0.11, 0.061);
    mesh(diffuser, m.opal, xx, bodyY - 0.14, zz, 0, false);
  }
}

export function staircase(builder, m, property) {
  const { box } = builder;
  const base = property.riserX;
  const z = property.landing;
  const run = property.stairRun;
  const width = 1.31;
  const floors = property.floors;
  const finish = property.id === "hillside" ? m.stone : m.concrete;
  const rail = m.frame;
  for (let i = 0; i < floors.length; i++) {
    const y = floors[i].y;
    box(finish, base - 0.73, y - 0.119, z + 0.13, 3.0, 0.238, 1.26);
    const wall = floors[i].extent[0];
    if (property.id !== "coastal") {
      box(
        finish,
        (base + wall) / 2,
        y - 0.111,
        z + 0.025,
        wall - base + 0.25,
        0.222,
        2.53,
      );
      for (const offset of [-1, 1])
        box(
          rail,
          (base + wall) / 2,
          y + 0.94,
          z + offset * 1.25,
          wall - base + 0.25,
          0.038,
          0.039,
        );
    }
    if (i === floors.length - 1) break;
    const next = floors[i + 1].y;
    const mid = (y + next) / 2;
    box(finish, base - 0.73, mid - 0.115, z - run - 0.18, 3.01, 0.23, 1.37);
    for (const [lane, startY, endY, startZ, dir] of [
      [base, y, mid, z, -1],
      [base - 1.46, mid, next, z - run, 1],
    ]) {
      const count = Math.ceil((endY - startY) / 0.168);
      const rise = endY - startY;
      const railLength = Math.hypot(run, rise);
      const railGeometry = new THREE.BoxGeometry(
        0.039,
        0.045,
        railLength + 0.04,
      );
      const stringerGeometry = new THREE.BoxGeometry(
        0.1,
        0.2,
        railLength + 0.04,
      );
      for (const sign of [-1, 1]) {
        const handrail = builder.mesh(
          railGeometry,
          rail,
          lane + sign * 0.61,
          (startY + endY) * 0.5 + 0.939,
          startZ + dir * run * 0.5,
        );
        handrail.rotation.x = -dir * Math.atan2(rise, run);
        const stringer = builder.mesh(
          stringerGeometry,
          rail,
          lane + sign * 0.57,
          (startY + endY) * 0.5 - 0.18,
          startZ + dir * run * 0.5,
        );
        stringer.rotation.x = handrail.rotation.x;
      }
      for (let j = 0; j < count; j++) {
        const zz = startZ + (dir * run * (j + 0.5)) / count;
        const yy = startY + ((endY - startY) * (j + 1)) / count;
        box(finish, lane, yy - 0.113, zz, width, 0.226, run / count + 0.012);
        if (j % 3 === 0) {
          for (const sign of [-1, 1])
            box(rail, lane + sign * 0.61, yy + 0.439, zz, 0.036, 0.902, 0.041);
        }
      }
    }
  }
}
