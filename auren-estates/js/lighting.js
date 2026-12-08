import * as THREE from "three";

const daylight = new THREE.Color(0xfff4e5);
const moonlight = new THREE.Color(0x93b9ff);
const daySky = new THREE.Color(0xdde9f6);
const nightSky = new THREE.Color(0x728bb9);

export function createLighting(
  scene,
  renderer,
  shadowSize,
  reflections = true,
) {
  let environment;
  function setEnvironment(texture) {
    const next = reflections ? (texture ?? null) : null;
    if (scene.environment !== next) scene.environment = next;
  }
  const sky = new THREE.HemisphereLight(0xe0e7eb, 0xa68e7f, 0.78);
  const ambient = new THREE.AmbientLight(0xe0d7c6, 0.12);
  const sun = new THREE.DirectionalLight(0xffedcf, 2.37);
  sun.castShadow = true;
  sun.target.position.set(0, 0, -2);
  sun.shadow.mapSize.setScalar(shadowSize);
  sun.shadow.bias = -0.00014;
  sun.shadow.normalBias = 0.042;
  sun.shadow.radius = 3;
  scene.add(sky, ambient, sun, sun.target);

  const practical = [
    new THREE.PointLight(0xffca91, 0, 14, 2),
    new THREE.PointLight(0xffcca3, 0, 13, 2),
    new THREE.PointLight(0xffe3bb, 0, 13, 2),
    new THREE.PointLight(0x43b9d6, 0, 10, 2),
    new THREE.PointLight(0xffca8c, 0, 9, 2),
  ];
  const roomLight = new THREE.PointLight(0xffdebd, 0, 10, 2);
  scene.add(...practical, roomLight);
  const dayPosition = new THREE.Vector3(-17, 28, 13);
  const moonPosition = new THREE.Vector3(-17, 22, -16);
  let lastMoment = -10;

  function lightRoom(property, id, light) {
    for (const floor of property.floors) {
      const room = floor.rooms.find(
        (room) => room.id === id || room.type === id,
      );
      if (!room) continue;
      const [x, z, w, d] = room.plan;
      light.position.set(
        x + w * 0.51,
        floor.y + (floor.open ? 2.51 : Math.min(2.5, floor.height - 0.32)),
        z + d * 0.53,
      );
      return;
    }
  }

  return {
    property(property, day) {
      environment = day;
      setEnvironment(day);
      const span = 17;
      Object.assign(sun.shadow.camera, {
        left: -span,
        right: span,
        top: span,
        bottom: -span,
        near: 1,
        far: 100,
      });
      sun.shadow.camera.updateProjectionMatrix();
      dayPosition.set(-12, 21, 11);
      lightRoom(property, "living", practical[0]);
      lightRoom(property, "kitchen", practical[1]);
      practical[2].position.set(-3.86, 2.32, 5.58);
      const [poolX, poolZ] = property.pool;
      practical[3].position.set(poolX, 0.23, poolZ);
      lightRoom(property, "bedroom", practical[4]);
      lastMoment = -10;
    },
    update(state, moment, environments) {
      const night = moment;
      const reflection = environments[night >= 0.5 ? 1 : 0] ?? environment;
      setEnvironment(reflection);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(0.95, 1.14, night);
      scene.environmentIntensity =
        THREE.MathUtils.lerp(0.88, 0.42, night) *
        (1 - 0.36 * Math.sin(Math.PI * night));
      if (
        Math.abs(lastMoment - moment) > 0.027 ||
        moment === 0 ||
        moment === 1
      ) {
        sun.position.copy(dayPosition).lerp(moonPosition, night);
        sun.color.copy(daylight).lerp(moonlight, night);
        sun.intensity = THREE.MathUtils.lerp(2.83, 0.21, night);
        sky.color.copy(daySky).lerp(nightSky, night);
        sky.intensity = THREE.MathUtils.lerp(0.75, 0.23, night);
        ambient.intensity = 0.12 - 0.065 * night;
        if (lastMoment !== moment) renderer.shadowMap.needsUpdate = true;
        lastMoment = moment;
      }
      const electric = 0.07 + 0.98 * night;
      practical.forEach((light, index) => {
        light.intensity = [52, 45, 28, 30, 32][index] * electric;
      });
      roomLight.intensity = (state.viewerLight || 0) * (4.8 + electric * 13.5);
      if (roomLight.intensity)
        roomLight.position.set(
          state.position[0],
          state.position[1] + 0.43,
          state.position[2],
        );
    },
    dispose() {
      sun.shadow.dispose();
    },
  };
}
