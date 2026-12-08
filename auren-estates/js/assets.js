import * as THREE from "three";

const url = (path) => new URL("../assets/" + path, import.meta.url).href;
const surfaces = { lime: "lime", oak: "oak", marble: "marble", stone: "stone" };
const collection = (name) => `collection/${name}.glb`;
const modelPaths = {
  chair: collection("mid_century_lounge_chair"),
  fern: collection("fern_02"),
  planter: collection("potted_plant_04"),
  bed: collection("double-bed-with-headboard"),
  wardrobe: collection("bedroom-wardrobe"),
  diningTable: collection("oak-dining-table"),
  diningChair: collection("oak-dining-chair"),
  vanity: collection("wooden-bathroom-vanity"),
  tub: collection("modern-freestanding-bathtub"),
  toilet: collection("white-porcelain-toilet"),
  shower: collection("rain-shower-head"),
  modernSofa: collection("modern-gray-sofa"),
  toaster: collection("electric-toaster"),
  nightstand: collection("wooden-nightstand"),
  stool: collection("bar_chair_round_01"),
};
const seating = ["chair", "modernSofa", "planter"];
const bedroom = ["bed", "nightstand", "wardrobe", "chair", "planter"];
const dining = ["diningTable", "diningChair", "planter"];
const roomModels = {
  living: seating,
  kitchen: ["toaster", "stool"],
  dining,
  outdoor: dining,
  master: bedroom,
  bath: ["vanity", "tub", "toilet", "shower"],
  balcony: ["planter"],
  landscape: ["fern"],
};

export function createAssets(anisotropy) {
  const textureLoader = new THREE.TextureLoader();
  const modelCache = new Map();
  const resident = new Set();
  const queue = [];
  let available = 4;
  let loader;
  let closed = false;

  function drain() {
    while (available > 0 && queue.length) {
      const { load, resolve, reject } = queue.shift();
      if (closed) {
        resolve(null);
        continue;
      }
      available--;
      load()
        .then(resolve, reject)
        .finally(() => {
          available++;
          drain();
        });
    }
  }

  async function textures(onTexture) {
    const channelCount = Object.keys(surfaces).length * 3 + 1;
    let decoded = 0;
    const maps = await Promise.all(
      Object.entries(surfaces).map(async ([name, file]) => {
        const channels = [
          "color",
          "normal",
          "roughness",
          ...(name === "lime" ? ["ao"] : []),
        ];
        const [map, normalMap, roughnessMap, aoMap = null] = await Promise.all(
          channels.map(async (kind) => {
            const texture = await textureLoader.loadAsync(
              url(`textures/${file}-${kind}.webp`),
            );
            if (closed) {
              texture.dispose();
              return null;
            }
            texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
            texture.anisotropy = anisotropy;
            if (kind === "color") texture.colorSpace = THREE.SRGBColorSpace;
            resident.add(texture);
            onTexture(++decoded, channelCount);
            return texture;
          }),
        );
        return [name, { map, normalMap, roughnessMap, aoMap }];
      }),
    );
    return Object.fromEntries(maps);
  }

  async function environment(kind) {
    const { RGBELoader } = await import("./vendor/loaders/RGBELoader.js");
    const texture = await new RGBELoader().loadAsync(
      url(`textures/${kind}.hdr`),
    );
    if (closed) {
      texture.dispose();
      return null;
    }
    texture.mapping = THREE.EquirectangularReflectionMapping;
    resident.add(texture);
    return texture;
  }

  async function prepareLoader() {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import("./vendor/loaders/GLTFLoader.js"),
      import("./vendor/meshopt_decoder.module.js"),
    ]);
    await MeshoptDecoder.ready;
    return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  }

  function model(key) {
    if (modelCache.has(key)) return modelCache.get(key);
    async function load() {
      const modelLoader = await (loader ??= prepareLoader());
      if (closed) return null;
      const source = (
        await modelLoader.loadAsync(url("models/" + modelPaths[key]))
      ).scene;
      const bounds = new THREE.Box3().setFromObject(source);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      source.traverse((node) => {
        if (!node.isMesh) return;
        resident.add(node.geometry);
        for (const material of [node.material].flat()) {
          resident.add(material);
          for (const value of Object.values(material))
            if (value?.isTexture) resident.add(value);
        }
        node.castShadow = true;
        node.receiveShadow = true;
      });
      if (closed) {
        releaseResident();
        return null;
      }
      return { source, size, center, minY: bounds.min.y };
    }
    const request = new Promise((resolve, reject) =>
      queue.push({ load, resolve, reject }),
    );
    modelCache.set(key, request);
    drain();
    return request;
  }

  async function models(keys, onModel = () => {}) {
    let decoded = 0;
    const entries = await Promise.all(
      keys.map(async (key) => {
        const record = await model(key);
        if (record) onModel(++decoded, keys.length);
        return [key, record];
      }),
    );
    return Object.fromEntries(entries);
  }
  function keysForRooms(types) {
    const keys = types.flatMap((type) => roomModels[type] || []);
    return [...new Set(keys)];
  }
  function prepareModels(types, onModel) {
    return models(keysForRooms(types), onModel);
  }
  function forRoom(types) {
    return models(keysForRooms(types));
  }

  function releaseResident() {
    const images = new Set();
    for (const resource of resident) {
      if (resource.isTexture && typeof resource.image?.close === "function")
        images.add(resource.image);
      resource.dispose();
    }
    for (const image of images) image.close();
    resident.clear();
  }

  function dispose() {
    closed = true;
    for (const { resolve } of queue.splice(0)) resolve(null);
    releaseResident();
    modelCache.clear();
  }
  return { textures, environment, prepareModels, forRoom, resident, dispose };
}

export function placeModel(
  record,
  group,
  x,
  y,
  z,
  width,
  yaw = 0,
  limits = {},
) {
  if (!record) return null;
  const root = new THREE.Group();
  const model = record.source.clone(true);
  const scale = Math.min(
    width / record.size.x,
    (limits.height ?? Infinity) / record.size.y,
    (limits.depth ?? Infinity) / record.size.z,
  );
  model.scale.setScalar(scale);
  model.position.set(
    -record.center.x * scale,
    -record.minY * scale,
    -record.center.z * scale,
  );
  root.position.set(x, y, z);
  root.rotation.y = yaw;
  root.add(model);
  root.traverse((node) => {
    node.updateMatrix();
    node.matrixAutoUpdate = false;
  });
  group.add(root);
  return root;
}

export function stageVehicle(record, group, x, y, z, length) {
  if (!record) return null;
  const longAxis = Math.max(record.size.x, record.size.z);
  const alongX = record.size.x > record.size.z;
  return placeModel(
    record,
    group,
    x,
    y,
    z,
    (record.size.x * length) / longAxis,
    alongX ? Math.PI / 2 : 0,
    { height: 1.55 },
  );
}
