import * as THREE from 'three';

/**
 * Evaluates a point on the inverted-conical / pointed-arch hood cross-section.
 * s in [0, 1] runs from left bottom lip (-w/2, -h*0.42) up to the crisp pitched peak (0, +h*0.58)
 * and down to the right bottom lip (+w/2, -h*0.42).
 */
export function ductProfilePoint(s: number, w: number, h: number): [number, number] {
  const halfW = w * 0.5;
  const bottomY = -h * 0.42;
  const skirtY = -h * 0.16;
  const peakY = h * 0.58;

  if (s <= 0.14) {
    // Left short slightly-flared vertical skirt (prevents grain bridging)
    const t = s / 0.14;
    const z = -halfW * (1.0 - t * 0.04);
    const y = bottomY + (skirtY - bottomY) * t;
    return [z, y];
  } else if (s <= 0.5) {
    // Left pitched conical slope with subtle convex arch toward peak
    const t = (s - 0.14) / 0.36;
    const z = -halfW * 0.96 * Math.pow(1 - t, 0.92);
    const y = skirtY + (peakY - skirtY) * Math.pow(t, 0.88);
    return [z, y];
  } else if (s <= 0.86) {
    // Right pitched conical slope
    const t = (s - 0.5) / 0.36;
    const z = halfW * 0.96 * Math.pow(t, 0.92);
    const y = peakY - (peakY - skirtY) * Math.pow(t, 1.12);
    return [z, y];
  } else {
    // Right short vertical skirt
    const t = (s - 0.86) / 0.14;
    const z = halfW * (0.96 + t * 0.04);
    const y = skirtY + (bottomY - skirtY) * t;
    return [z, y];
  }
}

/**
 * Symmetric exact profile helper (avoids tiny asymmetry in exponent).
 */
function symmetricProfile(s: number, w: number, h: number): [number, number] {
  if (s <= 0.5) {
    return ductProfilePoint(s, w, h);
  }
  const [z, y] = ductProfilePoint(1 - s, w, h);
  return [-z, y];
}

/**
 * Builds a precision double-walled, open-bottom tapered inverted-conical air duct.
 * Origin x=0 is the wide open plenum mouth; x=length is the slim closed conical end.
 * Uses unshared sharp-edge faces on rims/caps for crisp industrial specular highlights.
 */
