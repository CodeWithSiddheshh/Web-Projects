import { balconyOpening, roomList } from "./catalog.js";
import * as THREE from "three";
import { createMaterials, randomGenerator } from "./materials.js";
import { createLighting } from "./lighting.js";
import { createWater } from "./water.js";
import { createAssets } from "./assets.js";
import { updateBreeze } from "./vegetation.js";

function drawing() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1536;
  const ctx = canvas.getContext("2d");
  const mid = 768;
  const step = 32;
  for (let i = 0; i <= 48; i++) {
    const p = i * step;
    ctx.strokeStyle = i % 4 === 0 ? "#8d817043" : "#9e94812d";
    ctx.lineWidth = i % 4 === 0 ? 1.4 : 1;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 1536);
    ctx.moveTo(0, p);
    ctx.lineTo(1536, p);
    ctx.stroke();
  }
  ctx.setLineDash([15, 8, 2, 8]);
  ctx.strokeStyle = "#9d794e8e";
  ctx.strokeRect(mid - 365, mid - 382, 730, 771);
  ctx.setLineDash([]);
  ctx.strokeStyle = "#7467548b";
  ctx.lineWidth = 1.3;
  for (const y of [mid - 421, mid + 425]) {
    ctx.beginPath();
    ctx.moveTo(mid - 365, y);
    ctx.lineTo(mid + 365, y);
    for (const x of [mid - 365, mid, mid + 365]) {
      ctx.moveTo(x, y - 13);
      ctx.lineTo(x, y + 13);
      ctx.moveTo(x - 5, y + 5);
      ctx.lineTo(x + 5, y - 5);
    }
    ctx.stroke();
  }
  ctx.font = "16px monospace";
  ctx.fillStyle = "#796852a2";
  ctx.textAlign = "center";
  ctx.fillText("20 650", mid, mid + 449);
  ctx.fillText("COASTAL RESIDENCE  /  SITE STUDY", mid, mid - 437);
  for (let i = 0; i < 4; i++) {
    const x = mid - 462;
    const y = mid - 326 + i * 214;
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillText(String.fromCharCode(65 + i), x, y + 5);
  }
  ctx.globalCompositeOperation = "destination-in";
  const fade = ctx.createRadialGradient(mid, mid, 475, mid, mid, 755);
  fade.addColorStop(0, "#fff");
  fade.addColorStop(1, "transparent");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 1536, 1536);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function studioGround() {
  const studio = new THREE.Group();
  function layer(geometry, material, y) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    studio.add(mesh);
    return mesh;
  }
  const ground = layer(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshBasicMaterial({
      color: 0xeae5db,
      toneMapped: false,
      transparent: true,
      depthWrite: false,
    }),
    -1.22,
  );
  ground.renderOrder = -1;
  layer(
    new THREE.PlaneGeometry(48, 48),
    new THREE.MeshBasicMaterial({
      map: drawing(),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
    -1.205,
  );
  const shadow = layer(
    new THREE.PlaneGeometry(140, 140),
    new THREE.ShadowMaterial({ opacity: 0.26, depthWrite: false }),
    -1.187,
  );
  shadow.receiveShadow = true;
  shadow.renderOrder = 1;

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const fade = ctx.createRadialGradient(32, 32, 11, 32, 32, 32);
  fade.addColorStop(0, "#4c412e67");
  fade.addColorStop(0.67, "#4c412e24");
  fade.addColorStop(1, "#4c412e00");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  const contact = layer(
    new THREE.PlaneGeometry(34, 37),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
    -1.197,
  );
  contact.position.z = -1.05;
  const pale = new THREE.Color(0xeae5db);
  const slate = new THREE.Color(0x293646);
  return {
    group: studio,
    tint(night) {
      ground.material.color.copy(pale).lerp(slate, night);
    },
    fade(amount) {
      studio.visible = amount > 0.003;
      ground.material.opacity = amount;
      for (const layer of studio.children.slice(1)) {
        layer.material.opacity = layer === shadow ? 0.26 * amount : amount;
      }
    },
  };
}

function coastalGround(m) {
  const coast = new THREE.Group();
  const earth = new THREE.Mesh(
    new THREE.BoxGeometry(48, 2.62, 38),
    m.darkStone,
  );
  earth.position.set(0, -2.6, 6.1);
  earth.receiveShadow = true;
  coast.add(earth);
  const turf = new THREE.Mesh(new THREE.BoxGeometry(45, 0.1, 37.8), m.gravel);
  turf.position.set(0, -1.3, 6.0);
  turf.receiveShadow = true;
  coast.add(turf);
  const rand = randomGenerator(271);
  const rock = new THREE.IcosahedronGeometry(1, 1);
  const rocks = new THREE.InstancedMesh(rock, m.darkStone, 104);
  const rockTransform = new THREE.Object3D();
  for (let i = 0; i < 104; i++) {
    rockTransform.position.set(
      (rand() - 0.5) * 48,
      -2.98 + rand() * 0.76,
      -11.9 - rand() * 3.06,
    );
    rockTransform.scale.set(
      0.72 + rand() * 2.55,
      0.57 + rand() * 1.06,
      0.75 + rand() * 1.5,
    );
    rockTransform.rotation.set(rand(), rand() * 6.2, rand());
    rockTransform.updateMatrix();
    rocks.setMatrixAt(i, rockTransform.matrix);
    rocks.setColorAt(i, new THREE.Color().setScalar(0.69 + rand() * 0.28));
  }
  rocks.receiveShadow = true;
  coast.add(rocks);

  const hills = new THREE.Group();
  for (const [start, end, z, height, seed, color] of [
    [-310, 25, -219, 34, 316, 0x607477],
    [-235, -6, -166, 25, 155, 0x5d6660],
    [-154, -54, -118, 17, 662, 0x545b51],
  ]) {
    const points = [start, -4, z];
    const random = randomGenerator(seed);
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const crest =
        Math.pow(Math.sin(Math.PI * t), 0.85) *
        (0.62 + 0.19 * Math.sin(t * 29) + 0.14 * random());
      points.push(
        start + (end - start) * t,
        -3.8 + height * crest,
        z + Math.sin(t * 5) * 17,
      );
    }
    points.push(end, -4, z);
    const positions = [];
    for (let i = 3; i < points.length - 3; i += 3) {
      positions.push(
        points[i],
        -4,
        points[i + 2],
        points[i],
        points[i + 1],
        points[i + 2],
        points[i + 3],
        points[i + 4],
        points[i + 5],
      );
      positions.push(
        points[i],
        -4,
        points[i + 2],
        points[i + 3],
        points[i + 4],
        points[i + 5],
        points[i + 3],
        -4,
        points[i + 5],
      );
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    const material = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    hills.add(new THREE.Mesh(geometry, material));
  }
  coast.add(hills);
  return {
    group: coast,
    fade(amount) {
      coast.visible = amount > 0.003;
      for (const hill of hills.children) hill.material.opacity = amount;
    },
  };
}

export function createScene(canvas, reduced, context) {
  const nextPaint = () =>
    new Promise((resolve) => {
      if (document.hidden) setTimeout(resolve, 0);
      else requestAnimationFrame(() => setTimeout(resolve, 0));
    });
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    antialias: true,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.transmissionResolutionScale = 0.72;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  scene.matrixAutoUpdate = false;
  scene.background = new THREE.Color(0xeae5db);
  const studioDay = new THREE.Color(0xeae5db);
  const studioNight = new THREE.Color(0x293646);
  const camera = new THREE.PerspectiveCamera(39, 1, 0.06, 2700);
  const target = new THREE.Vector3();
  const orbit = new THREE.Spherical();
  const offset = new THREE.Vector3();
  const bounds = new THREE.Box3();
  const piece = new THREE.Box3();
  const center = new THREE.Vector3();
  const corner = new THREE.Vector3();
  const viewCorner = new THREE.Vector3();
  const back = new THREE.Vector3();
  const fitPosition = new THREE.Vector3();
  const fitView = new THREE.Matrix4();
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const assets = createAssets(anisotropy);
  const environments = new Map();
  const reflections = new Map();
  const lights = createLighting(scene, renderer, 1536);
  const water = createWater();
  const studio = studioGround();
  scene.add(studio.group, water.sky, water.ocean);
  const shared = new Set([water.pool.geometry, water.pool.material]);
  let width = 1,
    height = 1;
  let current;
  let selected;
  let architecture;
  let previousShadows;
  let previousCoast = -1;
  let orbitX = 0,
    orbitY = 0,
    zoomScale = 1;
  let viewX = 0,
    viewY = 0,
    viewZoom = 1,
    viewTime = 0;
  let frameId = 0;
  let dirty = true;
  let disposed = false;
  let ready = false;
  let lastWater = 0;
  let lastTourMove = -Infinity;
  let shadowPending = false;
  let coast;
  let materials;
  const placeEnvironments = [null, null];
  const placeReflections = [null, null];
  let moment = 0;
  let requestedMoment = 0;
  let lightTransition;
  let frames;
  const frame = [0, 0, 0, 0];
  let movingFrame = false;

  function updateBounds() {
    bounds.makeEmpty();
    architecture.villa.updateMatrixWorld(true);
    architecture.villa.traverseVisible((node) => {
      if (!node.isMesh) return;
      const visual = node.isInstancedMesh ? node : node.geometry;
      if (!visual.boundingBox) visual.computeBoundingBox();
      if (!visual.boundingBox.isEmpty())
        bounds.union(
          piece.copy(visual.boundingBox).applyMatrix4(node.matrixWorld),
        );
    });
  }

  function fitModel(state, examining, dt, shiftX, shiftY) {
    const blend = state.framing;
    const layout = examining
      ? frames?.overview
      : state.inspection > 0
        ? frames?.property
        : frames?.home;
    if (!blend || !layout || bounds.isEmpty()) {
      movingFrame = false;
      return [shiftX, shiftY];
    }
    let difference = 0;
    const ready = frame[2] > 0;
    for (let i = 0; i < frame.length; i++) {
      const next = layout[i];
      frame[i] =
        reduced.matches || !ready
          ? next
          : THREE.MathUtils.damp(frame[i], next, 14, dt);
      difference += Math.abs(frame[i] - next);
    }
    movingFrame = difference > 0.5;
    const [left, top, right, bottom] = frame;
    if (right - left < 32 || bottom - top < 32) return [shiftX, shiftY];
    if (examining && state.floorView) center.fromArray(state.target);
    else bounds.getCenter(center);
    fitView.lookAt(camera.position, target, camera.up).transpose();
    back.copy(camera.position).sub(target).normalize();
    const fov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const tanX = (fov * (right - left)) / height;
    const tanY = (fov * (bottom - top)) / height;
    let distance = 0;
    const floor =
      examining &&
      state.floorView &&
      selected.floors.find((item) => item.id === state.floorView);
    for (let i = 0; i < 8; i++) {
      const extent = i & 1 ? bounds.max : bounds.min;
      let y = (i & 2 ? bounds.max : bounds.min).y;
      if (floor) y = i & 2 ? floor.y + floor.height : floor.y - 0.25;
      corner.set(extent.x, y, (i & 4 ? bounds.max : bounds.min).z);
      if (state.cutaway) corner.y += i & 2 ? 3.35 * state.cutaway : 0;
      viewCorner.copy(corner).sub(center).applyMatrix4(fitView);
      distance = Math.max(
        distance,
        viewCorner.z + Math.abs(viewCorner.x) / tanX,
        viewCorner.z + Math.abs(viewCorner.y) / tanY,
      );
    }
    fitPosition
      .copy(center)
      .addScaledVector(back, distance * 1.05 * (examining ? viewZoom : 1));
    camera.position.lerp(fitPosition, blend);
    target.lerp(center, blend);
    return [
      THREE.MathUtils.lerp(shiftX, (left + right - width) / (2 * width), blend),
      THREE.MathUtils.lerp(
        shiftY,
        (top + bottom - height) / (2 * height),
        blend,
      ),
    ];
  }

  function tourMoving(time) {
    return time - lastTourMove < 115;
  }

  function applyEnvironment(state) {
    const next = Number(state.environment === "night");
    if (next === requestedMoment) return;
    requestedMoment = next;
    if (reduced.matches) {
      moment = next;
      lightTransition = undefined;
    } else {
      lightTransition = { start: performance.now(), from: moment, to: next };
    }
  }

  function registerMaterials() {
    for (const material of Object.values(materials).flat()) {
      shared.add(material);
      for (const value of Object.values(material))
        if (value?.isTexture) shared.add(value);
    }
  }
  function releaseGroup(group) {
    const resources = new Set();
    group.traverse((node) => {
      if (node.geometry) resources.add(node.geometry);
      if (node.isInstancedMesh) node.dispose();
      if (!node.material) return;
      for (const material of [node.material].flat()) {
        resources.add(material);
        for (const value of Object.values(material))
          if (value?.isTexture) resources.add(value);
      }
    });
    for (const resource of resources) {
      if (!assets.resident.has(resource) && !shared.has(resource))
        resource.dispose();
    }
  }

  async function syncGPU() {
    if (disposed || context.isContextLost())
      throw new Error("The WebGL context was interrupted.");
    const fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) throw new Error("Could not synchronize the WebGL renderer.");
    context.flush();
    try {
      for (;;) {
        const status = context.clientWaitSync(fence, 0, 0);
        if (
          disposed ||
          status === context.WAIT_FAILED ||
          context.isContextLost()
        ) {
          throw new Error("The WebGL renderer was interrupted.");
        }
        if (status !== context.TIMEOUT_EXPIRED) return;
        await new Promise((resolve) => setTimeout(resolve, 8));
      }
    } finally {
      context.deleteSync(fence);
    }
  }

  function prepareReflections() {
    // Use the same reflection-map resolution as the original Coastal view.
    const width = 1024;
    const target = new THREE.WebGLRenderTarget(width, width / 2, {
      type: THREE.HalfFloatType,
      depthBuffer: false,
    });
    target.texture.mapping = THREE.EquirectangularReflectionMapping;
    const material = new THREE.MeshBasicMaterial({
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    const screen = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
    screen.position.z = 1;
    const generator = new THREE.PMREMGenerator(renderer);
    return {
      from(texture) {
        // Keep one shader layout for Day and Night by upsampling only the
        // smaller reflection inputs to the largest supplied HDR dimensions.
        if (texture.image.width === width)
          return generator.fromEquirectangular(texture);
        material.map = texture;
        renderer.setRenderTarget(target);
        renderer.render(quad, screen);
        renderer.setRenderTarget(null);
        return generator.fromEquirectangular(target.texture);
      },
      dispose() {
        target.dispose();
        material.dispose();
        quad.geometry.dispose();
        generator.dispose();
      },
    };
  }

  function queueResidencePrograms() {
    const transmissionTarget = new THREE.WebGLRenderTarget(1, 1);
    const excluded = [];
    scene.traverse((node) => {
      const material = node.material;
      if (
        material &&
        !Array.isArray(material) &&
        (material.transparent || material.transmission > 0)
      ) {
        excluded.push([node, material]);
      }
    });
    try {
      lights.update(
        { position: [38, 26, 39], viewerLight: 1 },
        0,
        placeReflections,
      );
      renderer.compile(scene, camera);
      // Three's glass prepass draws opaque geometry into a linear target.
      for (const [node] of excluded) node.material = null;
      renderer.setRenderTarget(transmissionTarget);
      renderer.compile(scene, camera);
    } finally {
      renderer.setRenderTarget(null);
      for (const [node, material] of excluded) node.material = material;
      transmissionTarget.dispose();
    }
  }

  function warmResidence() {
    // Visit all draw paths at a small viewport to prime GPU buffers and shaders
    // without rasterizing invisible rooms at display resolution.
    const restore = [];
    scene.traverse((node) => {
      restore.push([node, node.visible, node.frustumCulled]);
      node.visible = true;
      node.frustumCulled = false;
    });
    const state = { position: [38, 26, 39], viewerLight: 1 };
    camera.clearViewOffset();
    camera.position.fromArray(state.position);
    camera.lookAt(0, 1, 0);
    renderer.setViewport(0, 0, 24, 24);
    try {
      lights.update(state, 0, placeReflections);
      water.update(0, 0, 1, true);
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
    } finally {
      renderer.setViewport(0, 0, width, height);
      for (const [node, visible, cull] of restore) {
        node.visible = visible;
        node.frustumCulled = cull;
      }
    }
  }

  async function prepare(property, onProgress) {
    let downloaded = 0;
    const kinds = ["daylight", "night"];
    const environmentAssets = Promise.all(
      kinds.map(async (kind) => {
        environments.set(kind, await assets.environment(kind));
        onProgress("environments", ++downloaded, kinds.length * 2);
      }),
    );
    const textureAssets = assets.textures((done, total) =>
      onProgress("materials", done, total),
    );
    const roomTypes = [
      "landscape",
      "dining",
      "outdoor",
      ...property.floors.flatMap((floor) =>
        roomList(floor).map((room) => room.type),
      ),
    ];
    const modelAssets = assets.prepareModels(roomTypes, (done, total) =>
      onProgress("models", done, total),
    );
    const factory = import("./architecture.js");
    const [surfaceMaps, { createArchitecture }] = await Promise.all([
      textureAssets,
      factory,
      modelAssets,
      environmentAssets,
    ]);
    if (disposed) throw new Error("The scene was closed during preparation.");
    materials = createMaterials(anisotropy, true, surfaceMaps);
    registerMaterials();

    selected = property;
    architecture = createArchitecture(materials, water.pool, property);
    coast = coastalGround(materials);
    scene.add(architecture.villa, coast.group);
    for (const [id, detail] of architecture.details) {
      detail.stage(await assets.forRoom(detail.types));
      performance.mark("auren:staged:" + property.id + ":" + id);
    }
    architecture.villa.traverse((node) => {
      node.updateMatrix();
      node.matrixAutoUpdate = false;
    });
    onProgress("architecture", 1, 1);
    await nextPaint();
    const maps = prepareReflections();
    try {
      for (const [i, kind] of kinds.entries()) {
        const texture = environments.get(kind);
        reflections.set(kind, maps.from(texture));
        await syncGPU();
        onProgress("environments", kinds.length + i + 1, kinds.length * 2);
        await nextPaint();
      }
    } finally {
      maps.dispose();
    }

    if (disposed) throw new Error("The scene was closed during preparation.");
    for (const [i, kind] of kinds.entries()) {
      placeEnvironments[i] = environments.get(kind);
      placeReflections[i] = reflections.get(kind).texture;
    }
    lights.property(property, placeReflections[0]);
    water.environment(placeEnvironments, property.id);

    // Submit the shader variants before the first draw waits on a program.
    queueResidencePrograms();
    const parallel = context.getExtension("KHR_parallel_shader_compile");
    if (parallel) {
      const programs = renderer.info.programs;
      for (;;) {
        if (disposed || context.isContextLost())
          throw new Error("The WebGL context was interrupted.");
        const finished = programs.filter((program) => program.isReady()).length;
        onProgress("shaders", finished, programs.length);
        if (finished === programs.length) break;
        await new Promise((resolve) => setTimeout(resolve, 16));
      }
    }
    performance.mark("auren:shaders-prepared");

    updateBounds();
    warmResidence();
    await syncGPU();
    performance.mark("auren:gpu-ready:" + property.id);
    if (!parallel) onProgress("shaders", 1, 1);
    onProgress("gpu", 1, 1);
    previousShadows = {};
    renderer.shadowMap.needsUpdate = true;
    await nextPaint();
    size();
    ready = true;
    resize.observe(canvas);
    window.addEventListener("resize", size, { passive: true });
    document.addEventListener("visibilitychange", visibility);
  }

  function resetOrbit() {
    orbitX = orbitY = viewX = viewY = 0;
    zoomScale = viewZoom = 1;
    requestDraw();
  }

  function requestDraw() {
    dirty = true;
    if (ready && !frameId && !disposed) frameId = requestAnimationFrame(loop);
  }
  function size() {
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    const ratio = devicePixelRatio || 1;
    if (
      canvas.width !== Math.floor(width * ratio) ||
      canvas.height !== Math.floor(height * ratio) ||
      renderer.getPixelRatio() !== ratio
    ) {
      renderer.setDrawingBufferSize(width, height, ratio);
    }
    requestDraw();
  }
  const resize = new ResizeObserver(size);

  function draw(time) {
    if (!current || disposed || !architecture) return;
    const examining = current.mode === "overview";
    const state = {
      ...current,
      cutaway: examining ? current.cutaway : 0,
      floorView: examining ? current.floorView : null,
    };
    const dt = Math.min(0.1, Math.max(0, (time - viewTime) * 0.001));
    viewTime = time;
    const factor = reduced.matches ? 1 : 1 - Math.exp(-dt * 17);
    viewX = THREE.MathUtils.lerp(viewX, orbitX, factor);
    viewY = THREE.MathUtils.lerp(viewY, orbitY, factor);
    viewZoom = THREE.MathUtils.lerp(viewZoom, zoomScale, factor);
    if (lightTransition) {
      const t = Math.min(1, Math.max(0, (time - lightTransition.start) / 1050));
      moment = THREE.MathUtils.lerp(
        lightTransition.from,
        lightTransition.to,
        t * t * (3 - 2 * t),
      );
      if (t === 1) lightTransition = undefined;
    }
    const night = moment;
    studio.tint(night);
    scene.background.copy(studioDay).lerp(studioNight, night);
    materials.lamp.emissiveIntensity = 0.37 + night * 3.45;
    materials.opal.emissiveIntensity = 0.31 + night * 2.45;
    materials.poolLight.emissiveIntensity = 0.13 + night * 3.24;
    const aspect = width / height;
    const portrait = aspect < 1;
    camera.position.fromArray(state.position);
    target.fromArray(state.target);
    if (state.inspection > 0 && Math.abs(viewX) + Math.abs(viewY) > 0.0001) {
      offset.copy(camera.position).sub(target);
      orbit.setFromVector3(offset);
      orbit.theta += viewX * state.inspection;
      orbit.phi = THREE.MathUtils.clamp(
        orbit.phi + viewY * state.inspection,
        0.19,
        1.28,
      );
      camera.position.copy(offset.setFromSpherical(orbit)).add(target);
    }
    // Convert a wider horizontal composition to Three.js's vertical FOV.
    const horizontal = THREE.MathUtils.degToRad(
      Math.max(59, state.fov * 0.8 + state.portraitFov),
    );
    const wideVertical = THREE.MathUtils.radToDeg(
      2 * Math.atan(Math.tan(horizontal / 2) / aspect),
    );
    const fov = portrait
      ? THREE.MathUtils.lerp(
          state.fov,
          Math.min(118, wideVertical),
          THREE.MathUtils.smoothstep(1 - aspect, 0, 0.28),
        )
      : state.fov;
    camera.fov = fov;
    const [shiftX, shiftY] = fitModel(
      state,
      examining,
      dt,
      portrait ? state.mobileX : state.shiftX,
      portrait ? state.mobileY : state.shiftY,
    );
    if (state.orientation && !state.inspection && !state.framing)
      camera.quaternion.fromArray(state.orientation);
    else camera.lookAt(target);
    camera.setViewOffset(
      width,
      height,
      -width * shiftX,
      -height * shiftY,
      width,
      height,
    );

    const coastEndpoint =
      (state.coast === 0 || state.coast === 1) && state.coast !== previousCoast;
    if (coastEndpoint || Math.abs(state.coast - previousCoast) > 0.012) {
      studio.fade(1 - state.coast);
      coast?.fade(state.coast);
      previousCoast = state.coast;
    }
    const { x, y, z } = camera.position;
    const balconyDoor = balconyOpening(selected, x, y, z);
    let rebuild = false;
    for (const key of [
      "door",
      "bathDoor",
      "balconyDoor",
      "cutaway",
      "floorView",
    ]) {
      const value = key === "balconyDoor" ? balconyDoor : state[key];
      const previous = previousShadows[key];
      if (value !== previous) {
        shadowPending = true;
        rebuild = true;
        previousShadows[key] = value;
      }
    }
    if (rebuild) architecture.update({ ...state, balconyDoor });
    updateBreeze(reduced.matches ? 0 : time * 0.001);
    lights.update(state, moment, placeReflections);
    shadowPending ||= renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = shadowPending && !tourMoving(time);
    if (renderer.shadowMap.needsUpdate) shadowPending = false;
    water.update(time * 0.001, moment, state.coast, reduced.matches);
    renderer.render(scene, camera);
    dirty = false;
  }

  function loop(time) {
    frameId = 0;
    if (document.hidden || disposed || !current) return;
    const waterInView =
      !reduced.matches &&
      current.coast > 0.52 &&
      ((current.showWater ?? true) ||
        ["roof", "systems"].includes(current.roomKind));
    const due = waterInView && time - lastWater >= 28;
    const settling =
      current.inspection > 0.02 &&
      Math.abs(viewX - orbitX) +
        Math.abs(viewY - orbitY) +
        Math.abs(viewZoom - zoomScale) >
        0.002;
    const moving = tourMoving(time);
    if (
      dirty ||
      due ||
      lightTransition ||
      settling ||
      movingFrame ||
      (shadowPending && !moving)
    ) {
      if (due) lastWater = time;
      draw(time);
    }
    if (
      (waterInView ||
        lightTransition ||
        settling ||
        shadowPending ||
        movingFrame) &&
      !frameId
    )
      frameId = requestAnimationFrame(loop);
  }

  function visibility() {
    if (!document.hidden) requestDraw();
  }

  function leave(event) {
    if (event.persisted) return;
    renderer.forceContextLoss();
    release();
  }

  function release() {
    if (disposed) return;
    disposed = true;
    if (frameId) cancelAnimationFrame(frameId);
    document.removeEventListener("visibilitychange", visibility);
    window.removeEventListener("resize", size);
    window.removeEventListener("pagehide", leave);
    resize.disconnect();
    releaseGroup(scene);
    for (const reflection of reflections.values()) reflection.dispose();
    for (const resource of shared) resource.dispose();
    assets.dispose();
    lights.dispose();
    renderer.dispose();
  }

  window.addEventListener("pagehide", leave);

  return {
    prepare,
    syncGPU,
    setLayout(layout) {
      frames = layout;
      requestDraw();
    },
    apply(state) {
      if (
        !reduced.matches &&
        current?.mode === "tour" &&
        state.mode === "tour" &&
        current.position !== state.position
      ) {
        lastTourMove = performance.now();
      } else if (state.mode !== "tour") lastTourMove = -Infinity;
      current = state;
      applyEnvironment(state);
      requestDraw();
    },
    renderNow() {
      draw(performance.now());
    },
    orbit(horizontal, vertical) {
      orbitX += horizontal;
      orbitY = THREE.MathUtils.clamp(orbitY + vertical, -0.68, 0.68);
      requestDraw();
    },
    zoom(factor) {
      if (current?.mode === "overview") {
        zoomScale = THREE.MathUtils.clamp(zoomScale * factor, 0.66, 1.85);
        requestDraw();
      }
    },
    resetOrbit,
    dispose: release,
  };
}
