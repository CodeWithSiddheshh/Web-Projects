import * as THREE from "three";

const vertexShader = /* glsl */ `
  varying vec3 vWorld;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const skyColors = /* glsl */ `
  vec2 panoramaUV(vec3 direction) {
    return vec2(atan(direction.z,direction.x)*.15915494+.5,asin(clamp(direction.y,-1.0,1.0))*.31830989+.5);
  }
  vec3 nightColor(vec3 direction) {
    float altitude=clamp(direction.y*2.4,0.0,1.0);
    vec3 color=mix(vec3(.045,.073,.139),vec3(.006,.015,.048),altitude);
    vec3 moon=normalize(vec3(-.48,.33,-.82));
    float halo=max(dot(direction,moon),0.0);
    return color+vec3(.21,.28,.47)*pow(halo,64.0)+vec3(.72,.81,1.0)*smoothstep(.99983,.99995,halo);
  }
  vec3 skyColor(vec3 direction) {
    float height = max(direction.y, 0.0);
    vec3 low=vec3(.58,.70,.77), high=vec3(.15,.34,.59);
    vec3 color=mix(low,high,smoothstep(0.0,.68,pow(height,.55)));
    float halo=max(dot(direction,normalize(vec3(-.54,.66,.52))),0.0);
    color+=vec3(.42,.36,.25)*pow(halo,19.0);

    return color;
  }
