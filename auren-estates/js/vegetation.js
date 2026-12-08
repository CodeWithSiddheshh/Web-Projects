import * as THREE from "three";
import { randomGenerator } from "./materials.js";

const geometry = new THREE.PlaneGeometry(1, 1, 4, 2);
geometry.rotateX(-Math.PI / 2);
geometry.translate(0.5, 0, 0);
for (let i = 0; i < geometry.attributes.position.count; i++) {
  const x = geometry.attributes.position.getX(i);
  geometry.attributes.position.setY(i, 0.14 * x * x);
}
geometry.computeVertexNormals();
const trunk = new THREE.CylinderGeometry(0.55, 1, 1, 9);

function foliageTexture(conifer) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");
  const random = randomGenerator(conifer ? 9173 : 8205);
  const colors = conifer
    ? ["#334a33", "#566446", "#697451", "#415538", "#879066"]
    : ["#374c3a", "#52664b", "#647553", "#70805b", "#526148", "#909878"];
  ctx.lineCap = "round";
  const shape = (x) =>
    Math.sin(Math.PI * Math.pow(x, 0.69)) * (0.96 - 0.47 * x);
  for (let j = 0; j < 45; j++) {
    const progress = 0.08 + j / 50;
    const rootX = 26 + 457 * progress;
    const rootY = 192 + (random() - 0.5) * 13;
    const side = j % 2 === 0 ? 1 : -1;
    const tipX = rootX + 39 + random() * 88 * shape(progress);
    const tipY =
      rootY + side * (31 + 143 * shape(progress)) * (0.53 + random() * 0.46);
    ctx.beginPath();
    ctx.moveTo(rootX, rootY);
    ctx.quadraticCurveTo(
      (rootX + tipX) * 0.48,
      rootY * 0.42 + tipY * 0.58,
      tipX,
      tipY,
    );
    ctx.lineWidth = 1.0 + (1 - progress) * 2.7;
    ctx.strokeStyle = "#5c5338";
    ctx.stroke();
    for (let i = 0; i < (conifer ? 48 : 25); i++) {
      const t = i / (conifer ? 48 : 25);
      const x = rootX + (tipX - rootX) * t;
      const y = rootY + (tipY - rootY) * t + (random() - 0.5) * 7;
      const spread = (1 - t) * (0.5 + random() * 0.64);
      const angle = side * 1.1 + (random() - 0.5) * 2.8;
      ctx.fillStyle = ctx.strokeStyle =
        colors[Math.floor(random() * colors.length)];
      if (conifer) {
        ctx.lineWidth = 0.8 + random() * 0.8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(
          x + 15 * spread,
          y + Math.sin(angle) * 11 * spread,
          x + 19 * spread + Math.cos(angle) * 13,
          y + Math.sin(angle) * 18 * spread + random() * 4,
        );
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.ellipse(
          x + Math.cos(angle) * 9,
          y + Math.sin(angle) * 11,
          (3.2 + random() * 7.3) * (0.6 + spread),
          (2.2 + random() * 3.7) * (0.6 + spread),
          angle,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
  }
  ctx.beginPath();
  ctx.moveTo(12, 191);
  ctx.quadraticCurveTo(241, 198, 489, 179);
  ctx.lineWidth = 3.3;
  ctx.strokeStyle = "#615740";
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const breeze = { value: 0 };

export function updateBreeze(time) {
  breeze.value = time;
}

export function createFoliage() {
  const leafMaterial = (conifer) => {
    const material = new THREE.MeshStandardMaterial({
      map: foliageTexture(conifer),
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      roughness: 0.9,
    });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.aurenBreeze = breeze;
      shader.vertexShader =
        "uniform float aurenBreeze;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ntransformed.y += sin(aurenBreeze * .86 + position.x * 4.3) * position.x * .014;",
        );
    };
    return material;
  };
  return { conifer: leafMaterial(true), broadleaf: leafMaterial(false) };
}

export function placeTrees(group, m, foliage, sites, seed, conifer) {
  const transform = new THREE.Object3D();
  const rand = randomGenerator(seed);
  const branches = [];
  const trunks = new THREE.InstancedMesh(trunk, m.bark, sites.length);
  sites.forEach(([x, y, z, height], index) => {
    const r = 0.067 + height * 0.025;
    transform.position.set(x, y + height * 0.46, z);
    transform.scale.set(r, height * 0.91, r * 0.91);
    transform.rotation.set(
      (rand() - 0.5) * 0.075,
      rand() * 6.2,
      (rand() - 0.5) * 0.095,
    );
    transform.updateMatrix();
    trunks.setMatrixAt(index, transform.matrix);
    const tiers = conifer ? (height > 7 ? 17 : 14) : 9;
    for (let i = 0; i < tiers; i++) {
      const ratio = i / (tiers - 1);
      const stemY = conifer ? 0.23 + ratio * 0.76 : 0.48 + ratio * 0.48;
      const span = conifer
        ? Math.pow(1 - ratio, 0.71) + 0.045
        : Math.sin(Math.PI * (0.14 + ratio * 0.84)) * 0.85 + 0.07;
      const baseYaw = rand() * 6.28;
      for (let branch = 0; branch < (conifer ? 7 : 8); branch++) {
        const theta = baseYaw + branch * 2.3998;
        const length =
          height * (conifer ? 0.27 : 0.35) * span * (0.7 + rand() * 0.45);
        branches.push([
          x + (rand() - 0.5) * height * 0.047,
          y + height * stemY + (rand() - 0.5) * height * 0.04,
          z + (rand() - 0.5) * height * 0.045,
          length,
          theta,
          (rand() - 0.5) * 0.41,
          conifer ? -0.12 + rand() * 0.33 : (rand() - 0.5) * 0.83,
        ]);
      }
    }
  });
  trunks.castShadow = sites.length < 25;
  trunks.receiveShadow = true;
  group.add(trunks);

  const crown = new THREE.InstancedMesh(
    geometry,
    conifer ? foliage.conifer : foliage.broadleaf,
    branches.length,
  );
  branches.forEach(([x, y, z, length, theta, pitch, roll], index) => {
    transform.position.set(x, y, z);
    transform.scale.set(
      length,
      length * (conifer ? 0.72 : 0.91),
      length * (conifer ? 0.77 : 1.02),
    );
    transform.rotation.set(pitch, theta, roll, "YXZ");
    transform.updateMatrix();
    crown.setMatrixAt(index, transform.matrix);
  });
  crown.castShadow = sites.length < 25;
  crown.receiveShadow = true;
  group.add(crown);
}

export function facadeTexture(seed, shade) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const random = randomGenerator(seed);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 256, 512);
  for (let floor = 0; floor < 31; floor++)
    for (let bay = 0; bay < 10; bay++) {
      const x = 3 + bay * 25.4;
      const y = 4 + floor * 16.4;
      const brightness = random();
      ctx.fillStyle =
        brightness > 0.89
          ? "#a29277"
          : brightness > 0.5
            ? "#586671"
            : "#3d505b";
      ctx.fillRect(x, y, 20.9, 11.3);
      ctx.fillStyle = brightness > 0.89 ? "#d2ba94" : "#82909a";
      ctx.globalAlpha = 0.32;
      ctx.fillRect(x + 0.54, y + 0.54, 19.9, 2.3);
      ctx.globalAlpha = 1;
    }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
