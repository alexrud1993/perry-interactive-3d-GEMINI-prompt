import * as THREE from 'three';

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

export interface MaterialLibrary {
  galvOuter: THREE.MeshStandardMaterial;
  galvPanel: THREE.MeshStandardMaterial;
  galvFrame: THREE.MeshStandardMaterial;
  galvDuct: THREE.MeshStandardMaterial;
  galvDuctTop: THREE.MeshStandardMaterial;
  galvInterior: THREE.MeshStandardMaterial;
  stainless: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  graphitePaint: THREE.MeshStandardMaterial;
  motorSlate: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  perryBlue: THREE.MeshStandardMaterial;
  aquaAccent: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  safetyRed: THREE.MeshStandardMaterial;
  grainBed: THREE.MeshStandardMaterial;
  grainMound: THREE.MeshStandardMaterial;
  grainKernel: THREE.MeshStandardMaterial;
  ductGlowWarm: THREE.MeshBasicMaterial;
  ductGlowCool: THREE.MeshBasicMaterial;
  nameplate: THREE.MeshStandardMaterial;
  plcScreen: THREE.MeshStandardMaterial;
  floorRoughness: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  grainMap: THREE.CanvasTexture;
  grainBump: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

/**
 * Tileable Voronoi-based crystalline galvanized zinc spangle PBR maps.
 */
function createGalvanizedTextures(size = 512, seed = 101) {
  const rng = mulberry32(seed);
  const cellCount = 260;
  const pts: Array<{ x: number; y: number; tone: number; rough: number }> = [];
  for (let i = 0; i < cellCount; i++) {
    pts.push({
      x: rng(),
      y: rng(),
      tone: 0.72 + rng() * 0.24,
      rough: 0.26 + rng() * 0.24,
    });
  }

  const { canvas: cMap, ctx: ctxMap } = makeCanvas(size, size);
  const { canvas: cRough, ctx: ctxRough } = makeCanvas(size, size);
  const { canvas: cBump, ctx: ctxBump } = makeCanvas(size, size);

  const imgMap = ctxMap.createImageData(size, size);
  const imgRough = ctxRough.createImageData(size, size);
  const imgBump = ctxBump.createImageData(size, size);

  // Spatial hash grid for fast toroidal Voronoi
  const gridN = 12;
  const grid: number[][] = Array.from({ length: gridN * gridN }, () => []);
  pts.forEach((p, idx) => {
    const gx = Math.min(gridN - 1, Math.floor(p.x * gridN));
    const gy = Math.min(gridN - 1, Math.floor(p.y * gridN));
    grid[gy * gridN + gx].push(idx);
  });

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const gy = Math.floor(v * gridN);
    // Subtle horizontal rolling-mill streak
    const roll = (Math.sin(v * Math.PI * 64) * 0.5 + 0.5) * 0.025;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const gx = Math.floor(u * gridN);

      let bestD = 99;
      let secondD = 99;
      let bestIdx = 0;

      for (let oy = -1; oy <= 1; oy++) {
        const ny = (gy + oy + gridN) % gridN;
        for (let ox = -1; ox <= 1; ox++) {
          const nx = (gx + ox + gridN) % gridN;
          const bucket = grid[ny * gridN + nx];
          for (let k = 0; k < bucket.length; k++) {
            const p = pts[bucket[k]];
            let dx = Math.abs(u - p.x);
            let dy = Math.abs(v - p.y);
            if (dx > 0.5) dx = 1 - dx;
            if (dy > 0.5) dy = 1 - dy;
            const d = dx * dx + dy * dy;
            if (d < bestD) {
              secondD = bestD;
              bestD = d;
              bestIdx = bucket[k];
            } else if (d < secondD) {
              secondD = d;
            }
          }
        }
      }

      const p = pts[bestIdx];
      const edge = Math.min(1, (Math.sqrt(secondD) - Math.sqrt(bestD)) * 55);
      const micro = (rng() - 0.5) * 0.028;
      const base = Math.max(0.55, Math.min(0.98, p.tone * (0.94 + edge * 0.06) + micro - roll));

      // Cool refined zinc-silver tint
      const r = Math.round(base * 224);
      const g = Math.round(base * 231);
      const b = Math.round(base * 239);

      const rv = Math.round(Math.max(0.18, Math.min(0.68, p.rough + (1 - edge) * 0.08 + micro)) * 255);
      const bv = Math.round(Math.max(0, Math.min(1, 0.5 + (p.tone - 0.84) * 1.1 - (1 - edge) * 0.14)) * 255);

      const i4 = (y * size + x) * 4;
      imgMap.data[i4] = r;
      imgMap.data[i4 + 1] = g;
      imgMap.data[i4 + 2] = b;
      imgMap.data[i4 + 3] = 255;

      imgRough.data[i4] = rv;
      imgRough.data[i4 + 1] = rv;
      imgRough.data[i4 + 2] = rv;
      imgRough.data[i4 + 3] = 255;

      imgBump.data[i4] = bv;
      imgBump.data[i4 + 1] = bv;
      imgBump.data[i4 + 2] = bv;
      imgBump.data[i4 + 3] = 255;
    }
  }

  ctxMap.putImageData(imgMap, 0, 0);
  ctxRough.putImageData(imgRough, 0, 0);
  ctxBump.putImageData(imgBump, 0, 0);

  const configure = (canvas: HTMLCanvasElement, isColor: boolean, repeat = 2) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = 8;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: configure(cMap, true, 2),
    roughnessMap: configure(cRough, false, 2),
    bumpMap: configure(cBump, false, 2),
  };
}