`;

export function createWater() {
  const uniforms = {
    uTime: { value: 0 },
    uPool: { value: 0 },
    uMotion: { value: 1 },
    uCoast: { value: 0 },
    uNight: { value: 0 },
    uNightMap: { value: null },
    uHasNight: { value: false },
    uEnvironment: { value: null },
    uHasEnvironment: { value: false },
    uBackdrop: { value: 0 },
  };
  function material(pool) {
    return new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uPool: { value: Number(pool) } },
      transparent: pool,
      depthWrite: true,
      vertexShader,
      fragmentShader: /* glsl */ `
        varying vec3 vWorld;
        varying vec2 vUv;
        uniform float uTime;
        uniform float uPool;
        uniform float uMotion;
        uniform float uCoast;
        uniform sampler2D uEnvironment;
        uniform sampler2D uNightMap;
        uniform bool uHasEnvironment;
        uniform bool uHasNight;
        uniform float uNight;
        ${skyColors}
        float wave(vec2 p, vec2 dir, float speed, float freq) {
          return sin(dot(p,dir)*freq + uTime*speed);
        }
        float hash(vec2 p) {
          return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
        }
        float noise(vec2 p) {
          vec2 cell=floor(p);
          vec2 t=fract(p);
          t=t*t*(3.0-2.0*t);
          return mix(mix(hash(cell),hash(cell+vec2(1.0,0.0)),t.x),
            mix(hash(cell+vec2(0.0,1.0)),hash(cell+1.0),t.x),t.y);
        }
        void main() {
          vec2 p = vWorld.xz;
          float scale = mix(.36,1.35,uPool);
          vec2 ripple = vec2(
            wave(p,vec2(.80,.30),.62,3.15*scale) + .45*wave(p,vec2(-.23,.88),-.81,7.3*scale),
            wave(p,vec2(-.55,.75),.53,4.65*scale) + .28*wave(p,vec2(.28,.45),.91,10.5*scale)
          );
          vec2 turbulence=vec2(noise(p*.91+uTime*.07),noise(p*.84-uTime*.06+.71))-.5;
          ripple+=turbulence*.63;
          float distant=1.0-smoothstep(27.0,190.0,length(cameraPosition-vWorld));
          float slope=mix(.034,.020,uPool);
          vec3 normal = normalize(vec3(ripple.x*slope*uMotion*distant,1.0,ripple.y*slope*1.10*uMotion*distant));
          vec3 view = normalize(cameraPosition-vWorld);
          float fresnel = pow(1.0-max(dot(normal,view),0.0),4.3);
          vec3 reflection = reflect(-view,normal);
          vec3 environment = mix(skyColor(reflection),nightColor(reflection),uNight);
          vec2 uv=panoramaUV(reflection);
          if(uHasEnvironment) {
            vec3 photo=min(texture2D(uEnvironment,uv).rgb,vec3(3.0));
            environment=mix(environment,photo,.48*(1.0-uNight)*mix(.77,1.0,uPool));
          }
          if(uHasNight) environment=mix(environment,min(texture2D(uNightMap,uv).rgb,vec3(1.5)),uNight*.43);
          vec3 sun = normalize(vec3(-.54,.66,.52));
          float glint = pow(max(dot(reflection,sun),0.0),128.0)*.85;
          float caustic = pow(max(0.0, sin(p.x*9.4 + ripple.x) * cos(p.y*7.2 + ripple.y)),7.0);
          vec3 sea = vec3(.037,.20,.24);
          vec3 pool = vec3(.038,.226,.252);
          float tile = (1.0-smoothstep(.015,.043,abs(fract((vUv.x*39.0)+(ripple.x*.009))-.5)))
                     + (1.0-smoothstep(.014,.038,abs(fract((vUv.y*19.0)+(ripple.y*.01))-.5)));
          vec3 color = mix(sea,pool,uPool);
          color += vec3(.045,.081,.052)*caustic*uPool - .012*tile*uPool;
          color = mix(color,environment,clamp(fresnel*.91+.12,0.0,.91));
          color *= mix(1.0,mix(.31,.64,uPool),uNight);
          float poolGlow=pow(max(0.0,cos((vUv.x-.03)*18.849)),9.0)*exp(-min(vUv.y,1.0-vUv.y)*7.0);
          color += uPool*uNight*poolGlow*vec3(.043,.17,.24);
          color += vec3(1.0,.61,.3)*glint*(1.0-uNight);
          gl_FragColor=vec4(color,mix(1.0,.91,uPool));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb=mix(vec3(.918,.898,.859),gl_FragColor.rgb,max(uPool,uCoast));
        }
      `,
    });
  }

  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(3600, 3600),
    material(false),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -3.6;
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(9.86, 4.28),
    material(true),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(2.42, -0.107, -10.08);
  pool.renderOrder = 2;

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1600, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader,
      fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      uniform float uCoast;
      uniform float uTime;
      uniform sampler2D uEnvironment;
      uniform sampler2D uNightMap;
      uniform bool uHasEnvironment;
      uniform bool uHasNight;
      uniform float uNight;
      uniform float uBackdrop;
      ${skyColors}
      void main() {
        vec3 dir=normalize(vWorld-cameraPosition);
        vec3 color=skyColor(dir);
        float band=sin(dir.x*11.0+sin(dir.y*22.0)*1.7+uTime*.018)*sin(dir.y*63.0+dir.x*7.0);
        float veil=smoothstep(.49,.94,band)*smoothstep(.0,.07,dir.y)*(1.0-smoothstep(.12,.28,dir.y));
        color=mix(color,vec3(.79,.66,.53),veil*.06);
        vec2 uv=panoramaUV(dir);
        // The city panorama lights the scene. Its photographed foreground is outside the site.
        float citySky=smoothstep(.08,.33,dir.y);
        if(uHasEnvironment&&uBackdrop>.5) {
          vec3 backdrop=min(texture2D(uEnvironment,uv).rgb,vec3(4.0));
          float photoSky=uBackdrop>1.5?1.0:citySky;
          color=mix(color,backdrop*.74,.87*photoSky);
        }
        vec3 night=nightColor(dir);
        float cells=fract(sin(dot(floor(uv*vec2(1024.0,512.0)),vec2(73.3,152.1)))*22442.443);
        night+=vec3(.17,.22,.31)*smoothstep(.9987,1.0,cells)*smoothstep(.10,.58,dir.y);
        if(uHasEnvironment&&uBackdrop>1.5) night=mix(night,texture2D(uEnvironment,uv).rgb*.094,.59);
        if(uHasNight&&uBackdrop>.5&&uBackdrop<1.5) night=mix(night,min(texture2D(uNightMap,uv).rgb,vec3(2.0))*.73,.82*citySky);
        color=mix(color,night,uNight);
        gl_FragColor=vec4(color,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb=mix(mix(vec3(.918,.898,.859),vec3(.16,.21,.28),uNight),gl_FragColor.rgb,uCoast);
      }
    `,
    }),
  );
  sky.renderOrder = -5;

  return {
    ocean,
    pool,
    sky,
    environment([day, night], property) {
      uniforms.uEnvironment.value = day;
      uniforms.uNightMap.value = night;
      uniforms.uHasEnvironment.value = Boolean(day);
      uniforms.uHasNight.value = Boolean(night);
      uniforms.uBackdrop.value =
        property === "metropolitan" ? 1 : property === "hillside" ? 2 : 0;
    },
    update(time, moment, coast, reduced) {
      uniforms.uTime.value = reduced ? 0 : time;
      uniforms.uNight.value = moment;
      uniforms.uMotion.value = reduced ? 0.45 : 1;
      uniforms.uCoast.value = coast;
      ocean.visible = sky.visible = coast > 0.003;
    },
  };
}
