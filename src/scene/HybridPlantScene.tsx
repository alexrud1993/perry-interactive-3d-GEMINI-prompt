import {
  Component,
  useCallback,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useLoader, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { TRANSLATIONS, type PlantViewId } from "../i18n/translations";
import { useAppState } from "../state/AppStateContext";
import { getQualityConfig } from "../utils/qualityTier";

type Vec = [number, number, number];

const STATIONS: Record<PlantViewId, { eye: Vec; target: Vec; width: number; height: number }> = {
  aerial: { eye: [-42.05, 49.06, 95.33], target: [2.4, 7.49, 1.38], width: 66, height: 40 },
  plan: { eye: [5.94, 148, 12.95], target: [3.15, 2.44, 1.93], width: 67, height: 41 },
  intake: { eye: [-12.36, 1.22, 13.32], target: [-9.95, 4.41, 5.68], width: 22.52, height: 13.8 },
  rear: { eye: [-9.61, 3.25, -14.23], target: [-2.59, 3.81, -4.22], width: 24, height: 15 },
  elevator: { eye: [-26, 15, 33], target: [-8.95, 10.2, 0.38], width: 24, height: 27 },
  dryer: { eye: [-14, 11, 31], target: [-2.77, 8.25, 0.16], width: 24, height: 22 },
  storage: { eye: [36, 21, 34], target: [16, 6.55, -0.74], width: 36, height: 25 },
  dispatch: { eye: [34, 7, 23], target: [24.55, 4.55, 7.41], width: 18.5, height: 14.3 },
};

const FLOW_PATH = [
  [-13.43, 0.6, 4.45],
  [-10.55, 4.8, -1.2],
  [-8.97, 0.85, 1.03],
  [-8.97, 20.36, 1.03],
  [-2.773, 17.58, 0.47],
  [-2.773, 1.11, 0.47],
  [1.73, 1.11, -1.15],
  [1.73, 19.25, -1.15],
  [2.96, 15.13, -1.15],
  [25, 15.13, -1.15],
  [24.23, 9.61, 7.41],
  [24.23, 2.86, 7.41],
].map((p) => new THREE.Vector3(...p));

const MESH_TO_EQUIPMENT: Record<string, string> = {
  intake: "IN-01",
  cascade: "IN-01",
  cleaner: "ASP-01",
  elevator: "TRN-01",
  dryer: "DRY-01",
  rotor: "AIR-02",
  storage: "STO-01",
  buffers: "STO-01",
  gallery: "TRN-01",
  inside: "STO-01",
  cutaway: "STO-01",
  dispatch: "OUT-01",
  loading: "OUT-01",
};

/** Time-driven stream shader shared by the plant and dryer cutaway. */
function createStreamRibbonMaterial(
  kind: "grain" | "warmAir" | "coolAir",
  speed: number,
  opacity: number,
  phase = 0
): THREE.ShaderMaterial {
  const palette =
    kind === "grain"
      ? { edge: "#b45309", mid: "#e5a92b", core: "#fef08a" }
      : kind === "warmAir"
      ? { edge: "#c92a18", mid: "#f05418", core: "#ffd08a" }
      : { edge: "#0284c7", mid: "#22d3ee", core: "#cffafe" };

  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: phase },
      uSpeed: { value: speed },
      uOpacity: { value: opacity },
      uEdge: { value: new THREE.Color(palette.edge) },
      uMid: { value: new THREE.Color(palette.mid) },
      uCore: { value: new THREE.Color(palette.core) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      uniform float uTime;
      uniform float uSpeed;
      uniform float uOpacity;
      uniform vec3 uEdge;
      uniform vec3 uMid;
      uniform vec3 uCore;

      void main() {
        float along = vUv.x;
        float endFade = smoothstep(0.0, 0.1, along) * (1.0 - smoothstep(0.88, 1.0, along));
        float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
        float coreMask = pow(ndv, 0.72);

        float flow1 = fract(along * 3.4 - uTime * uSpeed);
        float pulse1 = smoothstep(0.0, 0.24, flow1) * (1.0 - smoothstep(0.24, 0.76, flow1));

        float flow2 = fract(along * 6.4 - uTime * uSpeed * 1.32 + 0.35);
        float pulse2 = smoothstep(0.0, 0.2, flow2) * (1.0 - smoothstep(0.2, 0.56, flow2));

        float band = 0.36 + pulse1 * 0.54 + pulse2 * 0.28;
        vec3 col = mix(uEdge, uMid, coreMask * 0.85);
        col = mix(col, uCore * 1.18, pulse1 * coreMask * 0.72 + pulse2 * 0.22);

        float alpha = endFade * coreMask * band * uOpacity;
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.9));
      }
    `,
  });
}

interface Destination {
  target: THREE.Vector3;
  offset: THREE.Spherical;
  fov: number;
}

function PlantCameraRig({
  viewRequest,
  inspecting,
  onUserOrbit,
  onProjectDryerPin,
  colliders,
}: {
  viewRequest: { view: PlantViewId; nonce: number };
  inspecting: boolean;
  colliders: THREE.Object3D[];
  onUserOrbit: () => void;
  onProjectDryerPin: (x: number, y: number, visible: boolean) => void;
}) {
  const controls = useRef<OrbitControlsImpl | null>(null);
  const { size, invalidate } = useThree();
  const camera = useThree((s) => s.camera as THREE.PerspectiveCamera);
  const flight = useRef<Destination | null>(null);
  const prevNonce = useRef(-1);
  const scratch = useMemo(() => new THREE.Vector3(), []);
  const scratchSpherical = useMemo(() => new THREE.Spherical(), []);
  const pinAnchor = useMemo(() => new THREE.Vector3(-2.77, 16.4, 2.8), []);
  const pinProj = useMemo(() => new THREE.Vector3(), []);
  const collisionRaycaster = useMemo(() => new THREE.Raycaster(), []);
  const cameraDirection = useMemo(() => new THREE.Vector3(), []);
  const previousCameraPosition = useMemo(
    () => new THREE.Vector3(Number.POSITIVE_INFINITY, 0, 0),
    []
  );

  useLayoutEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    const { width, height } = size;
    const panel = inspecting && width > 740 ? 280 : 0;
    camera.setViewOffset(width, height, panel / 2, inspecting && !panel ? 72 : 0, width, height);

    const view = STATIONS[viewRequest.view];
    const target = new THREE.Vector3(...view.target);
    const offset = new THREE.Spherical().setFromVector3(new THREE.Vector3(...view.eye).sub(target));
    const span = Math.max(view.height, (view.width * height) / Math.max(1, width - panel));
    const factor = Math.max(span / (offset.radius * 2.8), 1);
    offset.radius *= factor;
    const fov = 2 * THREE.MathUtils.radToDeg(Math.atan(span / (offset.radius * 2)));

    if (prevNonce.current === -1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      flight.current = null;
      camera.position.setFromSpherical(offset).add(target);
      camera.fov = fov;
      orbit.target.copy(target);
      orbit.update();
    } else if (viewRequest.nonce !== prevNonce.current) {
      // Start a one-shot flight ONLY when the requested preset/view actually
      // changed. Plain re-renders (selection toggle, resize, simulation %/progress
      // updates) must not re-arm a flight — otherwise the camera would re-snap to
      // the station and the user could never orbit or zoom away from it.
      flight.current = { target, offset, fov };
    }
    // Advance the nonce tracker on every run so unrelated re-renders never
    // re-trigger a flight.
    prevNonce.current = viewRequest.nonce;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, invalidate, viewRequest, inspecting, size]);

  useFrame((_, dt) => {
    const orbit = controls.current;
    if (!orbit) return;
    const dest = flight.current;
    if (dest) {
      const p = scratchSpherical.setFromVector3(scratch.copy(camera.position).sub(orbit.target));
      const delta = dest.offset.theta - p.theta;
      const t = 1 - Math.exp(-Math.min(dt, 0.25) * 6.5);
      p.theta += Math.atan2(Math.sin(delta), Math.cos(delta)) * t;
      p.phi += (dest.offset.phi - p.phi) * t;
      p.radius += (dest.offset.radius - p.radius) * t;
      orbit.target.lerp(dest.target, t);
      camera.position.setFromSpherical(p).add(orbit.target);
      camera.fov += (dest.fov - camera.fov) * t;
      camera.updateProjectionMatrix();
      orbit.update();
      if (
        Math.abs(Math.sin(delta / 2)) < 0.0004 &&
        Math.abs(dest.offset.radius - p.radius) < 0.025 &&
        Math.abs(p.phi - dest.offset.phi) < 0.0006
      ) {
        flight.current = null;
      }
      invalidate();
    }
    orbit.target.x = THREE.MathUtils.clamp(orbit.target.x, -42, 42);
    orbit.target.y = THREE.MathUtils.clamp(orbit.target.y, 0.5, 36);
    orbit.target.z = THREE.MathUtils.clamp(orbit.target.z, -30, 30);
    orbit.update();
    if (camera.position.distanceToSquared(previousCameraPosition) > 0.0025 && colliders.length) {
      previousCameraPosition.copy(camera.position);
      cameraDirection.subVectors(camera.position, orbit.target);
      const distance = cameraDirection.length();
      cameraDirection.normalize();
      // Collision guard — keep the camera from tunnelling *inside* solid geometry,
      // but never glue it to a surface and never block zoom-out. The ray is cast
      // from the orbit target toward the camera; the first hit is the near
      // surface. The camera may sit at any distance outside that surface, so the
      // user can always orbit/zoom freely (back to the full complex overview).
      // We push the camera OUT (never pull it in) only when it has actually
      // penetrated past the surface (camera distance < surface distance).
      collisionRaycaster.set(orbit.target, cameraDirection);
      collisionRaycaster.near = 0.001;
      collisionRaycaster.far = Math.max(orbit.maxDistance, distance + 1);
      const hit = collisionRaycaster.intersectObjects(colliders, false)[0];
      if (hit && distance < hit.distance - 0.35) {
        const safe = Math.max(distance, hit.distance + 0.65, orbit.minDistance);
        camera.position.copy(orbit.target).addScaledVector(cameraDirection, safe);
        orbit.update();
      }
    }
    if (camera.position.y < 0.32) {
      camera.position.y = 0.32;
      camera.lookAt(orbit.target);
    }

    // Project outdoor dryer cutaway CTA pin clamped cleanly away from top/bottom chrome
    pinProj.copy(pinAnchor).project(camera);
    const px = (pinProj.x * 0.5 + 0.5) * size.width;
    const py = (-pinProj.y * 0.5 + 0.5) * size.height;
    const vis =
      pinProj.z > -1 &&
      pinProj.z < 1 &&
      px > 32 &&
      px < size.width - 32 &&
      py > 88 &&
      py < size.height - 142;
    onProjectDryerPin(px, py, vis);
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.1}
      touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
      minDistance={5}
      maxDistance={345}
      minPolarAngle={0.012}
      maxPolarAngle={2.42}
      onStart={() => {
        flight.current = null;
        onUserOrbit();
      }}
    />
  );
}

function PlantLighting({ cutaway, shadowMapSize }: { cutaway: boolean; shadowMapSize: number }) {
  const { gl, scene, invalidate } = useThree();
  const sun = useRef<THREE.DirectionalLight | null>(null);

  useEffect(() => {
    const studio = new RoomEnvironment();
    const generator = new THREE.PMREMGenerator(gl);
    const target = generator.fromScene(studio, 0.045);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.36;
    generator.dispose();
    studio.dispose();
    invalidate();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene, invalidate]);

  useEffect(() => {
    if (sun.current) sun.current.shadow.needsUpdate = true;
    invalidate();
  }, [cutaway, invalidate]);

  return (
    <>
      <color attach="background" args={["#d7e4f0"]} />
      <hemisphereLight args={["#f7fbff", "#dbd4c8", 0.48]} />
      <directionalLight
        ref={sun}
        position={[24, 38, 34]}
        intensity={2.42}
        color="#fff6e6"
        castShadow
        shadow-autoUpdate={false}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-left={-35}
        shadow-camera-right={35}
        shadow-camera-top={35}
        shadow-camera-bottom={-26}
        shadow-camera-far={108}
        shadow-radius={2.5}
        shadow-normalBias={0.035}
        shadow-bias={-0.00015}
      />
      <directionalLight position={[-24, 24, -20]} intensity={0.62} color="#dceaf9" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]} receiveShadow>
        <planeGeometry args={[3000, 3000]} />
        <meshStandardMaterial color="#d4cdc1" roughness={0.96} />
      </mesh>
    </>
  );
}

/** Interior grain bed and duct tiers shown when the plant cutaway is active. */
function OutdoorDryerXRayInterior({
  visible,
  onInspect,
}: {
  visible: boolean;
  onInspect: (id: string) => void;
}) {
  const { grainCoreGeo, ductInstanced } = useMemo(() => {
    // 1. Vertex-colored golden grain column (warm honey-gold drying top -> cool gold bottom)
    const coreH = 11.4;
    const geo = new THREE.BoxGeometry(3.8, coreH, 4.4, 8, 22, 4);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const warm = new THREE.Color("#f6c467");
    const cool = new THREE.Color("#e3c88e");
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const t = (pos.getY(i) + coreH * 0.5) / coreH;
      tmp.copy(cool).lerp(warm, Math.min(1, Math.max(0, (t - 0.25) / 0.75)));
      cols[i * 3] = tmp.r;
      cols[i * 3 + 1] = tmp.g;
      cols[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));

    // 2. 10 staggered tiers x 3 tapered inverted-V galvanized air ducts = 30 instances in 1 draw call
    const shape = new THREE.Shape();
    shape.moveTo(-0.26, -0.2);
    shape.lineTo(0.26, -0.2);
    shape.lineTo(0.22, 0.08);
    shape.lineTo(0, 0.26);
    shape.lineTo(-0.22, 0.08);
    shape.closePath();
    const ductGeo = new THREE.ExtrudeGeometry(shape, { depth: 3.6, bevelEnabled: false });
    ductGeo.translate(0, 0, -1.8);
    ductGeo.rotateY(Math.PI / 2);

    const ductMat = new THREE.MeshStandardMaterial({
      color: "#dce4ec",
      metalness: 0.85,
      roughness: 0.3,
    });
    const inst = new THREE.InstancedMesh(ductGeo, ductMat, 30);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let tier = 0; tier < 10; tier++) {
      const y = 3.1 + tier * 1.05;
      const zOff = tier % 2 === 0 ? -0.35 : 0.35;
      for (const bz of [-1.45, 0, 1.45]) {
        dummy.position.set(-2.77, y, bz + zOff);
        dummy.updateMatrix();
        inst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    return { grainCoreGeo: geo, ductInstanced: inst };
  }, []);

  useEffect(() => {
    return () => {
      grainCoreGeo.dispose();
      ductInstanced.geometry.dispose();
      (ductInstanced.material as THREE.Material).dispose();
    };
  }, [grainCoreGeo, ductInstanced]);

  if (!visible) return null;

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta <= 8) onInspect("DRY-02");
      }}
    >
      <mesh geometry={grainCoreGeo} position={[-2.77, 8.1, 0.01]}>
        <meshStandardMaterial vertexColors roughness={0.74} metalness={0.04} />
      </mesh>
      <primitive object={ductInstanced} />
    </group>
  );
}

/** Animated grain and airflow ribbons with a quality-tiered instanced kernel budget. */
function PlantUnifiedFlows({
  playing,
  showGrain,
  showAirflow,
  cycleMode,
  cycleProgress,
  cycleSpeed,
  kernelBudget,
}: {
  playing: boolean;
  showGrain: boolean;
  showAirflow: boolean;
  cycleMode: boolean;
  cycleProgress: number;
  cycleSpeed: number;
  kernelBudget: number;
}) {
  const focusDot = useRef<THREE.Mesh | null>(null);
  const kernelInstRef = useRef<THREE.InstancedMesh | null>(null);
  const timeRef = useRef(0);
  const { invalidate } = useThree();

  const {
    chain,
    point,
    grainRibbons,
    airRibbons,
    shaderMaterials,
    kernelGeo,
    kernelMat,
    kernelSeeds,
  } = useMemo(() => {
    const chain = new THREE.CurvePath<THREE.Vector3>();
    FLOW_PATH.slice(1).forEach((p, i) => chain.add(new THREE.LineCurve3(FLOW_PATH[i], p)));

    const shaderMaterials: THREE.ShaderMaterial[] = [];
    const buildRibbon = (
      pts: Array<[number, number, number]>,
      kind: "grain" | "warmAir" | "coolAir",
      radius: number,
      tubularSegs: number,
      speed: number,
      opacity: number,
      phase: number
    ) => {
      const curve = new THREE.CatmullRomCurve3(
        pts.map((p) => new THREE.Vector3(...p)),
        false,
        "catmullrom",
        0.22
      );
      const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, 7, false);
      const mat = createStreamRibbonMaterial(kind, speed, opacity, phase);
      shaderMaterials.push(mat);
      return { geo, mat };
    };

    // 1. Grain stream ribbons along key technological segments (same shader style as cutaway!)
    const grainSegments: Array<{ pts: Array<[number, number, number]>; r: number; segs: number }> = [
      // Intake pit -> AC-60 pre-cleaner -> Wet elevator boot
      {
        pts: [
          [-14.2, 1.85, 4.45],
          [-13.2, 0.62, 4.35],
          [-10.6, 4.9, -1.25],
          [-8.97, 0.95, 1.03],
        ],
        r: 0.16,
        segs: 36,
      },
      // Wet elevator vertical lift -> top spout into outdoor Perry dryer
      {
        pts: [
          [-8.97, 1.0, 1.03],
          [-8.97, 11.0, 1.03],
          [-8.97, 20.2, 1.03],
          [-5.6, 18.8, 0.72],
          [-2.77, 16.8, 0.42],
        ],
        r: 0.16,
        segs: 40,
      },
      // Descending mixed-flow grain column inside outdoor Perry dryer -> bottom conveyor
      {
        pts: [
          [-2.77, 15.8, 0.35],
          [-2.55, 11.4, 0.55],
          [-2.95, 7.2, 0.35],
          [-2.77, 2.6, 0.45],
          [-2.77, 1.12, 0.42],
          [1.73, 1.12, -1.15],
        ],
        r: 0.22,
        segs: 42,
      },
      // Dry grain elevator -> overhead gallery -> silos -> truck load-out cascade
      {
        pts: [
          [1.73, 1.2, -1.15],
          [1.73, 19.15, -1.15],
          [3.1, 15.13, -1.15],
          [15.8, 15.13, -1.15],
          [24.8, 15.13, -1.15],
          [24.23, 9.61, 7.41],
          [24.23, 2.86, 7.41],
        ],
        r: 0.16,
        segs: 54,
      },
    ];

    const grainRibbons = grainSegments.map((s, idx) =>
      buildRibbon(s.pts, "grain", s.r, s.segs, 0.72, 0.86, idx * 0.4)
    );

    // 2. Coral-Red/Orange Warm Drying & Ice-Blue Cooling/Aspiration Airflow Ribbons on Outdoor Plant
    const airRibbons = [
      // Rear burner hot-air supply into upper 70% drying section of outdoor dryer
      buildRibbon(
        [
          [-4.15, 1.75, -7.7],
          [-3.45, 3.6, -5.4],
          [-3.1, 7.8, -2.6],
          [-2.77, 10.6, 0.1],
          [-2.76, 12.01, 3.9],
          [-2.76, 12.25, 7.4],
        ],
        "warmAir",
        0.24,
        36,
        0.95,
        0.84,
        0.1
      ),
      buildRibbon(
        [
          [-3.95, 1.75, -7.5],
          [-3.15, 4.2, -4.8],
          [-2.45, 7.4, -1.8],
          [-2.76, 8.53, 3.9],
          [-2.76, 8.65, 7.4],
        ],
        "warmAir",
        0.24,
        34,
        0.9,
        0.84,
        0.55
      ),
      // Rear upper exhaust fan plumes (-Z side: rotor-rear1 & rotor-rear2)
      buildRibbon(
        [
          [-1.6, 11.6, 0.4],
          [-2.78, 12.01, -3.8],
          [-2.78, 12.3, -7.2],
        ],
        "warmAir",
        0.22,
        22,
        0.92,
        0.76,
        0.3
      ),
      buildRibbon(
        [
          [-1.6, 8.3, 0.4],
          [-2.78, 8.53, -3.8],
          [-2.78, 8.75, -7.2],
        ],
        "warmAir",
        0.22,
        22,
        0.88,
        0.76,
        0.8
      ),
      // Lower 30% ambient cooling air intake -> front & rear lower cooling fans (y = 5.06)
      buildRibbon(
        [
          [-5.9, 3.6, 0.6],
          [-3.8, 4.2, 0.5],
          [-2.76, 5.06, 3.85],
          [-2.76, 5.15, 7.2],
        ],
        "coolAir",
        0.22,
        26,
        0.86,
        0.84,
        0.2
      ),
      buildRibbon(
        [
          [0.35, 3.6, -0.5],
          [-1.8, 4.3, -0.4],
          [-2.78, 5.06, -3.85],
          [-2.78, 5.15, -7.0],
        ],
        "coolAir",
        0.22,
        26,
        0.84,
        0.8,
        0.7
      ),
      // AC-60 Pre-Cleaner Aspirator cross-flow air & cyclone dust extraction stream
      buildRibbon(
        [
          [-11.4, 4.2, -0.5],
          [-10.6, 6.2, -1.4],
          [-10.45, 8.4, -2.0],
          [-10.4, 10.3, -2.2],
        ],
        "coolAir",
        0.16,
        22,
        1.05,
        0.78,
        0.4
      ),
    ];

    // Instanced kernels share one geometry and material.
    const kernelGeo = new THREE.IcosahedronGeometry(0.085, 0);
    kernelGeo.scale(1.45, 0.85, 0.8);
    const kernelMat = new THREE.MeshStandardMaterial({
      color: "#eab308",
      roughness: 0.55,
      metalness: 0.06,
    });

    const kernelSeeds = Array.from({ length: kernelBudget }, (_, i) => ({
      offset: i / kernelBudget,
      angle: i * 2.39996,
      jitter: ((i * 73) % 100) / 100,
    }));

    return {
      chain,
      point: new THREE.Vector3(),
      grainRibbons,
      airRibbons,
      shaderMaterials,
      kernelGeo,
      kernelMat,
      kernelSeeds,
    };
  }, [kernelBudget]);

  useEffect(() => {
    return () => {
      grainRibbons.forEach((r) => r.geo.dispose());
      airRibbons.forEach((r) => r.geo.dispose());
      shaderMaterials.forEach((m) => m.dispose());
      kernelGeo.dispose();
      kernelMat.dispose();
    };
  }, [grainRibbons, airRibbons, shaderMaterials, kernelGeo, kernelMat]);

  useEffect(() => {
    if (cycleMode && focusDot.current) {
      const u = Math.max(0, Math.min(0.999, cycleProgress / 100));
      chain.getPoint(u, point);
      focusDot.current.position.copy(point);
      invalidate();
    }
  }, [cycleMode, cycleProgress, chain, point, invalidate]);

  useFrame((_, dt) => {
    const step = playing ? Math.min(dt, 0.05) * (cycleMode ? cycleSpeed : 1) : 0;
    if (step > 0) {
      timeRef.current += step;
      for (let i = 0; i < shaderMaterials.length; i++) {
        shaderMaterials[i].uniforms.uTime.value += step;
      }
    }

    const inst = kernelInstRef.current;
    if (inst && showGrain) {
      const arr = inst.instanceMatrix.array as Float32Array;
      const tNow = timeRef.current;
      const intakeCut = Math.floor(kernelBudget * 0.34);
      const routeCut = Math.floor(kernelBudget * 0.82);

      for (let i = 0; i < kernelBudget; i++) {
        const seed = kernelSeeds[i];
        let x = 0;
        let y = 0;
        let z = 0;
        let s = 1.0;

        if (i < intakeCut) {
          // Truck tipping golden cascade into covered intake pit (IN-01)
          const t = (seed.offset * 2.9 + tNow * 0.95) % 1;
          x = -14.68 + 1.28 * t + 0.58 * Math.cos(seed.angle);
          y = 2.12 - 0.88 * t - 1.24 * t * t;
          z = 4.45 + 0.98 * Math.sin(seed.angle) * (1.08 - 0.2 * t);
          s = 0.9 + seed.jitter * 0.35;
        } else if (i < routeCut) {
          // 3D golden grain packets streaming through elevators, outdoor dryer & overhead bridge
          const u = cycleMode
            ? (cycleProgress / 100 + (seed.offset - 0.34) * 0.62 + 1) % 1
            : (seed.offset * 1.7 + tNow * 0.055) % 1;
          chain.getPoint(u, point);
          const spread = u > 0.34 && u < 0.48 ? 0.85 : 0.14; // wider inside dryer column!
          x = point.x + Math.cos(seed.angle) * spread;
          y = point.y + (seed.jitter - 0.5) * 0.16;
          z = point.z + Math.sin(seed.angle) * spread;
          s = 1.15;
        } else {
          // Finished dry grain pouring from load-out hopper into dispatch truck (OUT-01)
          const t = (seed.offset * 4.1 + tNow * 1.15) % 1;
          x = 24.23 + 0.22 * Math.sin(seed.angle);
          y = 3.68 - 1.02 * t;
          z = 7.41 + 0.22 * Math.cos(seed.angle);
          s = 0.95;
        }

        const o = i * 16;
        arr[o] = s;
        arr[o + 1] = 0;
        arr[o + 2] = 0;
        arr[o + 3] = 0;
        arr[o + 4] = 0;
        arr[o + 5] = s;
        arr[o + 6] = 0;
        arr[o + 7] = 0;
        arr[o + 8] = 0;
        arr[o + 9] = 0;
        arr[o + 10] = s;
        arr[o + 11] = 0;
        arr[o + 12] = x;
        arr[o + 13] = y;
        arr[o + 14] = z;
        arr[o + 15] = 1;
      }
      inst.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <group visible={showGrain}>
        {grainRibbons.map((r, idx) => (
          <mesh key={`gr-${idx}`} geometry={r.geo} material={r.mat} renderOrder={6} />
        ))}
        <instancedMesh
          ref={kernelInstRef}
          args={[kernelGeo, kernelMat, kernelBudget]}
          frustumCulled={false}
        />
      </group>

      <group visible={showAirflow}>
        {airRibbons.map((r, idx) => (
          <mesh key={`ar-${idx}`} geometry={r.geo} material={r.mat} renderOrder={7} />
        ))}
      </group>

      {cycleMode && (
        <mesh ref={focusDot} renderOrder={12}>
          <sphereGeometry args={[0.68, 16, 16]} />
          <meshStandardMaterial
            color="#dc2626"
            emissive="#f97316"
            emissiveIntensity={0.85}
            roughness={0.3}
          />
        </mesh>
      )}
    </>
  );
}

function PlantGlbModel({
  playing,
  plantCutaway,
  onInspect,
  onOpenDryerCutaway,
  onLoaded,
  onCollisionMeshes,
}: {
  playing: boolean;
  plantCutaway: boolean;
  onInspect: (id: string) => void;
  onOpenDryerCutaway: () => void;
  onLoaded: () => void;
  onCollisionMeshes: (meshes: THREE.Object3D[]) => void;
}) {
  const gltf = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}perry.glb`, (loader) =>
    loader.setMeshoptDecoder(MeshoptDecoder)
  );
  const { plant, rotors, collisionMeshes, walls, filling, dryerShells } = useMemo(() => {
    const plant = gltf.scene.clone(true);
    const rotors: THREE.Mesh[] = [];
    const collisionMeshes: THREE.Object3D[] = [];
    const walls: THREE.Mesh[] = [];
    const filling: THREE.Mesh[] = [];
    const dryerShells: Array<{
      mesh: THREE.Mesh;
      origMat: THREE.Material | THREE.Material[];
      xrayMat: THREE.Material;
    }> = [];

    plant.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (!obj.name.startsWith("ground")) collisionMeshes.push(obj);
      obj.castShadow = !obj.name.startsWith("ground");
      obj.receiveShadow = true;
      if (obj.name.startsWith("rotor-") && obj.name.endsWith("_Cast")) rotors.push(obj);
      if (obj.name.startsWith("cutaway_")) walls.push(obj);
      if (obj.name.startsWith("inside_")) filling.push(obj);
      if (obj.name === "dryer_Z275" || obj.name === "dryer_Galvanized steel") {
        const baseMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        const xrayMat = baseMat.clone();
        xrayMat.transparent = true;
        xrayMat.opacity = 0.28;
        xrayMat.depthWrite = false;
        dryerShells.push({ mesh: obj, origMat: obj.material, xrayMat });
      }
    });
    return { plant, rotors, collisionMeshes, walls, filling, dryerShells };
  }, [gltf.scene]);

  useEffect(() => {
    onCollisionMeshes(collisionMeshes);
    onLoaded();
    return () => {
      onCollisionMeshes([]);
      dryerShells.forEach((d) => d.xrayMat.dispose());
    };
  }, [collisionMeshes, dryerShells, onCollisionMeshes, onLoaded]);

  const { invalidate } = useThree();

  useLayoutEffect(() => {
    walls.forEach((m) => {
      m.visible = !plantCutaway;
    });
    filling.forEach((m) => {
      m.visible = plantCutaway;
    });
    dryerShells.forEach((d) => {
      d.mesh.material = plantCutaway ? d.xrayMat : d.origMat;
      d.mesh.castShadow = !plantCutaway;
    });
    invalidate();
  }, [walls, filling, dryerShells, plantCutaway, invalidate]);

  useFrame((_, dt) => {
    if (!playing) return;
    for (const mesh of rotors) {
      if (mesh.name.includes("burner")) mesh.rotation.x += dt * 3.2;
      else mesh.rotation.z += dt * 3.8;
    }
    invalidate();
  });

  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    if (event.delta > 8) return;
    const name = event.object.name;
    if (
      name === "dryer_Cabinet" ||
      name === "dryer_Glazing" ||
      name === "dryer_Signal" ||
      name === "dryer_Run"
    ) {
      onInspect("CTRL-01");
      return;
    }
    const key =
      name.startsWith("dryer_logo") && event.point.x > 20
        ? "OUT-01"
        : MESH_TO_EQUIPMENT[name.split(/[_-]/)[0]];
    if (key) onInspect(key);
  }

  function handleDoubleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    const name = event.object.name;
    if (
      (name.startsWith("dryer") && event.point.x < 10) ||
      name.startsWith("rotor-")
    ) {
      onOpenDryerCutaway();
    }
  }

  return (
    <primitive
      object={plant}
      dispose={null}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
    />
  );
}