export function createTaperedDuctGeometry(
  length: number,
  wideW: number,
  wideH: number,
  narrowW: number,
  narrowH: number,
  wallT: number,
): THREE.BufferGeometry {
  const segS = 18; // profile subdivisions for silky inverted-conical hood shading
  const segX = 12; // lengthwise subdivisions

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushQuad = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
    ua: [number, number],
    ub: [number, number],
    uc: [number, number],
    ud: [number, number],
  ) => {
    const base = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    uvs.push(...ua, ...ub, ...uc, ...ud);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  const sample = (ix: number, is: number, inset: number): [number, number, number] => {
    const tx = ix / segX;
    // Slight smooth taper keeping center ridge gently dropping from wide mouth to narrow tip
    const w = THREE.MathUtils.lerp(wideW, narrowW, tx) - inset * 2;
    const h = THREE.MathUtils.lerp(wideH, narrowH, tx) - inset * 1.4;
    const [z, y] = symmetricProfile(is / segS, Math.max(0.02, w), Math.max(0.02, h));
    // Keep top ridge slightly aligned and bottom sloping upward softly for sleek conical look
    const yShift = (wideH - THREE.MathUtils.lerp(wideH, narrowH, tx)) * 0.08 - inset * 0.35;
    return [tx * length, y + yShift, z];
  };

  // Smooth outer shell (shared vertices inside grid for silky metallic shading across conical hood)
  const buildSmoothShell = (inset: number, flip: boolean) => {
    const base = positions.length / 3;
    for (let ix = 0; ix <= segX; ix++) {
      const tx = ix / segX;
      for (let is = 0; is <= segS; is++) {
        const ts = is / segS;
        const p = sample(ix, is, inset);
        positions.push(p[0], p[1], p[2]);
        uvs.push(tx * 2.4, ts * 0.9);
      }
    }
    const stride = segS + 1;
    for (let ix = 0; ix < segX; ix++) {
      for (let is = 0; is < segS; is++) {
        const i00 = base + ix * stride + is;
        const i10 = base + (ix + 1) * stride + is;
        const i11 = base + (ix + 1) * stride + (is + 1);
        const i01 = base + ix * stride + (is + 1);
        if (!flip) {
          indices.push(i00, i01, i11, i00, i11, i10);
        } else {
          indices.push(i00, i11, i01, i00, i10, i11);
        }
      }
    }
  };

  // Outer & inner surfaces
  buildSmoothShell(0, false);
  buildSmoothShell(wallT, true);

  // Open mouth rim at x = 0 (sharp edges)
  for (let is = 0; is < segS; is++) {
    const o0 = sample(0, is, 0);
    const o1 = sample(0, is + 1, 0);
    const n1 = sample(0, is + 1, wallT);
    const n0 = sample(0, is, wallT);
    pushQuad(o0, n0, n1, o1, [0, 0], [0, 1], [1, 1], [1, 0]);
  }

  // Left & right bottom lip edges along length
  for (let ix = 0; ix < segX; ix++) {
    // Left lip (is = 0)
    const lo0 = sample(ix, 0, 0);
    const lo1 = sample(ix + 1, 0, 0);
    const ln1 = sample(ix + 1, 0, wallT);
    const ln0 = sample(ix, 0, wallT);
    pushQuad(lo0, lo1, ln1, ln0, [0, 0], [1, 0], [1, 1], [0, 1]);

    // Right lip (is = segS)
    const ro0 = sample(ix, segS, 0);
    const ro1 = sample(ix + 1, segS, 0);
    const rn1 = sample(ix + 1, segS, wallT);
    const rn0 = sample(ix, segS, wallT);
    pushQuad(ro0, rn0, rn1, ro1, [0, 0], [0, 1], [1, 1], [1, 0]);
  }

  // Closed conical end-cap at x = length
  const tipCenter: [number, number, number] = [length + 0.045, 0.02, 0];
  for (let is = 0; is < segS; is++) {
    const p0 = sample(segX, is, 0);
    const p1 = sample(segX, is + 1, 0);
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...tipCenter);
    uvs.push(0, 0, 1, 0, 0.5, 1);
    indices.push(base, base + 1, base + 2);
  }
  // Bottom closure triangle of end cap
  {
    const pL = sample(segX, 0, 0);
    const pR = sample(segX, segS, 0);
    const base = positions.length / 3;
    positions.push(...pR, ...pL, ...tipCenter);
    uvs.push(0, 0, 1, 0, 0.5, 1);
    indices.push(base, base + 1, base + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a 2D Path matching the inverted-conical duct mouth opening (for punching holes in plenum walls).
 */
export function createDuctHolePath(
  cz: number,
  cy: number,
  w: number,
  h: number,
): THREE.Path {
  const path = new THREE.Path();
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const [z, y] = symmetricProfile(i / steps, w, h);
    const px = cz + z;
    const py = cy + y;
    if (i === 0) path.moveTo(px, py);
    else path.lineTo(px, py);
  }
  path.closePath();
  return path;
}

/**
 * Builds an extruded plenum divider sheet (tube-sheet) lying in the YZ plane,
 * with crisp inverted-conical holes for each active duct opening.
 */
export function createPlenumDividerGeometry(
  depthZ: number,
  bottomY: number,
  topY: number,
  thickness: number,
  holes: Array<{ z: number; y: number; w: number; h: number }>,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hz = depthZ * 0.5;
  shape.moveTo(-hz, bottomY);
  shape.lineTo(hz, bottomY);
  shape.lineTo(hz, topY);
  shape.lineTo(-hz, topY);
  shape.closePath();

  for (const hole of holes) {
    // Keep holes cleanly inside the plate bounds
    if (
      hole.z - hole.w * 0.5 > -hz + 0.03 &&
      hole.z + hole.w * 0.5 < hz - 0.03 &&
      hole.y - hole.h * 0.45 > bottomY + 0.03 &&
      hole.y + hole.h * 0.6 < topY - 0.03
    ) {
      shape.holes.push(createDuctHolePath(hole.z, hole.y, hole.w * 0.92, hole.h * 0.92));
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 8,
  });
  // Rotate -90 deg around Y so shape X -> +world Z, shape Y -> +world Y, extrude Z -> world X centered
  geo.translate(0, 0, -thickness * 0.5);
  geo.rotateY(-Math.PI / 2);

  // Normalize UVs to world meters so galvanized texture tiles cleanly
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, pos.getZ(i) * 0.45, pos.getY(i) * 0.45);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Small collar flange surrounding the open mouth of a duct on the plenum wall.
 */
export function createDuctFlangeGeometry(w: number, h: number): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const [z, y] = symmetricProfile(i / steps, w + 0.065, h + 0.065);
    if (i === 0) outer.moveTo(z, y - 0.01);
    else outer.lineTo(z, y);
  }
  outer.closePath();
  outer.holes.push(createDuctHolePath(0, 0, w * 0.96, h * 0.96));

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  geo.rotateY(Math.PI / 2);
  return geo;
}