/**
 * Pressed horizontal stiffening-rib galvanized panel texture for outer casing.
 */
function createRibbedPanelTextures(size = 512) {
  const base = createGalvanizedTextures(size, 307);
  const { canvas: cBump, ctx: ctxB } = makeCanvas(size, size);
  ctxB.drawImage(base.bumpMap.image as HTMLCanvasElement, 0, 0);

  // Subtle horizontal pressed bead ribs
  const ribCount = 6;
  for (let i = 0; i < ribCount; i++) {
    const cy = ((i + 0.5) / ribCount) * size;
    const grad = ctxB.createLinearGradient(0, cy - 10, 0, cy + 10);
    grad.addColorStop(0, 'rgba(128,128,128,0)');
    grad.addColorStop(0.35, 'rgba(235,235,235,0.55)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.72)');
    grad.addColorStop(0.65, 'rgba(235,235,235,0.55)');
    grad.addColorStop(1, 'rgba(128,128,128,0)');
    ctxB.fillStyle = grad;
    ctxB.fillRect(0, cy - 10, size, 20);
  }

  // Subtle perimeter seam shadow on albedo
  const { canvas: cMap, ctx: ctxM } = makeCanvas(size, size);
  ctxM.drawImage(base.map.image as HTMLCanvasElement, 0, 0);
  ctxM.strokeStyle = 'rgba(70, 82, 96, 0.26)';
  ctxM.lineWidth = 4;
  ctxM.strokeRect(2, 2, size - 4, size - 4);

  // Subtle dark line along each rib + Perry outdoor X-creased diamond stiffening lines
  for (let i = 0; i < ribCount; i++) {
    const cy = ((i + 0.5) / ribCount) * size;
    ctxM.fillStyle = 'rgba(255,255,255,0.14)';
    ctxM.fillRect(0, cy - 4, size, 3);
    ctxM.fillStyle = 'rgba(65,78,92,0.14)';
    ctxM.fillRect(0, cy + 2, size, 3);
  }
  ctxM.strokeStyle = 'rgba(255,255,255,0.13)';
  ctxM.lineWidth = 2;
  ctxM.beginPath();
  ctxM.moveTo(8, 8);
  ctxM.lineTo(size - 8, size - 8);
  ctxM.moveTo(size - 8, 8);
  ctxM.lineTo(8, size - 8);
  ctxM.stroke();
  ctxB.strokeStyle = 'rgba(235,235,235,0.38)';
  ctxB.lineWidth = 3;
  ctxB.beginPath();
  ctxB.moveTo(8, 8);
  ctxB.lineTo(size - 8, size - 8);
  ctxB.moveTo(size - 8, 8);
  ctxB.lineTo(8, size - 8);
  ctxB.stroke();

  const map = new THREE.CanvasTexture(cMap);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 8;

  const roughnessMap = base.roughnessMap;
  base.map.dispose();
  base.bumpMap.dispose();

  return { map, roughnessMap, bumpMap };
}