function SnapshotRegistrar() {
  const { gl, scene, camera } = useThree();
  const { registerSnapshotHandler, announce, language } = useAppState();

  useEffect(() => {
    registerSnapshotHandler(() => {
      gl.render(scene, camera);
      gl.domElement.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "perry-complex-3d.png";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        announce(TRANSLATIONS[language].snapshotSaved);
      }, "image/png");
    });
    return () => registerSnapshotHandler(null);
  }, [gl, scene, camera, registerSnapshotHandler, announce, language]);

  return null;
}

class SceneBoundary extends Component<
  { title: string; body: string; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="viewport-fallback">
          <h3>{this.props.title}</h3>
          <p>{this.props.body}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export function HybridPlantScene() {
  const {
    language,
    activeTab,
    selectedId,
    selectEquipment,
    qualityPref,
    plantViewRequest,
    siloCutaway,
    showPlantFlow,
    showPlantAirflow,
    plantPlaying,
    openDryerCutawayFromPlant,
    cyclePlaying,
    cycleProgress,
    cycleSpeed,
    disableCycleAutoCam,
    studioPlate,
  } = useAppState();

  const [pageHidden, setPageHidden] = useState(false);
  const [glbLoaded, setGlbLoaded] = useState(false);
  const dryerPinRef = useRef<HTMLButtonElement | null>(null);
  const collisionMeshesRef = useRef<THREE.Object3D[]>([]);
  const handleGlbLoaded = useCallback(() => setGlbLoaded(true), []);
  const registerCollisionMeshes = useCallback((meshes: THREE.Object3D[]) => {
    collisionMeshesRef.current.splice(0, collisionMeshesRef.current.length, ...meshes);
  }, []);

  useEffect(() => {
    const onVis = () => setPageHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const quality = useMemo(() => getQualityConfig(qualityPref), [qualityPref]);
  const t = TRANSLATIONS[language];
  const isCycle = activeTab === "cycle";
  const isAnimating = !pageHidden && (isCycle ? cyclePlaying : plantPlaying);

  if (activeTab === "angles" && studioPlate) {
    const base = import.meta.env.BASE_URL;
    return (
      <div className="studio-plate-stage">
        <div className="studio-plate-card">
          <img
            src={`${base}views/${studioPlate}-1728.webp`}
            srcSet={`${base}views/${studioPlate}-816.webp 816w, ${base}views/${studioPlate}-1168.webp 1168w, ${base}views/${studioPlate}-1728.webp 1728w`}
            sizes="(max-width: 960px) calc(100vw - 32px), 1200px"
            alt={t.angles[studioPlate].title}
            width={1728}
            height={1080}
            className="studio-plate-img"
          />
          <div className="studio-plate-actions">
            <strong>{t.angles[studioPlate].title}</strong>
            <a
              href={`${base}views/${studioPlate}.jpg`}
              download={`Perry-${studioPlate}-4K.jpg`}
              className="btn btn-primary studio-download-btn"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                style={{ marginRight: 6 }}
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              {t.anglesDownload4k}
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SceneBoundary title={t.webglFallbackTitle} body={t.webglFallbackBody}>
      <div className="viewport-container">
        {!glbLoaded && (
          <div className="glb-loading-pill" role="status" aria-live="polite">
            {t.loadingScene}
          </div>
        )}
        <Canvas
          frameloop={isAnimating ? "always" : "demand"}
          shadows="percentage"
          dpr={[1, Math.min(quality.maxDpr, 2)]}
          camera={{ position: STATIONS.aerial.eye, fov: 21, far: 1800, near: 0.085 }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 0.88;
          }}
          onPointerMissed={() => selectEquipment(null)}
        >
          <Suspense fallback={null}>
            <PlantGlbModel
              playing={isAnimating}
              plantCutaway={siloCutaway}
              onInspect={(id) => selectEquipment(id)}
              onOpenDryerCutaway={() => openDryerCutawayFromPlant("overview")}
              onLoaded={handleGlbLoaded}
              onCollisionMeshes={registerCollisionMeshes}
            />
            <OutdoorDryerXRayInterior
              visible={siloCutaway}
              onInspect={(id) => selectEquipment(id)}
            />
            <PlantLighting cutaway={siloCutaway} shadowMapSize={quality.shadowMapSize} />
            <PlantUnifiedFlows
              playing={isAnimating}
              showGrain={showPlantFlow}
              showAirflow={showPlantAirflow}
              cycleMode={isCycle}
              cycleProgress={cycleProgress}
              cycleSpeed={cycleSpeed}
              kernelBudget={quality.plantKernelCount}
            />
            <PlantCameraRig
              viewRequest={plantViewRequest}
              inspecting={Boolean(selectedId)}
              colliders={collisionMeshesRef.current}
              onUserOrbit={() => {
                if (isCycle) disableCycleAutoCam();
              }}
              onProjectDryerPin={(x, y, vis) => {
                const el = dryerPinRef.current;
                if (!el) return;
                if (vis && activeTab === "complex" && glbLoaded) {
                  el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
                  el.style.visibility = "visible";
                } else {
                  el.style.visibility = "hidden";
                }
              }}
            />
            <SnapshotRegistrar />
          </Suspense>
        </Canvas>

        {activeTab === "complex" && (
          <div className="cutaway-pins-layer">
            <button
              ref={dryerPinRef}
              type="button"
              className="floating-dryer-cta"
              style={{ visibility: "hidden" }}
              aria-label={t.floatingDryerPin}
              onClick={() => openDryerCutawayFromPlant("overview")}
            >
              <span className="floating-dryer-dot" aria-hidden="true" />
              <span>{t.floatingDryerPin}</span>
            </button>
          </div>
        )}
      </div>
    </SceneBoundary>
  );
}
