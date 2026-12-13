import * as THREE from 'three';
import type { MaterialLibrary } from './textures';

export interface StudioRig {
  envRT: THREE.WebGLRenderTarget;
  warmPlenumLight: THREE.PointLight;
  warmZoneLight: THREE.PointLight;
  burnerLight: THREE.PointLight;
  coolPlenumLight: THREE.PointLight;
  coolZoneLight: THREE.PointLight;
  update: (time: number, airflowOn: boolean, running: boolean) => void;
  dispose: () => void;
}

/** Builds the cutaway studio lighting and its PMREM environment map. */
function buildStudioEnvMap(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x9bb5cf);

  // Enclosing soft morning-sky studio shell
  const shellGeo = new THREE.SphereGeometry(28, 32, 20);
  const shellMat = new THREE.MeshBasicMaterial({
    color: 0xb2c6da,
    side: THREE.BackSide,
  });
  envScene.add(new THREE.Mesh(shellGeo, shellMat));

  const addPanel = (
    w: number,
    h: number,
    pos: [number, number, number],
    lookAt: [number, number, number],
    color: THREE.Color,
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.lookAt(...lookAt);
    envScene.add(m);
  };

  // Overhead primary softbox (balanced for morning daylight without blown highlights)
  addPanel(22, 14, [0, 18, 2], [0, 0, 0], new THREE.Color(1.75, 1.8, 1.88));
  // Front-left warm morning sun softbox
  addPanel(14, 18, [-15, 10, 14], [0, 4, 0], new THREE.Color(1.9, 1.8, 1.65));
  // Front-right cool sky fill strip
  addPanel(10, 20, [16, 8, 12], [0, 4, 0], new THREE.Color(1.3, 1.45, 1.65));
  // Rear-right sharp rim strip
  addPanel(6, 22, [14, 11, -14], [0, 5, 0], new THREE.Color(2.0, 2.08, 2.2));
  // Rear-left rim strip
  addPanel(6, 20, [-14, 9, -15], [0, 5, 0], new THREE.Color(1.6, 1.65, 1.75));
  // Low subtle warm concrete floor bounce
  addPanel(30, 30, [0, -10, 0], [0, 0, 0], new THREE.Color(0.68, 0.66, 0.62));

  // Negative-fill dark contrast flags (essential for realistic metallic sheen)
  addPanel(5, 22, [-2, 8, 18], [0, 4, 0], new THREE.Color(0.18, 0.22, 0.27));
  addPanel(6, 22, [19, 7, -2], [0, 4, 0], new THREE.Color(0.16, 0.2, 0.25));
  addPanel(6, 22, [-19, 7, -2], [0, 4, 0], new THREE.Color(0.18, 0.22, 0.26));
  addPanel(16, 5, [0, 14, -18], [0, 4, 0], new THREE.Color(0.22, 0.26, 0.31));

  const envRT = pmrem.fromScene(envScene, 0.032);
  pmrem.dispose();

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      (obj.material as THREE.Material).dispose();
    }
  });

  return envRT;
}

