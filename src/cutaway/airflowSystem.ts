import * as THREE from 'three';
import { DIM, DUCT_TIERS } from './constants';

export interface AirflowSystem {
  group: THREE.Group;
  update: (time: number, dt: number, running: boolean, visible: boolean, cutaway: number) => void;
  dispose: () => void;
}

interface StreamCurve {
  curve: THREE.CatmullRomCurve3;
  zone: 'drying' | 'cooling';
  speed: number;
  isExternal: boolean;
}

function createRibbonMaterial(
  zone: 'drying' | 'cooling',
  opacityScale: number,
  speed: number,
  phase: number,
  isExhaust = false,
): THREE.ShaderMaterial {
  const isWarm = zone === 'drying';
  const colorEdge = isWarm
    ? new THREE.Color(isExhaust ? '#c43e16' : '#c92a18')
    : new THREE.Color(isExhaust ? '#0891b2' : '#0284c7');
  const colorMid = isWarm
    ? new THREE.Color(isExhaust ? '#e86824' : '#f05418')
    : new THREE.Color(isExhaust ? '#22d3ee' : '#06c4e8');
  const colorCore = isWarm
    ? new THREE.Color(isExhaust ? '#ffd08a' : '#ffbd73')
    : new THREE.Color(isExhaust ? '#cffafe' : '#a8f6ff');

  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: phase },
      uSpeed: { value: speed },
      uOpacity: { value: opacityScale },
      uMaster: { value: 1.0 },
      uEdge: { value: colorEdge },
      uMid: { value: colorMid },
      uCore: { value: colorCore },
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
      uniform float uMaster;
      uniform vec3 uEdge;
      uniform vec3 uMid;
      uniform vec3 uCore;

      void main() {
        // vUv.x runs 0 -> 1 along curve length; vUv.y wraps around tube
        float along = vUv.x;
        float endFade = smoothstep(0.0, 0.14, along) * (1.0 - smoothstep(0.84, 1.0, along));

        // Soft cylindrical facing-ratio core (brightest down center, wispy at silhouette)
        float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
        float coreMask = pow(ndv, 0.75);

        // Dual-frequency scrolling directional pulses
        float flow1 = fract(along * 2.8 - uTime * uSpeed);
        float pulse1 = smoothstep(0.0, 0.25, flow1) * (1.0 - smoothstep(0.25, 0.78, flow1));

        float flow2 = fract(along * 5.2 - uTime * uSpeed * 1.35 + 0.4);
        float pulse2 = smoothstep(0.0, 0.2, flow2) * (1.0 - smoothstep(0.2, 0.55, flow2));

        float band = 0.34 + pulse1 * 0.52 + pulse2 * 0.28;

        vec3 col = mix(uEdge, uMid, coreMask * 0.85);
        col = mix(col, uCore * 1.25, pulse1 * coreMask * 0.72 + pulse2 * 0.22);

        float alpha = endFade * coreMask * band * uOpacity * uMaster;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
      }
    `,
  });
}

/**
 * Soft volumetric drifting airflow veil plane (gives UE5-style warm/cool zone atmosphere).
 */
function createVeilMaterial(zone: 'drying' | 'cooling', opacity: number, flowDirX = 1): THREE.ShaderMaterial {
  const isWarm = zone === 'drying';
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: opacity },
      uMaster: { value: 1.0 },
      uDir: { value: flowDirX },
      uColA: { value: new THREE.Color(isWarm ? '#ff9d2e' : '#06b6d4') },
      uColB: { value: new THREE.Color(isWarm ? '#ffd27d' : '#67e8f9') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uMaster;
      uniform float uDir;
      uniform vec3 uColA;
      uniform vec3 uColB;

      void main() {
        float ex = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
        float ey = smoothstep(0.0, 0.09, vUv.y) * (1.0 - smoothstep(0.91, 1.0, vUv.y));
        float t = uTime * 0.65 * uDir;
        float w1 = sin((vUv.x * 9.0 - t * 3.2) + sin(vUv.y * 11.0 + t) * 0.7) * 0.5 + 0.5;
        float w2 = cos((vUv.x * 15.0 - t * 4.6) - vUv.y * 7.0) * 0.5 + 0.5;
        float wisp = 0.45 + 0.35 * w1 + 0.2 * w2;
        // Slightly stronger intensity on inlet (left) side transitioning softly across
        float grad = mix(1.12, 0.72, vUv.x);
        vec3 col = mix(uColA, uColB, w1 * 0.65);
        float alpha = ex * ey * wisp * grad * uOpacity * uMaster;
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

export function createAirflowSystem(): AirflowSystem {
  const group = new THREE.Group();
  group.name = 'AirflowSystem';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const ribbonMats: Array<{ mat: THREE.ShaderMaterial; isExternal: boolean; phase: number }> = [];
  const veilMats: THREE.ShaderMaterial[] = [];
  const streams: StreamCurve[] = [];

  const addRibbon = (
    pts: Array<[number, number, number]>,
    zone: 'drying' | 'cooling',
    radius: number,
    opacity: number,
    speed: number,
    phase: number,
    isExhaust = false,
    isExternal = false,
    addParticles = true,
  ) => {
    const curve = new THREE.CatmullRomCurve3(
      pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
      false,
      'catmullrom',
      0.45,
    );
    const geo = track(new THREE.TubeGeometry(curve, 44, radius, 8, false));
    const mat = track(createRibbonMaterial(zone, opacity, speed, phase, isExhaust));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 6;
    group.add(mesh);
    ribbonMats.push({ mat, isExternal, phase });
    if (addParticles) {
      streams.push({ curve, zone, speed: speed * 0.55, isExternal });
    }
  };

  const addVeil = (
    w: number,
    h: number,
    pos: [number, number, number],
    zone: 'drying' | 'cooling',
    opacity: number,
  ) => {
    const geo = track(new THREE.PlaneGeometry(w, h));
    const mat = track(createVeilMaterial(zone, opacity, 1));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.renderOrder = 5;
    group.add(mesh);
    veilMats.push(mat);
  };

  // -------------------------------------------------------------------------
  // 1. SOFT VOLUMETRIC ZONE VEILS (70% Warm Amber / 30% Crisp Cyan)
  // -------------------------------------------------------------------------
  const dryMidY = DIM.coolTopY + DIM.dryH * 0.5;
  const coolMidY = DIM.colBottomY + DIM.coolH * 0.5;
  const leftMidX = (DIM.leftPlenumOuterX - DIM.colHalfW) * 0.5;
  const rightMidX = (DIM.rightPlenumOuterX + DIM.colHalfW) * 0.5;

  // Main column veils (layered in front of grain bed, wrapping softly around ducts)
  addVeil(DIM.colW - 0.14, DIM.dryH - 0.1, [0, dryMidY, 0.72], 'drying', 0.2);
  addVeil(DIM.colW - 0.14, DIM.dryH - 0.1, [0, dryMidY, 0.96], 'drying', 0.14);
  addVeil(DIM.colW - 0.14, DIM.coolH - 0.08, [0, coolMidY, 0.72], 'cooling', 0.24);
  addVeil(DIM.colW - 0.14, DIM.coolH - 0.08, [0, coolMidY, 0.96], 'cooling', 0.16);

  // Left inlet plenum veils (stronger warm/cool air density)
  addVeil(DIM.plenumW - 0.1, DIM.dryH - 0.1, [leftMidX, dryMidY, 0.55], 'drying', 0.34);
  addVeil(DIM.plenumW - 0.1, DIM.coolH - 0.08, [leftMidX, coolMidY, 0.55], 'cooling', 0.36);

  // Right exhaust plenum veils (slightly softer spent air)
  addVeil(DIM.plenumW - 0.1, DIM.dryH - 0.1, [rightMidX, dryMidY, 0.55], 'drying', 0.22);
  addVeil(DIM.plenumW - 0.1, DIM.coolH - 0.08, [rightMidX, coolMidY, 0.55], 'cooling', 0.24);

  // -------------------------------------------------------------------------
  // 2. HEAT CHAMBER -> HOT-AIR INLET PLENUM (WARM AMBER)
  // -------------------------------------------------------------------------
  const dryInletTiers = DUCT_TIERS.filter((t) => t.zone === 'drying' && t.isInlet);
  dryInletTiers.forEach((tier, idx) => {
    const startY = DIM.heatCenterY + (idx - 1) * 0.38;
    addRibbon(
      [
        [-4.05, startY, 0.12],
        [-3.3, startY + (tier.y - startY) * 0.25, 0.32],
        [-2.55, (startY + tier.y) * 0.5, 0.62],
        [-2.05, tier.y, 0.78],
      ],
      'drying',
      0.068,
      0.56,
      0.72,
      idx * 0.37,
      false,
      false,
    );
    // Secondary deeper plenum ribbon
    addRibbon(
      [
        [-3.95, startY, -0.18],
        [-3.15, startY + (tier.y - startY) * 0.3, 0.0],
        [-2.48, tier.y, 0.28],
        [-1.98, tier.y, 0.32],
      ],
      'drying',
      0.055,
      0.42,
      0.66,
      idx * 0.52 + 0.2,
      false,
      false,
    );
  });

  // -------------------------------------------------------------------------
  // 3. MIXED-FLOW DRYING ZONE RIBBONS (70% UPPER, WARM AMBER)
  // -------------------------------------------------------------------------
  const frontInZ = 0.88;
  const frontExZ = 0.76;
  const xSplits = [-1.18, -0.25, 0.68, 1.32];

  dryInletTiers.forEach((inTier, ti) => {
    const above = DUCT_TIERS.find((t) => t.index === inTier.index + 1);
    const below = DUCT_TIERS.find((t) => t.index === inTier.index - 1 && t.zone === 'drying');

    // Main horizontal feed streak running along inside/front of the inlet duct
    addRibbon(
      [
        [-2.05, inTier.y - 0.02, frontInZ],
        [-0.9, inTier.y - 0.03, frontInZ + 0.03],
        [0.45, inTier.y - 0.02, frontInZ + 0.02],
        [1.52, inTier.y, frontInZ - 0.02],
      ],
      'drying',
      0.042,
      0.46,
      0.78,
      ti * 0.41,
      false,
      false,
    );

    // Mixed-flow diagonal branches: exiting underside of inlet duct UP & DOWN through grain to adjacent exhaust ducts
    xSplits.forEach((xs, xi) => {
      if (above) {
        addRibbon(
          [
            [xs - 0.38, inTier.y - 0.08, frontInZ],
            [xs - 0.08, inTier.y - 0.14, frontInZ + 0.06],
            [xs + 0.14, (inTier.y + above.y) * 0.5, (frontInZ + frontExZ) * 0.5 + 0.08],
            [xs + 0.38, above.y - 0.1, frontExZ],
          ],
          'drying',
          0.038,
          0.52,
          0.86,
          ti * 0.3 + xi * 0.23,
          false,
          false,
        );
      }
      if (below) {
        addRibbon(
          [
            [xs - 0.32, inTier.y - 0.1, frontInZ],
            [xs, (inTier.y + below.y) * 0.5, (frontInZ + frontExZ) * 0.5 + 0.08],
            [xs + 0.34, below.y - 0.08, frontExZ],
          ],
          'drying',
          0.036,
          0.48,
          0.82,
          ti * 0.45 + xi * 0.31 + 0.5,
          false,
          false,
        );
      }
    });
  });

  // Exhaust duct collection ribbons -> Right Exhaust Plenum -> 2 Upper Axial Fans
  const dryExhaustTiers = DUCT_TIERS.filter((t) => t.zone === 'drying' && !t.isInlet);
  dryExhaustTiers.forEach((exTier, ei) => {
    const fan = exTier.y > 6.6 ? DIM.fans[0] : DIM.fans[1];
    addRibbon(
      [
        [-0.95, exTier.y - 0.02, frontExZ + 0.04],
        [0.65, exTier.y - 0.02, frontExZ + 0.04],
        [1.98, exTier.y, 0.62],
        [2.58, (exTier.y + fan.y) * 0.5, 0.34],
        [3.12, fan.y + (ei % 2 === 0 ? -0.16 : 0.16), 0.08],
      ],
      'drying',
      0.048,
      0.42,
      0.74,
      ei * 0.29,
      true,
      false,
    );
  });

  // -------------------------------------------------------------------------
  // 4. AMBIENT LOUVER INTAKE -> COOL-AIR PLENUM (CRISP CYAN-BLUE)
  // -------------------------------------------------------------------------
  const coolInletTiers = DUCT_TIERS.filter((t) => t.zone === 'cooling' && t.isInlet);
  const coolExhaustTier = DUCT_TIERS.find((t) => t.zone === 'cooling' && !t.isInlet)!;

  for (let i = 0; i < 3; i++) {
    const ly = 2.75 + i * 0.55;
    const targetY = i === 0 ? coolInletTiers[0].y : i === 2 ? coolInletTiers[1].y : 3.3;
    addRibbon(
      [
        [-4.18, ly - 0.12, 0.18 * (i - 1)],
        [-3.45, ly, 0.28],
        [-2.75, (ly + targetY) * 0.5, 0.58],
        [-2.02, targetY, 0.78],
      ],
      'cooling',
      0.06,
      0.56,
      0.78,
      i * 0.33,
      false,
      true, // starts outside louver
    );
  }

  // -------------------------------------------------------------------------
  // 5. MIXED-FLOW COOLING ZONE RIBBONS (30% LOWER, CRISP CYAN-BLUE)
  // -------------------------------------------------------------------------
  coolInletTiers.forEach((inTier, ti) => {
    addRibbon(
      [
        [-2.05, inTier.y - 0.02, frontInZ],
        [-0.85, inTier.y - 0.02, frontInZ + 0.04],
        [0.55, inTier.y - 0.02, frontInZ + 0.02],
        [1.52, inTier.y, frontInZ - 0.02],
      ],
      'cooling',
      0.044,
      0.52,
      0.84,
      ti * 0.48,
      false,
      false,
    );

    xSplits.forEach((xs, xi) => {
      addRibbon(
        [
          [xs - 0.36, inTier.y - 0.08, frontInZ],
          [xs, (inTier.y + coolExhaustTier.y) * 0.5, (frontInZ + frontExZ) * 0.5 + 0.09],
          [xs + 0.36, coolExhaustTier.y - 0.08, frontExZ],
        ],
        'cooling',
        0.04,
        0.58,
        0.92,
        ti * 0.35 + xi * 0.27,
        false,
        false,
      );
    });
  });

  // Cool exhaust collection -> Lower Axial Fan
  const coolFan = DIM.fans[2];
  for (const zOff of [0.06, -0.14]) {
    addRibbon(
      [
        [-1.05, coolExhaustTier.y - 0.02, frontExZ + zOff],
        [0.65, coolExhaustTier.y - 0.02, frontExZ + zOff],
        [1.98, coolExhaustTier.y, 0.56 + zOff],
        [2.62, coolFan.y, 0.25 + zOff * 0.5],
        [3.12, coolFan.y, zOff * 0.3],
      ],
      'cooling',
      0.05,
      0.48,
      0.82,
      zOff > 0 ? 0.1 : 0.6,
      true,
      false,
    );
  }

  // -------------------------------------------------------------------------
  // 6. EXTERNAL AXIAL FAN EXHAUST PLUMES (+X)
  // -------------------------------------------------------------------------
  DIM.fans.forEach((fan, fi) => {
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + fi * 0.5;
      const r0 = fan.r * 0.42;
      const r1 = fan.r * 0.85;
      addRibbon(
        [
          [DIM.rightPlenumOuterX + 0.88, fan.y + Math.cos(a) * r0, Math.sin(a) * r0],
          [DIM.rightPlenumOuterX + 1.55, fan.y + Math.cos(a + 0.35) * (r0 * 1.35), Math.sin(a + 0.35) * (r0 * 1.35)],
          [DIM.rightPlenumOuterX + 2.45, fan.y + Math.cos(a + 0.7) * r1 + (fan.zone === 'drying' ? 0.22 : 0.04), Math.sin(a + 0.7) * r1],
        ],
        fan.zone,
        0.052,
        0.34,
        0.95,
        k * 0.25 + fi * 0.4,
        true,
        true,
      );
    }
  });

  // -------------------------------------------------------------------------
  // 7. ANIMATED DIRECTIONAL STREAMLINE PARTICLES (MICRO-STREAKS)
  // -------------------------------------------------------------------------
  const streaksPerCurve = 6;
  const totalStreaks = streams.length * streaksPerCurve;
  const streakGeo = track(new THREE.ConeGeometry(0.022, 0.16, 6));
  streakGeo.rotateX(Math.PI / 2); // point along +Z for lookAt

  const streakMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
  );
  const streakMesh = new THREE.InstancedMesh(streakGeo, streakMat, totalStreaks);
  streakMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  streakMesh.renderOrder = 7;

  const warmCol = new THREE.Color('#ffcb6b');
  const coolCol = new THREE.Color('#67f0ff');
  const streakOffsets = new Float32Array(totalStreaks);
  for (let i = 0; i < streams.length; i++) {
    const col = streams[i].zone === 'drying' ? warmCol : coolCol;
    for (let j = 0; j < streaksPerCurve; j++) {
      const idx = i * streaksPerCurve + j;
      streakOffsets[idx] = j / streaksPerCurve + ((i * 0.173) % 0.16);
      streakMesh.setColorAt(idx, col);
    }
  }
  if (streakMesh.instanceColor) streakMesh.instanceColor.needsUpdate = true;
  group.add(streakMesh);

  const dummy = new THREE.Object3D();
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  let animTime = 0;

  const update = (_time: number, dt: number, running: boolean, visible: boolean, cutaway: number) => {
    group.visible = visible;
    if (!visible) return;

    if (running) animTime += Math.min(dt, 0.05);

    const interiorFade = THREE.MathUtils.smoothstep(cutaway, 0.08, 0.42);

    for (const rm of ribbonMats) {
      rm.mat.uniforms.uTime.value = animTime + rm.phase;
      rm.mat.uniforms.uMaster.value = rm.isExternal ? 0.85 : interiorFade;
    }
    for (const vm of veilMats) {
      vm.uniforms.uTime.value = animTime;
      vm.uniforms.uMaster.value = interiorFade;
    }

    streakMat.opacity = 0.72 * Math.max(0.25, interiorFade);

    let idx = 0;
    for (let i = 0; i < streams.length; i++) {
      const s = streams[i];
      const show = s.isExternal || interiorFade > 0.05;
      for (let j = 0; j < streaksPerCurve; j++) {
        if (!show) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          streakMesh.setMatrixAt(idx++, dummy.matrix);
          continue;
        }
        const u = (streakOffsets[idx] + animTime * s.speed) % 1;
        s.curve.getPointAt(u, pt);
        s.curve.getTangentAt(u, tan);
        const fade = Math.sin(u * Math.PI);
        dummy.position.copy(pt);
        lookTarget.copy(pt).add(tan);
        dummy.lookAt(lookTarget);
        const sc = (0.55 + fade * 0.65) * (s.isExternal ? 1.0 : interiorFade);
        dummy.scale.set(sc, sc, sc * 1.15);
        dummy.updateMatrix();
        streakMesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    streakMesh.instanceMatrix.needsUpdate = true;
  };

  update(0, 0, false, true, 0.78);

  return {
    group,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