/**
 * Twisted airfoil blade for the side axial exhaust fans.
 */
export function createAirfoilBladeGeometry(innerR: number, outerR: number): THREE.BufferGeometry {
  const segR = 8;
  const segC = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let ir = 0; ir <= segR; ir++) {
    const tr = ir / segR;
    const r = THREE.MathUtils.lerp(innerR, outerR, tr);
    const chord = THREE.MathUtils.lerp(0.16, 0.24, Math.sin(tr * Math.PI * 0.85 + 0.2)) * (outerR / 0.62);
    const pitch = THREE.MathUtils.lerp(0.62, 0.34, tr); // realistic twist toward tip
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    for (let ic = 0; ic <= segC; ic++) {
      const tc = ic / segC;
      const c = (tc - 0.45) * chord;
      const camber = Math.sin(tc * Math.PI) * 0.018;
      // Local blade extends along +Y, chord in XZ
      const x = c * sinP + camber * cosP;
      const z = c * cosP - camber * sinP;
      positions.push(x, r, z);
      uvs.push(tc, tr);
    }
  }

  const stride = segC + 1;
  for (let ir = 0; ir < segR; ir++) {
    for (let ic = 0; ic < segC; ic++) {
      const a = ir * stride + ic;
      const b = (ir + 1) * stride + ic;
      const c = (ir + 1) * stride + (ic + 1);
      const d = ir * stride + (ic + 1);
      indices.push(a, b, c, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a structural tapered rectangular frustum shell (open top & bottom) for hoppers & transitions.
 */
export function createTaperedChuteGeometry(
  topW: number,
  topD: number,
  botW: number,
  botD: number,
  height: number,
  omitFront = false,
): THREE.BufferGeometry {
  const thw = topW / 2;
  const thd = topD / 2;
  const bhw = botW / 2;
  const bhd = botD / 2;
  const y1 = height / 2;
  const y0 = -height / 2;

  const tFL: [number, number, number] = [-thw, y1, thd];
  const tFR: [number, number, number] = [thw, y1, thd];
  const tBR: [number, number, number] = [thw, y1, -thd];
  const tBL: [number, number, number] = [-thw, y1, -thd];

  const bFL: [number, number, number] = [-bhw, y0, bhd];
  const bFR: [number, number, number] = [bhw, y0, bhd];
  const bBR: [number, number, number] = [bhw, y0, -bhd];
  const bBL: [number, number, number] = [-bhw, y0, -bhd];

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const addFace = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
  ) => {
    const base = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  if (!omitFront) addFace(bFL, bFR, tFR, tFL);
  addFace(bFR, bBR, tBR, tFR);
  addFace(bBR, bBL, tBL, tBR);
  addFace(bBL, bFL, tFL, tBL);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a crisp structural I-beam along the Y axis centered at origin.
 */
export function createIBeam(
  width: number,
  depth: number,
  length: number,
  flangeT: number,
  webT: number,
  material: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const fGeo = new THREE.BoxGeometry(width, length, flangeT);
  const wGeo = new THREE.BoxGeometry(webT, length, depth - flangeT * 2);

  const f1 = new THREE.Mesh(fGeo, material);
  f1.position.z = depth / 2 - flangeT / 2;
  f1.castShadow = true;
  f1.receiveShadow = true;

  const f2 = new THREE.Mesh(fGeo, material);
  f2.position.z = -depth / 2 + flangeT / 2;
  f2.castShadow = true;
  f2.receiveShadow = true;

  const web = new THREE.Mesh(wGeo, material);
  web.castShadow = true;
  web.receiveShadow = true;

  g.add(f1, f2, web);
  return g;
}

/**
 * Helper to create a single instanced ring of hex bolt heads around an axis.
 */
export function createBoltRing(
  radius: number,
  count: number,
  boltRadius: number,
  boltLen: number,
  material: THREE.Material,
  axis: 'x' | 'y' | 'z' = 'x',
): THREE.InstancedMesh {
  const geo = new THREE.CylinderGeometry(boltRadius, boltRadius, boltLen, 6);
  const mesh = new THREE.InstancedMesh(geo, material, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    if (axis === 'x') {
      dummy.position.set(0, Math.cos(a) * radius, Math.sin(a) * radius);
      dummy.rotation.set(0, 0, Math.PI / 2);
    } else if (axis === 'y') {
      dummy.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
      dummy.rotation.set(0, 0, 0);
    } else {
      dummy.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      dummy.rotation.set(Math.PI / 2, 0, 0);
    }
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}