export function createStudioEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  mats: MaterialLibrary,
  opts: { shadowMapSize?: number; reducedLights?: boolean } = {},
): StudioRig {
  const envRT = buildStudioEnvMap(renderer);
  scene.environment = envRT.texture;
  scene.fog = new THREE.FogExp2(0xd9e3ec, 0.0085);

  const disposables: Array<{ dispose: () => void }> = [];

  // Natural Morning Daylight sky dome
  const domeGeo = new THREE.SphereGeometry(95, 48, 32);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color('#7da7d4') },
      uHorizon: { value: new THREE.Color('#d9e5f0') },
      uGround: { value: new THREE.Color('#d4ccc0') },
      uWarmKey: { value: new THREE.Color('#ffe8c2') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uWarmKey;
      varying vec3 vWorldDir;
      void main() {
        float h = vWorldDir.y;
        vec3 col = h >= 0.0
          ? mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.58))
          : mix(uHorizon, uGround, pow(clamp(-h, 0.0, 1.0), 0.45));
        // Subtle warm key glow from upper-left studio softbox
        float keyGlow = max(0.0, dot(vWorldDir, normalize(vec3(-0.55, 0.42, 0.72))));
        col = mix(col, uWarmKey, pow(keyGlow, 5.0) * 0.22);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(domeGeo, domeMat);
  scene.add(dome);
  disposables.push(domeGeo, domeMat);

  // Warm architectural concrete apron in morning light
  const floorGeo = new THREE.CircleGeometry(72, 96);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c5,
    roughnessMap: mats.floorRoughness,
    roughness: 0.78,
    metalness: 0.03,
    envMapIntensity: 0.35,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.receiveShadow = true;
  floor.position.y = -0.002;
  scene.add(floor);
  disposables.push(floorGeo, floorMat);

  // Soft grounded contact shadow decal under dryer + heat chamber + conveyor
  const addShadowDecal = (x: number, z: number, sx: number, sz: number, opacity: number) => {
    const g = new THREE.PlaneGeometry(sx, sz);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshBasicMaterial({
      map: mats.contactShadow,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, 0.003, z);
    scene.add(mesh);
    disposables.push(g, m);
  };
  addShadowDecal(0.0, 0.0, 10.6, 5.6, 0.85);
  addShadowDecal(-4.2, 0.0, 3.8, 3.2, 0.52);
  addShadowDecal(3.4, 0.0, 4.4, 2.2, 0.46);

  // Floor rings and scale ticks mark the model footprint.
  const ringGroup = new THREE.Group();
  ringGroup.position.y = 0.005;
  const ringMat = new THREE.LineBasicMaterial({
    color: 0x6b879e,
    transparent: true,
    opacity: 0.16,
  });
  const ringAccentMat = new THREE.LineBasicMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0.22,
  });
  disposables.push(ringMat, ringAccentMat);

  for (const [radius, mat] of [
    [6.4, ringAccentMat],
    [8.2, ringMat],
    [11.2, ringMat],
  ] as const) {
    const pts: THREE.Vector3[] = [];
    const segs = 128;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    ringGroup.add(new THREE.Line(g, mat));
    disposables.push(g);
  }

  // Fine radial degree ticks on inner ring
  const tickPts: THREE.Vector3[] = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const r0 = 6.22;
    const r1 = i % 4 === 0 ? 6.62 : 6.46;
    tickPts.push(new THREE.Vector3(Math.cos(a) * r0, 0, Math.sin(a) * r0));
    tickPts.push(new THREE.Vector3(Math.cos(a) * r1, 0, Math.sin(a) * r1));
  }
  const tickGeo = new THREE.BufferGeometry().setFromPoints(tickPts);
  ringGroup.add(new THREE.LineSegments(tickGeo, ringMat));
  disposables.push(tickGeo);
  scene.add(ringGroup);

  // Subtle turntable plinth seam disc (very faint bright pad directly under footprint)
  const padGeo = new THREE.RingGeometry(6.35, 6.42, 128);
  padGeo.rotateX(-Math.PI / 2);
  const padMat = new THREE.MeshBasicMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const pad = new THREE.Mesh(padGeo, padMat);
  pad.position.y = 0.004;
  scene.add(pad);
  disposables.push(padGeo, padMat);

  // Directional daylight key with soft ambient fill.
  const hemi = new THREE.HemisphereLight(0xeef5fc, 0xb8ae9c, 0.52);
  scene.add(hemi);

  const shadowSize = opts.shadowMapSize ?? 2048;
  const reducedLights = opts.reducedLights ?? false;

  const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.55);
  keyLight.position.set(-16.5, 11.5, 14.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 52;
  const d = 12.5;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = 15.0;
  keyLight.shadow.camera.bottom = -4.5;
  keyLight.shadow.bias = -0.00035;
  keyLight.shadow.normalBias = 0.025;
  keyLight.shadow.radius = 2.4;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xcfe2f5, 0.45);
  fillLight.position.set(12, 9, 10);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xeef4fb, 0.48);
  rimLight.position.set(9, 14, -12);
  scene.add(rimLight);

  // Reduce interior point lights on lower-quality hardware tiers.
  const warmPlenumLight = new THREE.PointLight(0xff7830, reducedLights ? 8.2 : 6.5, reducedLights ? 9.2 : 7.5, 1.6);
  warmPlenumLight.position.set(reducedLights ? -1.4 : -2.45, 6.8, 0.55);
  scene.add(warmPlenumLight);

  const warmZoneLight = new THREE.PointLight(0xff8c3d, 5.0, 6.5, 1.6);
  warmZoneLight.position.set(0.0, 6.8, 1.15);
  warmZoneLight.visible = !reducedLights;
  scene.add(warmZoneLight);

  const burnerLight = new THREE.PointLight(0xff5e14, 8.0, 5.2, 1.7);
  burnerLight.position.set(-4.05, 6.15, 0.25);
  burnerLight.visible = !reducedLights;
  scene.add(burnerLight);

  const coolPlenumLight = new THREE.PointLight(0x18b9e0, reducedLights ? 7.0 : 5.5, reducedLights ? 8.0 : 6.2, 1.6);
  coolPlenumLight.position.set(reducedLights ? -1.2 : -2.45, 3.25, 0.55);
  scene.add(coolPlenumLight);

  const coolZoneLight = new THREE.PointLight(0x2cd0f2, 5.0, 5.8, 1.6);
  coolZoneLight.position.set(0.0, 3.25, 1.15);
  coolZoneLight.visible = !reducedLights;
  scene.add(coolZoneLight);

  return {
    envRT,
    warmPlenumLight,
    warmZoneLight,
    burnerLight,
    coolPlenumLight,
    coolZoneLight,
    update: (time, airflowOn, running) => {
      const flicker = running
        ? 1.0 + Math.sin(time * 9.5) * 0.045 + Math.sin(time * 17.3) * 0.025
        : 0.92;
      const mult = airflowOn ? 1.0 : 0.22;
      warmPlenumLight.intensity = (reducedLights ? 8.2 : 6.5) * mult * flicker;
      if (!reducedLights) {
        warmZoneLight.intensity = 5.0 * mult;
        burnerLight.intensity = (running ? 8.0 : 3.2) * (airflowOn ? 1 : 0.65) * flicker;
        coolZoneLight.intensity = 5.0 * mult;
      }
      coolPlenumLight.intensity = (reducedLights ? 7.0 : 5.5) * mult;
    },
    dispose: () => {
      envRT.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