/**
 * Fine directional brushed stainless steel map.
 */
function createBrushedMetalTexture(size = 256) {
  const rng = mulberry32(555);
  const { canvas, ctx } = makeCanvas(size, size);
  ctx.fillStyle = '#d4dbe2';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1800; i++) {
    const y = rng() * size;
    const x = rng() * size;
    const len = 30 + rng() * 140;
    const v = Math.round(185 + rng() * 55);
    ctx.fillStyle = `rgba(${v},${v + 3},${v + 6},${0.08 + rng() * 0.14})`;
    ctx.fillRect(x, y, len, 1);
    if (x + len > size) ctx.fillRect(0, y, x + len - size, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Rich tileable packed golden wheat/maize kernel PBR textures.
 */
function createGrainTextures(size = 512) {
  const rng = mulberry32(909);
  const { canvas: cMap, ctx: ctxM } = makeCanvas(size, size);
  const { canvas: cBump, ctx: ctxB } = makeCanvas(size, size);

  ctxM.fillStyle = '#9e6a1d';
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#383838';
  ctxB.fillRect(0, 0, size, size);

  const palette = [
    [224, 173, 72],
    [212, 156, 56],
    [235, 191, 92],
    [198, 140, 46],
    [219, 168, 65],
    [186, 128, 39],
    [240, 200, 108],
  ];

  const count = 2600;
  for (let i = 0; i < count; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rx = 5.5 + rng() * 4.5;
    const ry = 2.8 + rng() * 2.2;
    const rot = rng() * Math.PI;
    const col = palette[Math.floor(rng() * palette.length)];
    const shade = 0.86 + rng() * 0.24;

    const drawKernel = (ox: number, oy: number) => {
      // Albedo
      ctxM.save();
      ctxM.translate(ox, oy);
      ctxM.rotate(rot);

      // Soft crevice shadow
      ctxM.fillStyle = 'rgba(72, 42, 8, 0.45)';
      ctxM.beginPath();
      ctxM.ellipse(0.8, 1.1, rx + 0.6, ry + 0.5, 0, 0, Math.PI * 2);
      ctxM.fill();

      const grad = ctxM.createRadialGradient(-rx * 0.25, -ry * 0.3, 0.5, 0, 0, rx);
      grad.addColorStop(
        0,
        `rgb(${Math.min(255, Math.round(col[0] * shade * 1.12))},${Math.min(
          255,
          Math.round(col[1] * shade * 1.12),
        )},${Math.min(255, Math.round(col[2] * shade * 1.1))})`,
      );
      grad.addColorStop(
        1,
        `rgb(${Math.round(col[0] * shade * 0.72)},${Math.round(col[1] * shade * 0.68)},${Math.round(
          col[2] * shade * 0.62,
        )})`,
      );
      ctxM.fillStyle = grad;
      ctxM.beginPath();
      ctxM.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctxM.fill();

      // Subtle wheat crease
      ctxM.strokeStyle = 'rgba(110, 68, 16, 0.32)';
      ctxM.lineWidth = 0.75;
      ctxM.beginPath();
      ctxM.moveTo(-rx * 0.7, 0);
      ctxM.lineTo(rx * 0.7, 0);
      ctxM.stroke();
      ctxM.restore();

      // Bump
      ctxB.save();
      ctxB.translate(ox, oy);
      ctxB.rotate(rot);
      const bGrad = ctxB.createRadialGradient(-rx * 0.15, -ry * 0.15, 0.4, 0, 0, rx);
      bGrad.addColorStop(0, '#f2f2f2');
      bGrad.addColorStop(0.7, '#9a9a9a');
      bGrad.addColorStop(1, '#303030');
      ctxB.fillStyle = bGrad;
      ctxB.beginPath();
      ctxB.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctxB.fill();
      ctxB.restore();
    };

    // Wrap around edges for seamless tiling
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const px = x + ox * size;
        const py = y + oy * size;
        if (px > -16 && px < size + 16 && py > -16 && py < size + 16) {
          drawKernel(px, py);
        }
      }
    }
  }

  const map = new THREE.CanvasTexture(cMap);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.2, 5.2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bump = new THREE.CanvasTexture(cBump);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3.2, 5.2);
  bump.anisotropy = 8;

  return { map, bump };
}

