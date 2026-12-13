import * as THREE from 'three';
import { DIM, DUCT_TIERS } from './constants';
import type { MaterialLibrary } from './textures';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface GrainSystem {
  group: THREE.Group;
  update: (time: number, dt: number, running: boolean, visible: boolean) => void;
  dispose: () => void;
}

interface KernelData {
  kind: 'inlet' | 'column' | 'hopper' | 'conveyor';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  phase: number;
}

export function createGrainSystem(mats: MaterialLibrary, kernelScale = 1.0): GrainSystem {
  const group = new THREE.Group();
  group.name = 'GrainSystem';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const rng = mulberry32(2026);

  // -------------------------------------------------------------------------
  // 1. TOP BUFFER HEAPED GOLDEN GRAIN MOUND (y = 9.25 .. ~10.68)
  // -------------------------------------------------------------------------
  const moundW = DIM.colW - 0.12;
  const moundD = DIM.colD - 0.22; // slightly recessed from front glass
  const moundBaseH = 0.88;
  const moundGeo = track(new THREE.BoxGeometry(moundW, moundBaseH, moundD, 28, 8, 16));
  const mPos = moundGeo.attributes.position;
  for (let i = 0; i < mPos.count; i++) {
    const x = mPos.getX(i);
    const y = mPos.getY(i);
    const z = mPos.getZ(i);
    if (y > 0) {
      const t = y / (moundBaseH * 0.5); // 0..1 on upper half
      const dist = Math.hypot(x * 0.92, z * 0.85);
      // Natural ~27 deg angle-of-repose cone peaking beneath rotary spreader
      const cone = Math.max(-0.18, 0.62 - dist * 0.34);
      const ripple = Math.sin(x * 6.5) * Math.cos(z * 6.2) * 0.022 + Math.sin(dist * 9.0) * 0.012;
      mPos.setY(i, y + (cone + ripple) * t);
    }
  }
  moundGeo.computeVertexNormals();
  const moundMesh = new THREE.Mesh(moundGeo, mats.grainMound);
  moundMesh.position.set(0, DIM.colTopY + moundBaseH * 0.5 - 0.02, -0.04);
  moundMesh.castShadow = true;
  moundMesh.receiveShadow = true;
  group.add(moundMesh);

  // -------------------------------------------------------------------------
  // 2. MAIN COLUMN CUTAWAY GRAIN CORE (recessed cleanly behind front ducts)
  // -------------------------------------------------------------------------
  const coreW = DIM.colW - 0.12;
  const coreH = DIM.colH;
  const coreFrontZ = 0.48; // frontmost ducts sit at z = 0.64 & 0.80 -> crisp 3D relief!
  const coreBackZ = -DIM.colHalfD + 0.06;
  const coreD = coreFrontZ - coreBackZ;
  const coreGeo = track(new THREE.BoxGeometry(coreW, coreH, coreD, 24, 64, 4));

  // Vertex colors: warm rich moist honey-gold in drying zone -> slightly cooler crisp gold in cooling zone
  // plus subtle ambient-occlusion grooves directly behind each duct row
  const cPos = coreGeo.attributes.position;
  const colors = new Float32Array(cPos.count * 3);
  const colWarm = new THREE.Color('#f7c978');
  const colMid = new THREE.Color('#ecc06b');
  const colCool = new THREE.Color('#e2c992');
  const tmpCol = new THREE.Color();

  for (let i = 0; i < cPos.count; i++) {
    const lx = cPos.getX(i);
    const ly = cPos.getY(i);
    const lz = cPos.getZ(i);
    const worldY = DIM.colBottomY + coreH * 0.5 + ly;

    // Gentle organic front cutaway contour
    if (lz > coreD * 0.45) {
      const undul = Math.sin(lx * 3.8 + worldY * 2.1) * 0.025 + Math.cos(worldY * 5.2) * 0.015;
      cPos.setZ(i, lz + undul);
    }

    if (worldY >= DIM.coolTopY) {
      const t = (worldY - DIM.coolTopY) / DIM.dryH;
      tmpCol.copy(colMid).lerp(colWarm, t);
    } else {
      const t = (worldY - DIM.colBottomY) / DIM.coolH;
      tmpCol.copy(colCool).lerp(colMid, t * 0.65);
    }

    // Subtle shadow pocket behind each duct tier so galvanized ducts read with crisp depth
    let ao = 1.0;
    for (const tier of DUCT_TIERS) {
      const dy = Math.abs(worldY - (tier.y - 0.05));
      if (dy < 0.22) {
        ao = Math.min(ao, 0.72 + (dy / 0.22) * 0.28);
      }
    }
    // Slight edge shading near plenum walls
    const edgeX = Math.abs(lx) / (coreW * 0.5);
    ao *= 1.0 - Math.pow(edgeX, 4) * 0.18;

    colors[i * 3] = tmpCol.r * ao;
    colors[i * 3 + 1] = tmpCol.g * ao;
    colors[i * 3 + 2] = tmpCol.b * ao;
  }
  coreGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  coreGeo.computeVertexNormals();

  const coreMesh = new THREE.Mesh(coreGeo, mats.grainBed);
  coreMesh.position.set(0, DIM.colBottomY + coreH * 0.5, (coreFrontZ + coreBackZ) * 0.5);
  coreMesh.receiveShadow = true;
  group.add(coreMesh);

  // -------------------------------------------------------------------------
  // 3. DISCHARGE HOPPER GRAIN MASS (recessed wedge)
  // -------------------------------------------------------------------------
  const hopH = DIM.dischargeY - DIM.hopperBottomY - 0.08;
  const hopGeo = track(new THREE.BoxGeometry(DIM.colW - 0.28, hopH, 0.9, 10, 8, 4));
  const hPos = hopGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    const y = hPos.getY(i);
    const t = (y + hopH * 0.5) / hopH; // 0 bottom -> 1 top
    const zScale = THREE.MathUtils.lerp(0.28, 1.0, t);
    const xScale = THREE.MathUtils.lerp(0.92, 1.0, t);
    hPos.setX(i, hPos.getX(i) * xScale);
    hPos.setZ(i, hPos.getZ(i) * zScale - (1 - t) * 0.1);
  }
  hopGeo.computeVertexNormals();
  const hopMat = track(mats.grainMound.clone());
  hopMat.color = new THREE.Color('#e8cf96');
  const hopMesh = new THREE.Mesh(hopGeo, hopMat);
  hopMesh.position.set(0, DIM.hopperBottomY + hopH * 0.5 + 0.02, -0.22);
  hopMesh.receiveShadow = true;
  group.add(hopMesh);

  // -------------------------------------------------------------------------
  // 4. CONVEYOR BOTTOM GRAIN STREAM (scrolling rightward)
  // -------------------------------------------------------------------------
  const convGrainLen = 5.85;
  const convGrainMap = track(mats.grainMap.clone());
  convGrainMap.repeat.set(4.5, 0.5);
  convGrainMap.needsUpdate = true;
  const convGrainMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xebd29a,
      map: convGrainMap,
      bumpMap: mats.grainBump,
      bumpScale: 0.016,
      roughness: 0.72,
      metalness: 0.04,
    }),
  );
  const convGrainGeo = track(new THREE.BoxGeometry(convGrainLen, 0.095, DIM.conveyorW - 0.16, 24, 1, 2));
  const cgPos = convGrainGeo.attributes.position;
  for (let i = 0; i < cgPos.count; i++) {
    if (cgPos.getY(i) > 0) {
      cgPos.setY(i, cgPos.getY(i) + Math.sin(cgPos.getX(i) * 8.0) * 0.012);
    }
  }
  convGrainGeo.computeVertexNormals();
  const convGrain = new THREE.Mesh(convGrainGeo, convGrainMat);
  convGrain.position.set(1.15, DIM.conveyorY + 0.075, 0);
  group.add(convGrain);

  // -------------------------------------------------------------------------
  // 5. ANIMATED INSTANCED 3D GOLDEN GRAIN KERNELS (adaptive budget for iPad/Mobile)
  // -------------------------------------------------------------------------
  const clampedScale = Math.max(0.35, Math.min(1.0, kernelScale));
  const sizeBoost = clampedScale < 0.8 ? 1.14 : 1.0;
  const counts = {
    inlet: Math.max(48, Math.round(150 * clampedScale)),
    column: Math.max(420, Math.round(1450 * clampedScale)),
    hopper: Math.max(96, Math.round(300 * clampedScale)),
    conveyor: Math.max(110, Math.round(320 * clampedScale)),
  };
  const totalKernels = counts.inlet + counts.column + counts.hopper + counts.conveyor;

  // Slightly elongated oval wheat/maize kernel geometry
  const kernelGeo = track(new THREE.IcosahedronGeometry(0.028, 1));
  kernelGeo.scale(1.45, 0.85, 0.78);

  const kernelMesh = new THREE.InstancedMesh(kernelGeo, mats.grainKernel, totalKernels);
  kernelMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  kernelMesh.castShadow = false;
  kernelMesh.receiveShadow = true;

  const palette = [
    new THREE.Color('#e0ad48'),
    new THREE.Color('#d29934'),
    new THREE.Color('#ecc266'),
    new THREE.Color('#c78b2a'),
    new THREE.Color('#f0cb78'),
    new THREE.Color('#d9a440'),
  ];
  const coolPalette = [
    new THREE.Color('#e5c378'),
    new THREE.Color('#d9b465'),
    new THREE.Color('#ebd08c'),
  ];

  const kernels: KernelData[] = [];

  const spawnInlet = (): KernelData => {
    const a = rng() * Math.PI * 2;
    const r = 0.04 + rng() * 0.22;
    return {
      kind: 'inlet',
      x: Math.cos(a) * r,
      y: 10.55 + rng() * 0.85,
      z: Math.sin(a) * r,
      vx: Math.cos(a) * (0.25 + rng() * 0.45),
      vy: -(1.4 + rng() * 0.7),
      rx: rng() * Math.PI,
      ry: rng() * Math.PI,
      rz: rng() * Math.PI,
      scale: 0.85 + rng() * 0.45,
      phase: rng() * Math.PI * 2,
    };
  };

  const spawnColumn = (randomY = true): KernelData => ({
    kind: 'column',
    x: (rng() * 2 - 1) * (DIM.colHalfW - 0.12),
    y: randomY ? DIM.colBottomY + rng() * (DIM.colH + 0.65) : DIM.colTopY + 0.55 + rng() * 0.2,
    z: 0.49 + rng() * 0.49, // visible front cutaway layer around ducts
    vx: 0,
    vy: -(0.22 + rng() * 0.14),
    rx: rng() * Math.PI,
    ry: rng() * Math.PI,
    rz: rng() * Math.PI,
    scale: 0.82 + rng() * 0.48,
    phase: rng() * Math.PI * 2,
  });

  const spawnHopper = (randomY = true): KernelData => {
    const bay = Math.floor(rng() * 6);
    const bayW = (DIM.colW - 0.24) / 6;
    const bx = -DIM.colHalfW + 0.12 + (bay + 0.5) * bayW + (rng() - 0.5) * 0.22;
    const y = randomY ? DIM.hopperBottomY + rng() * (DIM.dischargeY - DIM.hopperBottomY) : DIM.dischargeY + 0.02;
    return {
      kind: 'hopper',
      x: bx,
      y,
      z: (rng() - 0.25) * 0.75,
      vx: (rng() - 0.5) * 0.08,
      vy: -(0.9 + rng() * 0.65),
      rx: rng() * Math.PI,
      ry: rng() * Math.PI,
      rz: rng() * Math.PI,
      scale: 0.85 + rng() * 0.4,
      phase: rng() * Math.PI * 2,
    };
  };

  const spawnConveyor = (randomX = true): KernelData => ({
    kind: 'conveyor',
    x: randomX ? -1.75 + rng() * 5.85 : -1.75 + rng() * 3.4,
    y: DIM.conveyorY + 0.09 + rng() * 0.075,
    z: (rng() - 0.5) * (DIM.conveyorW - 0.18),
    vx: 0.88 + rng() * 0.12,
    vy: 0,
    rx: rng() * Math.PI,
    ry: rng() * Math.PI,
    rz: rng() * Math.PI,
    scale: 0.85 + rng() * 0.42,
    phase: rng() * Math.PI * 2,
  });

  for (let i = 0; i < counts.inlet; i++) kernels.push(spawnInlet());
  for (let i = 0; i < counts.column; i++) kernels.push(spawnColumn(true));
  for (let i = 0; i < counts.hopper; i++) kernels.push(spawnHopper(true));
  for (let i = 0; i < counts.conveyor; i++) kernels.push(spawnConveyor(true));

  for (let i = 0; i < totalKernels; i++) {
    const k = kernels[i];
    const col =
      k.kind === 'conveyor' || k.kind === 'hopper'
        ? coolPalette[Math.floor(rng() * coolPalette.length)]
        : palette[Math.floor(rng() * palette.length)];
    kernelMesh.setColorAt(i, col);
  }
  if (kernelMesh.instanceColor) kernelMesh.instanceColor.needsUpdate = true;
  group.add(kernelMesh);

  const matArr = kernelMesh.instanceMatrix.array as Float32Array;

  const update = (time: number, dt: number, running: boolean, visible: boolean) => {
    group.visible = visible;
    if (!visible) return;

    const step = running ? Math.min(dt, 0.05) : 0;

    // Scroll packed grain bed texture downward smoothly
    if (running) {
      mats.grainMap.offset.y += step * 0.095;
      mats.grainBump.offset.y += step * 0.095;
      convGrainMap.offset.x -= step * 0.65;
    }

    // Shutter pulse speeds grain slightly when open
    const cycle = (time * 0.45) % 1;
    const shutterOpen = cycle > 0.12 && cycle < 0.56 ? 1.45 : 0.72;
    const tierCount = DUCT_TIERS.length;

    for (let i = 0; i < totalKernels; i++) {
      const k = kernels[i];
      if (step > 0) {
        if (k.kind === 'inlet') {
          k.y += k.vy * step;
          k.x += k.vx * step;
          k.z += Math.sin(k.phase) * 0.18 * step;
          k.rx += step * 4.2;
          k.ry += step * 3.1;
          const moundY = 10.62 - Math.hypot(k.x, k.z) * 0.34;
          if (k.y < moundY) {
            const nk = spawnInlet();
            nk.y = 11.22 + rng() * 0.25;
            kernels[i] = nk;
          }
        } else if (k.kind === 'column') {
          k.y += k.vy * shutterOpen * step;
          // O(1) bucketed check around nearest staggered inverted-conical duct tier
          let dz = 0;
          const approxTi = Math.round((k.y - 2.66) / 0.66);
          const tStart = Math.max(0, approxTi - 1);
          const tEnd = Math.min(tierCount - 1, approxTi + 1);
          for (let ti = tStart; ti <= tEnd; ti++) {
            const tier = DUCT_TIERS[ti];
            const dy = k.y - tier.y;
            if (Math.abs(dy) < 0.24) {
              const frontDuctZ = tier.isInlet ? 0.8 : 0.64;
              const diffZ = k.z - frontDuctZ;
              if (Math.abs(diffZ) < 0.2) {
                dz += (diffZ >= 0 ? 1 : -1) * 0.38 * (1 - Math.abs(dy) / 0.24);
              }
            }
          }
          k.z = THREE.MathUtils.clamp(k.z + dz * step, 0.48, 0.99);
          k.x += Math.sin(time * 1.1 + k.phase) * 0.015 * step;
          k.rx += step * 0.8;
          k.rz += step * 0.6;
          if (k.y < DIM.colBottomY + 0.04) {
            kernels[i] = spawnColumn(false);
          }
        } else if (k.kind === 'hopper') {
          k.y += k.vy * shutterOpen * step;
          const t = THREE.MathUtils.clamp(
            (k.y - DIM.hopperBottomY) / (DIM.dischargeY - DIM.hopperBottomY),
            0,
            1,
          );
          const maxZ = THREE.MathUtils.lerp(0.2, 0.85, t);
          k.z = THREE.MathUtils.clamp(k.z * 0.992, -maxZ, maxZ);
          k.x = THREE.MathUtils.clamp(k.x + k.vx * step, -1.7, 1.7);
          k.rx += step * 3.5;
          if (k.y < DIM.hopperBottomY + 0.02) {
            kernels[i] = spawnHopper(false);
          }
        } else {
          // Conveyor carry run -> drop into outlet spout at x ~ 4.07
          k.x += k.vx * step;
          if (k.x > DIM.conveyorEndX - 0.52) {
            k.y -= 1.8 * step;
          } else {
            k.y = DIM.conveyorY + 0.1 + Math.sin(time * 7 + k.phase) * 0.012;
          }
          k.ry += step * 2.2;
          if (k.y < 0.08 || k.x > DIM.conveyorEndX - 0.28) {
            kernels[i] = spawnConveyor(false);
          }
        }
      }

      // Direct 4x4 Euler XYZ matrix write (avoids Quaternion & Object3D allocations every frame)
      const cur = kernels[i];
      const s = cur.scale * sizeBoost;
      const cx = Math.cos(cur.rx);
      const sx = Math.sin(cur.rx);
      const cy = Math.cos(cur.ry);
      const sy = Math.sin(cur.ry);
      const cz = Math.cos(cur.rz);
      const sz = Math.sin(cur.rz);

      const ae = cx * cz;
      const af = cx * sz;
      const be = sx * cz;
      const bf = sx * sz;

      const o = i * 16;
      matArr[o] = cy * cz * s;
      matArr[o + 1] = (bf * sy + af) * s;
      matArr[o + 2] = (-ae * sy + bf) * s;
      matArr[o + 3] = 0;

      matArr[o + 4] = -cy * sz * s;
      matArr[o + 5] = (ae - bf * sy) * s;
      matArr[o + 6] = (af * sy + be) * s;
      matArr[o + 7] = 0;

      matArr[o + 8] = sy * s;
      matArr[o + 9] = -sx * cy * s;
      matArr[o + 10] = cx * cy * s;
      matArr[o + 11] = 0;

      matArr[o + 12] = cur.x;
      matArr[o + 13] = cur.y;
      matArr[o + 14] = cur.z;
      matArr[o + 15] = 1;
    }
    kernelMesh.instanceMatrix.needsUpdate = true;
  };

  // Initial instance placement
  update(0, 0, false, true);

  return {
    group,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
