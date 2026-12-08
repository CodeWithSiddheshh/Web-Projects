import * as THREE from "three";

export function randomGenerator(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function texture(kind, anisotropy) {
  const size = kind === "grass" ? 256 : 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rand = randomGenerator(312 + kind.length);
  const image = ctx.createImageData(size, size);
  const colors = {
    concrete: [224, 215, 198],
    stone: [210, 188, 156],
    wood: [176, 134, 91],
    fabric: [232, 224, 207],
    floor: [228, 216, 195],
    gravel: [189, 169, 135],
    grass: [211, 217, 190],
  };
  const [red, green, blue] = colors[kind];
  const { data } = image;
  const columns = new Float64Array(size);
  const texturedStone = kind === "stone" || kind === "floor";
  for (let x = 0; x < size; x++)
    columns[x] = texturedStone ? Math.sin(x * 0.024) * 1.3 : 0;

  for (let y = 0; y < size; y++) {
    const cloudOffset = Math.sin(y * 0.023) * 2;
    const grainOffset = Math.sin(y * 0.012) * 9 + Math.sin(y * 0.033) * 2;
    for (let x = 0; x < size; x++) {
      const fine = (rand() - 0.5) * 11;
      let change;
      if (kind === "wood") {
        const grain = x + grainOffset;
        change =
          fine + Math.sin(grain * 0.18) * 16 + Math.sin(grain * 0.63) * 6;
      } else {
        const cloud =
          Math.sin(x * 0.04 + cloudOffset) * Math.cos(y * 0.021 + x * 0.008);
        change = fine + cloud * 4;
      }
      if (texturedStone) {
        change += Math.sin(y * 0.17 + columns[x]) * 5;
        change -=
          Math.pow(
            Math.max(0, Math.sin(y * 0.081 + Math.sin(x * 0.014) * 1.8)),
            21,
          ) * 19;
      }
      if (kind === "fabric") change += x % 3 === 0 || y % 3 === 0 ? -8 : 3;
      if (kind === "gravel") change += rand() * 28 - 20;
      if (kind === "grass")
        change += Math.sin(x * 0.31 + y * 0.48) * 5 + (rand() - 0.5) * 38;
      const index = (y * size + x) * 4;
      data[index] = red + change;
      data[index + 1] = green + change;
      data[index + 2] = blue + change;
      data[index + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  if (kind === "stone" || kind === "concrete" || kind === "gravel") {
    for (let i = 0; i < (kind === "concrete" ? 820 : 2300); i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle =
        rand() > 0.42 ? "rgba(74,52,32,.13)" : "rgba(255,242,209,.38)";
      ctx.fillRect(
        x,
        y,
        rand() * (kind === "stone" ? 5 : 2) + 0.2,
        rand() * 1.5 + 0.25,
      );
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  if (kind === "grass") map.repeat.set(7, 13);
  map.anisotropy = anisotropy;
  return map;
}

function photovoltaicMap(anisotropy) {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  const rand = randomGenerator(513);
  ctx.fillStyle = "#aab6bc";
  ctx.fillRect(0, 0, 384, 640);
  for (let row = 0; row < 10; row++)
    for (let col = 0; col < 6; col++) {
      const x = col * 64 + 2,
        y = row * 64 + 2;
      const grain = 7 + Math.round(rand() * 7);
      ctx.fillStyle = `rgb(${grain},${grain + 12},${grain + 28})`;
      ctx.fillRect(x, y, 60, 60);
      ctx.strokeStyle = "rgba(185,201,216,.21)";
      for (let i = 4; i < 61; i += 4) {
        ctx.beginPath();
        ctx.moveTo(x, y + i);
        ctx.lineTo(x + 60, y + i);
        ctx.stroke();
      }
      ctx.fillStyle = "#a1adb4";
      for (const offset of [14, 30, 46]) ctx.fillRect(x + offset, y, 1, 60);
    }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  return map;
}

export function createMaterials(
  anisotropy,
  transmission = false,
  surfaceMaps = {},
) {
  const maps = new Map();
  const surface = (color, roughness = 0.85, options = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...options });
  const mapped = (
    name,
    color = 0xffffff,
    roughness = 0.8,
    bumpScale = 0.05,
  ) => {
    if (!maps.has(name)) maps.set(name, texture(name, anisotropy));
    return surface(color, roughness, { map: maps.get(name), bumpScale });
  };
  const scanned = (key, fallback, color, roughness, normalStrength = 0.43) => {
    const maps = surfaceMaps[key];
    const material = maps
      ? surface(color, roughness, { ...maps, bumpScale: 0.035 })
      : mapped(fallback, color, roughness, 0.035);
    material.normalScale.setScalar(normalStrength);
    material.aoMapIntensity = 0.62;
    return material;
  };
  const plaster = (color, strength) => {
    const material = surface(color, 0.82, {
      normalMap: surfaceMaps.lime?.normalMap ?? null,
    });
    material.normalScale.setScalar(strength);
    return material;
  };

  return {
    concrete: scanned("lime", "concrete", 0xc5bcb0, 0.85, 0.28),
    lightConcrete: scanned("lime", "concrete", 0xe7ddd0, 0.82, 0.19),
    paving: scanned("concrete", "concrete", 0xded8cf, 0.86, 0.28),
    facadeStone: scanned("lime", "stone", 0xb5ada4, 0.86, 0.28),
    stone: scanned("stone", "stone", 0xd0ba9e, 0.89, 0.54),
    darkStone: scanned("stone", "stone", 0x9e9182, 0.91, 0.42),
    floor: scanned("marble", "floor", 0xe7dbcb, 0.53, 0.28),
    marble: scanned("marble", "floor", 0xe1ddd1, 0.46, 0.24),
    oak: scanned("oak", "wood", 0xbba689, 0.72, 0.36),
    paleWall: scanned("lime", "concrete", 0xe1dbd0, 0.91, 0.22),
    ivoryPlaster: plaster(0xece0cf, 0.044),
    taupePlaster: plaster(0xc8b6a2, 0.059),
    champagneStone: scanned("marble", "floor", 0xd9c7b1, 0.64, 0.106),
    walnut: scanned("oak", "wood", 0x96735d, 0.62, 0.23),
    upholsteredLinen: mapped("fabric", 0xd5c6b5, 0.93, 0.022),
    zinc: surface(0x555653, 0.56, { metalness: 0.31 }),
    zincSeam: surface(0x474945, 0.49, { metalness: 0.31 }),
    gravel: mapped("gravel", 0xcfc0a2, 0.95, 0.07),
    wood: mapped("wood", 0xc7a789, 0.65, 0.035),
    paleWood: mapped("wood", 0xe9cc9f, 0.64, 0.033),
    darkWood: mapped("wood", 0x79584b, 0.63, 0.027),
    linen: mapped("fabric", 0xfff8e9, 0.97, 0.026),
    tanFabric: mapped("fabric", 0xbc9a71, 0.97, 0.024),
    rustFabric: mapped("fabric", 0x9e6c52, 0.98, 0.018),
    rug: mapped("fabric", 0xc1ad91, 1, 0.03),
    curtain: mapped("fabric", 0xe8d7ba, 0.97, 0.02),
    frame: surface(0x38342f, 0.38, { metalness: 0.49 }),
    bronze: surface(0x92714d, 0.33, { metalness: 0.65 }),
    dark: surface(0x322820),
    ceramic: surface(0xc19973, 0.47),
    creamCeramic: surface(0xcab8a0, 0.58),
    porcelain: surface(0xe6dcc9, 0.38),
    soil: surface(0x776653, 1),
    grass: mapped("grass", 0x78835c, 0.96),
    grasses: [
      surface(0x858761, 0.91, { side: THREE.DoubleSide }),
      surface(0xa3a17d, 0.88, { side: THREE.DoubleSide }),
      surface(0x666f4d, 0.92, { side: THREE.DoubleSide }),
    ],
    leaf: [
      surface(0x53604a),
      surface(0x697057),
      surface(0x3e5440),
      surface(0x7a7e5d),
    ],
    bark: mapped("wood", 0x6c5b4c, 0.93),
    deckLine: surface(0xb3a38c, 0.89),
    white: surface(0xe7dcca, 0.62),
    tile: surface(0x497b78, 0.42, { metalness: 0.13 }),
    cityGlass: surface(0x646d73, 0.48, { metalness: 0.23 }),
    cityStone: surface(0x888681, 0.86),
    citySteel: surface(0x4f5658, 0.51, { metalness: 0.22 }),
    cityBand: surface(0xa2a3a1, 0.74),
    solar: new THREE.MeshPhysicalMaterial({
      map: photovoltaicMap(anisotropy),
      color: 0xd9e2ef,
      metalness: 0.28,
      roughness: 0.21,
      clearcoat: 1,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.22,
    }),
    rainTank: surface(0x47504a, 0.68, { metalness: 0.18 }),
    rock: scanned("stone", "stone", 0x746b5a, 0.94, 0.75),
    mirror: new THREE.MeshPhysicalMaterial({
      color: 0xd3d9d8,
      metalness: 1,
      roughness: 0.086,
      clearcoat: 0.7,
      envMapIntensity: 1.1,
    }),
    projection: surface(0xf1e6d5, 0.87, {
      emissive: 0xaaa196,
      emissiveIntensity: 0.25,
    }),
    carPaint: new THREE.MeshPhysicalMaterial({
      color: 0x25343c,
      metalness: 0.72,
      roughness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.18,
    }),
    carGlass: new THREE.MeshPhysicalMaterial({
      color: 0x4a4b4c,
      metalness: 0.42,
      roughness: 0.2,
      clearcoat: 1,
    }),
    tyre: surface(0x171919, 0.83),
    tailLamp: surface(0x9e2421, 0.38, {
      emissive: 0x941911,
      emissiveIntensity: 0.32,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xf3f7f2,
      roughness: 0.028,
      metalness: 0,
      transparent: true,
      opacity: transmission ? 1 : 0.17,
      transmission: transmission ? 0.96 : 0,
      ior: 1.44,
      thickness: 0.023,
      attenuationColor: 0xe4eee8,
      attenuationDistance: 7.5,
      clearcoat: 0.22,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.58,
      depthWrite: transmission,
    }),
    railGlass: new THREE.MeshPhysicalMaterial({
      color: 0xc5e3dc,
      roughness: 0.19,
      metalness: 0.02,
      transparent: true,
      opacity: 0.3,
      clearcoat: 0.9,
      envMapIntensity: 1.15,
      depthWrite: false,
    }),
    lamp: surface(0xffd9a2, 0.48, {
      emissive: 0xffb363,
      emissiveIntensity: 1.8,
    }),
    opal: surface(0xfff1db, 0.19, {
      emissive: 0xffc88c,
      emissiveIntensity: 0.4,
    }),
    poolLight: surface(0xd0f2d2, 0.44, {
      emissive: 0x82e8d1,
      emissiveIntensity: 1.1,
    }),
  };
}