/**
 * Clean studio floor micro-roughness map.
 */
function createFloorRoughnessTexture(size = 512) {
  const rng = mulberry32(42);
  const { canvas, ctx } = makeCanvas(size, size);
  ctx.fillStyle = '#a8a8a8';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 18 + rng() * 64;
    const v = Math.round(145 + rng() * 55);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${v},${v},${v},0.08)`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

/**
 * Soft elliptical contact-shadow decal beneath the dryer base.
 */
function createContactShadowTexture(size = 512) {
  const { canvas, ctx } = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
  g.addColorStop(0, 'rgba(18, 30, 44, 0.34)');
  g.addColorStop(0.45, 'rgba(18, 30, 44, 0.16)');
  g.addColorStop(0.78, 'rgba(18, 30, 44, 0.04)');
  g.addColorStop(1, 'rgba(18, 30, 44, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Canvas texture used for the dryer nameplate. */
function createNameplateTexture() {
  const { canvas, ctx } = makeCanvas(512, 160);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 160);

  // Border
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 148);

  // Perry emblem blocks (Yellow square, Red bar, Navy bar)
  ctx.fillStyle = '#facc15';
  ctx.fillRect(22, 22, 68, 56);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(22, 86, 68, 22);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(22, 116, 68, 22);

  // Wordmark
  ctx.fillStyle = '#1e3a8a';
  ctx.font = '800 58px "Inter", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('PERRY', 106, 54);

  // Engineering Excellence + Outdoor Savannah S-Series
  ctx.fillStyle = '#dc2626';
  ctx.font = '700 22px "Inter", Arial, sans-serif';
  ctx.fillText('ENGINEERING EXCELLENCE', 108, 98);
  ctx.fillStyle = '#1e3a8a';
  ctx.font = '700 20px monospace';
  ctx.fillText('SAVANNAH S-SERIES · OUTDOOR', 108, 127);

  // Corner mounting rivets
  ctx.fillStyle = '#64748b';
  for (const [rx, ry] of [
    [16, 16],
    [496, 16],
    [16, 144],
    [496, 144],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Clean minimal PLC HMI touchscreen texture.
 */
function createPlcScreenTexture() {
  const { canvas, ctx } = makeCanvas(256, 180);
  ctx.fillStyle = '#0c1b29';
  ctx.fillRect(0, 0, 256, 180);

  // Header strip
  ctx.fillStyle = '#12293d';
  ctx.fillRect(0, 0, 256, 26);
  ctx.fillStyle = '#22d3ee';
  ctx.font = '600 11px monospace';
  ctx.fillText('PERRY SAVANNAH PLC · NIR', 10, 17);
  ctx.fillStyle = '#34d399';
  ctx.beginPath();
  ctx.arc(236, 13, 4, 0, Math.PI * 2);
  ctx.fill();

  // Simple dryer mimic diagram
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 42, 66, 114);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.42)';
  ctx.fillRect(26, 56, 62, 66);
  ctx.fillStyle = 'rgba(34, 211, 238, 0.42)';
  ctx.fillRect(26, 122, 62, 32);

  // Readout bars
  const rows = [
    { label: 'HOT AIR', val: '110 C', col: '#fbbf24' },
    { label: 'COOL AIR', val: '22 C', col: '#22d3ee' },
    { label: 'OUTPUT', val: '20 t/h', col: '#e2e8f0' },
    { label: 'MOIST.', val: '13.0 %', col: '#34d399' },
  ];
  rows.forEach((r, i) => {
    const y = 50 + i * 28;
    ctx.fillStyle = '#132a3e';
    ctx.fillRect(108, y - 10, 132, 22);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 10px monospace';
    ctx.fillText(r.label, 114, y + 4);
    ctx.fillStyle = r.col;
    ctx.font = '600 11px monospace';
    ctx.fillText(r.val, 184, y + 4);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface BaseTextureBundle {
  galv: ReturnType<typeof createGalvanizedTextures>;
  ribbed: ReturnType<typeof createRibbedPanelTextures>;
  brushed: THREE.CanvasTexture;
  grain: ReturnType<typeof createGrainTextures>;
  floorRoughness: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  nameplateTex: THREE.CanvasTexture;
  plcTex: THREE.CanvasTexture;
}

const cachedBaseBySize = new Map<number, BaseTextureBundle>();

function getCachedBaseTextures(texSize: 256 | 512): BaseTextureBundle {
  const hit = cachedBaseBySize.get(texSize);
  if (hit) return hit;
  const bundle: BaseTextureBundle = {
    galv: createGalvanizedTextures(texSize, 101),
    ribbed: createRibbedPanelTextures(texSize),
    brushed: createBrushedMetalTexture(Math.min(256, texSize)),
    grain: createGrainTextures(texSize),
    floorRoughness: createFloorRoughnessTexture(texSize),
    contactShadow: createContactShadowTexture(texSize),
    nameplateTex: createNameplateTexture(),
    plcTex: createPlcScreenTexture(),
  };
  cachedBaseBySize.set(texSize, bundle);
  return bundle;
}

export function createMaterialLibrary(texSize: 256 | 512 = 512): MaterialLibrary {
  const {
    galv,
    ribbed,
    brushed,
    grain: baseGrain,
    floorRoughness,
    contactShadow,
    nameplateTex,
    plcTex,
  } = getCachedBaseTextures(texSize);

  // Clone scrolling grain maps per engine instance so offset animation stays isolated
  const grainMap = baseGrain.map.clone();
  grainMap.needsUpdate = true;
  const grainBump = baseGrain.bump.clone();
  grainBump.needsUpdate = true;
  const grain = { map: grainMap, bump: grainBump };

  // Separate clone for mound UV scale
  const grainMoundMap = grain.map.clone();
  grainMoundMap.repeat.set(2.8, 2.2);
  grainMoundMap.needsUpdate = true;
  const grainMoundBump = grain.bump.clone();
  grainMoundBump.repeat.set(2.8, 2.2);
  grainMoundBump.needsUpdate = true;

  const galvOuter = new THREE.MeshStandardMaterial({
    color: 0xd9e0e7,
    map: galv.map,
    roughnessMap: galv.roughnessMap,
    bumpMap: galv.bumpMap,
    bumpScale: 0.004,
    metalness: 0.84,
    roughness: 0.36,
    envMapIntensity: 1.15,
  });

  const galvPanel = new THREE.MeshStandardMaterial({
    color: 0xdce3ea,
    map: ribbed.map,
    roughnessMap: ribbed.roughnessMap,
    bumpMap: ribbed.bumpMap,
    bumpScale: 0.009,
    metalness: 0.82,
    roughness: 0.38,
    envMapIntensity: 1.12,
  });

  const galvFrame = new THREE.MeshStandardMaterial({
    color: 0xbac4ce,
    map: galv.map,
    roughnessMap: galv.roughnessMap,
    metalness: 0.86,
    roughness: 0.42,
    envMapIntensity: 1.05,
  });

  const galvDuct = new THREE.MeshStandardMaterial({
    color: 0xe2e8ee,
    map: galv.map,
    roughnessMap: galv.roughnessMap,
    bumpMap: galv.bumpMap,
    bumpScale: 0.003,
    metalness: 0.88,
    roughness: 0.28,
    envMapIntensity: 1.32,
  });

  const galvDuctTop = new THREE.MeshStandardMaterial({
    color: 0xd4dde6,
    map: brushed,
    metalness: 0.9,
    roughness: 0.25,
    envMapIntensity: 1.35,
  });

  const galvInterior = new THREE.MeshStandardMaterial({
    color: 0xb0bac5,
    map: galv.map,
    roughnessMap: galv.roughnessMap,
    metalness: 0.78,
    roughness: 0.46,
    envMapIntensity: 0.9,
  });

  const stainless = new THREE.MeshStandardMaterial({
    color: 0xe6ecf2,
    map: brushed,
    metalness: 0.92,
    roughness: 0.22,
    envMapIntensity: 1.38,
  });

  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x3b4652,
    metalness: 0.82,
    roughness: 0.42,
    envMapIntensity: 0.95,
  });

  const graphitePaint = new THREE.MeshStandardMaterial({
    color: 0x26323f,
    metalness: 0.35,
    roughness: 0.44,
    envMapIntensity: 0.9,
  });

  const motorSlate = new THREE.MeshStandardMaterial({
    color: 0x2b455a,
    metalness: 0.42,
    roughness: 0.38,
    envMapIntensity: 1.0,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: 0xc99d49,
    metalness: 0.9,
    roughness: 0.28,
    envMapIntensity: 1.25,
  });

  const perryBlue = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    metalness: 0.32,
    roughness: 0.34,
    envMapIntensity: 1.05,
  });

  const aquaAccent = new THREE.MeshStandardMaterial({
    color: 0x0ea5c6,
    metalness: 0.25,
    roughness: 0.32,
    emissive: new THREE.Color(0x06b6d4),
    emissiveIntensity: 0.18,
  });

  const rubber = new THREE.MeshStandardMaterial({
    color: 0x1c2228,
    metalness: 0.05,
    roughness: 0.82,
  });

  const safetyRed = new THREE.MeshStandardMaterial({
    color: 0xd9383a,
    metalness: 0.1,
    roughness: 0.35,
  });

  const grainBed = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: grain.map,
    bumpMap: grain.bump,
    bumpScale: 0.022,
    metalness: 0.04,
    roughness: 0.72,
    vertexColors: true,
    envMapIntensity: 0.55,
  });

  const grainMound = new THREE.MeshStandardMaterial({
    color: 0xf7dca0,
    map: grainMoundMap,
    bumpMap: grainMoundBump,
    bumpScale: 0.026,
    metalness: 0.04,
    roughness: 0.7,
    envMapIntensity: 0.6,
  });

  const grainKernel = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.06,
    roughness: 0.58,
    envMapIntensity: 0.65,
  });

  const ductGlowWarm = new THREE.MeshBasicMaterial({
    color: 0xffa33a,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const ductGlowCool = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const nameplate = new THREE.MeshStandardMaterial({
    map: nameplateTex,
    metalness: 0.45,
    roughness: 0.32,
    envMapIntensity: 0.9,
  });

  const plcScreen = new THREE.MeshStandardMaterial({
    map: plcTex,
    emissiveMap: plcTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.62,
    metalness: 0.1,
    roughness: 0.18,
  });

  const instanceTextures = [
    grain.map,
    grain.bump,
    grainMoundMap,
    grainMoundBump,
  ];

  const materials = [
    galvOuter,
    galvPanel,
    galvFrame,
    galvDuct,
    galvDuctTop,
    galvInterior,
    stainless,
    darkSteel,
    graphitePaint,
    motorSlate,
    brass,
    perryBlue,
    aquaAccent,
    rubber,
    safetyRed,
    grainBed,
    grainMound,
    grainKernel,
    ductGlowWarm,
    ductGlowCool,
    nameplate,
    plcScreen,
  ];

  return {
    galvOuter,
    galvPanel,
    galvFrame,
    galvDuct,
    galvDuctTop,
    galvInterior,
    stainless,
    darkSteel,
    graphitePaint,
    motorSlate,
    brass,
    perryBlue,
    aquaAccent,
    rubber,
    safetyRed,
    grainBed,
    grainMound,
    grainKernel,
    ductGlowWarm,
    ductGlowCool,
    nameplate,
    plcScreen,
    floorRoughness,
    contactShadow,
    grainMap: grain.map,
    grainBump: grain.bump,
    dispose: () => {
      instanceTextures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
