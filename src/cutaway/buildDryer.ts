import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DIM, DUCT_TIERS } from './constants';
import type { MaterialLibrary } from './textures';
import {
  createAirfoilBladeGeometry,
  createBoltRing,
  createDuctFlangeGeometry,
  createIBeam,
  createPlenumDividerGeometry,
  createTaperedChuteGeometry,
  createTaperedDuctGeometry,
} from './geometryHelpers';

export interface CutawayPanel {
  group: THREE.Group;
  steelGroup: THREE.Group;
  glassMesh: THREE.Mesh;
  edgeLines: THREE.LineSegments;
  steelMats: THREE.MeshStandardMaterial[];
  glassMat: THREE.MeshPhysicalMaterial;
  edgeMat: THREE.LineBasicMaterial;
  closedPos: THREE.Vector3;
  openOffset: THREE.Vector3;
  closedRot: THREE.Euler;
  openRot: THREE.Euler;
  delay: number;
}

export interface DryerAssembly {
  root: THREE.Group;
  update: (time: number, dt: number, cutaway: number, running: boolean, airflowOn: boolean) => void;
  dispose: () => void;
}

function setShadow(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function buildDryerAssembly(mats: MaterialLibrary): DryerAssembly {
  const root = new THREE.Group();
  root.name = 'PerryS610Dryer';

  const ownedMaterials: THREE.Material[] = [];
  const ownedGeometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };

  // Animated component handles
  const fanRotors: Array<{ group: THREE.Group; speed: number }> = [];
  const shutterPlates: THREE.Mesh[] = [];
  const meteringRollers: THREE.Mesh[] = [];
  let pistonRod: THREE.Mesh | null = null;
  let shutterLinkBar: THREE.Mesh | null = null;
  let spreaderCone: THREE.Group | null = null;
  const conveyorFlights: THREE.InstancedMesh[] = [];
  let flightMesh: THREE.InstancedMesh | null = null;
  let chainMesh: THREE.InstancedMesh | null = null;
  const sprockets: THREE.Object3D[] = [];
  const flameUniforms: Array<{ uTime: { value: number }; uIntensity: { value: number } }> = [];
  const ductGlowMeshes: Array<{ mesh: THREE.Mesh; zone: 'drying' | 'cooling' }> = [];
  const cutawayPanels: CutawayPanel[] = [];

  // Shared double-sided galvanized material for thin hopper/chute shells
  const galvDouble = trackMat(mats.galvOuter.clone());
  galvDouble.side = THREE.DoubleSide;

  // =========================================================================
  // 1. STRUCTURAL BASE FRAME & LEGS (y = 0 .. 2.25)
  // =========================================================================
  const baseGroup = new THREE.Group();
  root.add(baseGroup);

  const legPositions: Array<[number, number]> = [
    [-DIM.colHalfW, -DIM.colHalfD],
    [0, -DIM.colHalfD],
    [DIM.colHalfW, -DIM.colHalfD],
    [-DIM.colHalfW, DIM.colHalfD],
    [DIM.colHalfW, DIM.colHalfD],
    [DIM.leftPlenumOuterX, -DIM.colHalfD],
    [DIM.leftPlenumOuterX, DIM.colHalfD],
    [DIM.rightPlenumOuterX, -DIM.colHalfD],
    [DIM.rightPlenumOuterX, DIM.colHalfD],
  ];

  const legH = DIM.colBottomY;
  const basePlateGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.032, 0.32));
  const anchorBoltGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.055, 6));

  for (const [lx, lz] of legPositions) {
    const isOuter = Math.abs(lx) > 2.2;
    const w = isOuter ? 0.14 : 0.17;
    const col = createIBeam(w, w, legH, 0.022, 0.018, mats.galvFrame);
    col.position.set(lx, legH / 2, lz);
    baseGroup.add(col);

    const plate = new THREE.Mesh(basePlateGeo, mats.darkSteel);
    plate.position.set(lx, 0.016, lz);
    plate.castShadow = true;
    plate.receiveShadow = true;
    baseGroup.add(plate);

    // 4 anchor bolts per baseplate
    for (const [bx, bz] of [
      [-0.11, -0.11],
      [0.11, -0.11],
      [-0.11, 0.11],
      [0.11, 0.11],
    ]) {
      const bolt = new THREE.Mesh(anchorBoltGeo, mats.stainless);
      bolt.position.set(lx + bx, 0.04, lz + bz);
      baseGroup.add(bolt);
    }
  }

  // Horizontal perimeter ring beams at y = frameTopY and y = colBottomY
  const totalW = DIM.rightPlenumOuterX - DIM.leftPlenumOuterX;
  for (const by of [DIM.frameTopY, DIM.colBottomY - 0.06]) {
    const beamH = by === DIM.frameTopY ? 0.14 : 0.16;
    // Front & rear X beams
    for (const bz of [-DIM.colHalfD, DIM.colHalfD]) {
      const b = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(totalW + 0.18, beamH, 0.12)), mats.galvFrame);
      b.position.set(0, by, bz);
      b.castShadow = true;
      b.receiveShadow = true;
      baseGroup.add(b);
    }
    // Side & interior Z beams
    for (const bx of [DIM.leftPlenumOuterX, -DIM.colHalfW, DIM.colHalfW, DIM.rightPlenumOuterX]) {
      const b = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, beamH, DIM.colD + 0.12)), mats.galvFrame);
      b.position.set(bx, by, 0);
      b.castShadow = true;
      b.receiveShadow = true;
      baseGroup.add(b);
    }
  }

  // Diagonal bracing struts on rear and outer sides (leaves front clear for cutaway)
  const addBrace = (p1: THREE.Vector3, p2: THREE.Vector3, r = 0.028) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const g = trackGeo(new THREE.CylinderGeometry(r, r, len, 8));
    const m = new THREE.Mesh(g, mats.galvFrame);
    m.position.copy(p1).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true;
    baseGroup.add(m);
  };
  addBrace(new THREE.Vector3(-DIM.colHalfW, 0.1, -DIM.colHalfD), new THREE.Vector3(0, DIM.frameTopY, -DIM.colHalfD));
  addBrace(new THREE.Vector3(0, 0.1, -DIM.colHalfD), new THREE.Vector3(DIM.colHalfW, DIM.frameTopY, -DIM.colHalfD));
  addBrace(new THREE.Vector3(DIM.leftPlenumOuterX, 0.1, -DIM.colHalfD), new THREE.Vector3(DIM.leftPlenumOuterX, DIM.frameTopY, DIM.colHalfD));
  addBrace(new THREE.Vector3(DIM.rightPlenumOuterX, 0.1, -DIM.colHalfD), new THREE.Vector3(DIM.rightPlenumOuterX, DIM.frameTopY, DIM.colHalfD));

  // =========================================================================
  // 2. CHAIN-AND-FLIGHT DISCHARGE CONVEYOR (y = 0.42 .. 0.88)
  // =========================================================================
  const convGroup = new THREE.Group();
  root.add(convGroup);

  const convLen = DIM.conveyorEndX - DIM.conveyorStartX;
  const convCenterX = (DIM.conveyorStartX + DIM.conveyorEndX) * 0.5;
  const convMidY = DIM.conveyorY + DIM.conveyorH * 0.5;
  const convW = DIM.conveyorW;
  const convH = DIM.conveyorH;
  const wallT = 0.032;

  // Bottom floor plate
  const cBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(convLen, wallT, convW)), mats.galvOuter);
  cBot.position.set(convCenterX, DIM.conveyorY, 0);
  convGroup.add(cBot);

  // Rear vertical wall
  const cRear = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(convLen, convH, wallT)), mats.galvOuter);
  cRear.position.set(convCenterX, convMidY, -convW / 2 + wallT / 2);
  convGroup.add(cRear);

  // Top cover segments (open beneath discharge hopper x: -1.85..+1.85)
  const leftCoverLen = -1.82 - DIM.conveyorStartX;
  const cTopL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leftCoverLen, wallT, convW)), mats.galvOuter);
  cTopL.position.set(DIM.conveyorStartX + leftCoverLen / 2, DIM.conveyorY + convH, 0);
  convGroup.add(cTopL);

  const rightCoverLen = DIM.conveyorEndX - 1.82;
  const cTopR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rightCoverLen, wallT, convW)), mats.galvOuter);
  cTopR.position.set(1.82 + rightCoverLen / 2, DIM.conveyorY + convH, 0);
  convGroup.add(cTopR);

  // Front top & bottom slim flange rails (leaving window open when front cover opens)
  for (const ry of [DIM.conveyorY + 0.02, DIM.conveyorY + convH - 0.02]) {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(convLen, 0.04, 0.035)), mats.galvFrame);
    rail.position.set(convCenterX, ry, convW / 2 - 0.015);
    convGroup.add(rail);
  }

  // End plates (tail & head housings)
  for (const ex of [DIM.conveyorStartX, DIM.conveyorEndX]) {
    const endCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, convH + 0.04, convW + 0.04)), mats.galvFrame);
    endCap.position.set(ex, convMidY, 0);
    convGroup.add(endCap);
  }

  // Internal mid-rail guide separating return chain (top) and carry chain (bottom)
  const midRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(convLen - 0.55, 0.018, convW * 0.65)), mats.darkSteel);
  midRail.position.set(convCenterX, convMidY, 0);
  convGroup.add(midRail);

  // Tail & Head Sprockets + shafts (rotating sub-group keeps bearing blocks stationary)
  const buildSprocket = (x: number) => {
    const sg = new THREE.Group();
    sg.position.set(x, convMidY, 0);
    const spin = new THREE.Group();
    const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, convW + 0.16, 16)), mats.stainless);
    shaft.rotation.x = Math.PI / 2;
    spin.add(shaft);

    for (const sz of [-0.14, 0.14]) {
      const wheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.032, 16)), mats.darkSteel);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.z = sz;
      spin.add(wheel);

      const teeth = createBoltRing(0.158, 12, 0.018, 0.036, mats.stainless, 'z');
      teeth.position.z = sz;
      spin.add(teeth);
    }
    sg.add(spin);
    // Stationary bearing pillow blocks
    for (const sz of [-convW / 2 - 0.035, convW / 2 + 0.035]) {
      const block = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.13, 0.13, 0.06, 2, 0.015)), mats.graphitePaint);
      block.position.z = sz;
      sg.add(block);
    }
    convGroup.add(sg);
    sprockets.push(spin);
  };
  buildSprocket(DIM.conveyorStartX + 0.22);
  buildSprocket(DIM.conveyorEndX - 0.22);

  // Head geared electric drive motor (+X end, mounted on rear side so front stays clear)
  const motorGroup = new THREE.Group();
  motorGroup.position.set(DIM.conveyorEndX - 0.22, convMidY, -convW / 2 - 0.26);
  const gearbox = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.26, 0.28, 0.2, 3, 0.03)), mats.graphitePaint);
  gearbox.position.z = 0.08;
  motorGroup.add(gearbox);

  const motorBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.145, 0.145, 0.36, 20)), mats.motorSlate);
  motorBody.rotation.x = Math.PI / 2;
  motorBody.position.z = -0.16;
  motorGroup.add(motorBody);

  // Cooling fins on motor
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.014, 0.025, 0.28)), mats.motorSlate);
    fin.position.set(Math.cos(a) * 0.15, Math.sin(a) * 0.15, -0.16);
    fin.rotation.z = a;
    motorGroup.add(fin);
  }
  const motorBox = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.12, 0.09, 0.12, 2, 0.012)), mats.graphitePaint);
  motorBox.position.set(0, 0.17, -0.14);
  motorGroup.add(motorBox);
  convGroup.add(motorGroup);

  // Discharge outlet spout under head end (+X) + outdoor dry-grain elevator boot pit box
  const spout = new THREE.Mesh(
    trackGeo(createTaperedChuteGeometry(0.42, 0.42, 0.26, 0.26, 0.32, false)),
    galvDouble,
  );
  spout.position.set(DIM.conveyorEndX - 0.48, DIM.conveyorY - 0.16, 0);
  convGroup.add(spout);

  const bootPit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.14, 0.68)),
    mats.perryBlue,
  );
  bootPit.position.set(DIM.conveyorEndX - 0.48, 0.07, 0);
  convGroup.add(bootPit);

  // Conveyor support legs down to studio floor
  for (const sx of [DIM.conveyorStartX + 0.3, -0.8, 0.8, 2.35, DIM.conveyorEndX - 0.95]) {
    for (const sz of [-convW / 2 + 0.03, convW / 2 - 0.03]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, DIM.conveyorY, 0.06)), mats.galvFrame);
      leg.position.set(sx, DIM.conveyorY / 2, sz);
      convGroup.add(leg);
    }
    const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.024, convW + 0.08)), mats.darkSteel);
    foot.position.set(sx, 0.012, 0);
    convGroup.add(foot);
  }

  // Animated instanced conveyor flights (paddles) + chain links
  const flightCount = 34;
  const flightGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.085, convW - 0.12));
  flightMesh = new THREE.InstancedMesh(flightGeo, mats.stainless, flightCount);
  flightMesh.castShadow = true;
  convGroup.add(flightMesh);
  conveyorFlights.push(flightMesh);

  const chainCount = 68;
  const chainGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.026, 0.024));
  chainMesh = new THREE.InstancedMesh(chainGeo, mats.darkSteel, chainCount * 2);
  convGroup.add(chainMesh);

  setShadow(convGroup, true, true);

  // =========================================================================
  // 3. DISCHARGE HOPPER & PNEUMATIC SHUTTER MECHANISM (y = 0.88 .. 2.25)
  // =========================================================================
  const dischargeGroup = new THREE.Group();
  root.add(dischargeGroup);

  const hopperH = DIM.dischargeY - DIM.hopperBottomY;
  const hopperGeo = trackGeo(
    createTaperedChuteGeometry(DIM.colW, DIM.colD, 3.55, convW - 0.04, hopperH, true),
  );
  const hopper = new THREE.Mesh(hopperGeo, galvDouble);
  hopper.position.set(0, DIM.hopperBottomY + hopperH / 2, 0);
  hopper.castShadow = true;
  hopper.receiveShadow = true;
  dischargeGroup.add(hopper);

  // Internal hopper angled divider ridges (creates 3 crisp funnel bays)
  for (const bx of [-0.62, 0.62]) {
    const div = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, hopperH * 0.85, 0.52)), mats.galvInterior);
    div.position.set(bx, DIM.hopperBottomY + hopperH * 0.48, -0.05);
    dischargeGroup.add(div);
  }

  // Shutter housing collar band (y = 2.02 .. 2.25)
  const collarH = DIM.colBottomY - DIM.dischargeY;
  const collarRear = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.colW + 0.06, collarH, 0.04)), mats.galvFrame);
  collarRear.position.set(0, DIM.dischargeY + collarH / 2, -DIM.colHalfD);
  dischargeGroup.add(collarRear);
  for (const sx of [-DIM.colHalfW, DIM.colHalfW]) {
    const cs = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, collarH, DIM.colD)), mats.galvFrame);
    cs.position.set(sx, DIM.dischargeY + collarH / 2, 0);
    dischargeGroup.add(cs);
  }

  // 6 angled fixed discharge troughs + reciprocating shutter slide plates + fluted metering rollers
  const bayCount = 6;
  const bayW = (DIM.colW - 0.24) / bayCount;
  const ridgeShape = new THREE.Shape();
  ridgeShape.moveTo(-bayW * 0.24, -0.06);
  ridgeShape.lineTo(bayW * 0.24, -0.06);
  ridgeShape.lineTo(0, 0.09);
  ridgeShape.closePath();
  const ridgeDepth = DIM.colD - 0.16;
  const ridgeGeo = trackGeo(new THREE.ExtrudeGeometry(ridgeShape, { depth: ridgeDepth, bevelEnabled: false }));
  ridgeGeo.translate(0, 0, -ridgeDepth / 2);

  for (let i = 0; i < bayCount; i++) {
    const bx = -DIM.colHalfW + 0.12 + (i + 0.5) * bayW;

    // Fixed inverted-V triangular saddle deflector ridge above each shutter slot
    const ridge = new THREE.Mesh(ridgeGeo, mats.galvDuct);
    ridge.position.set(bx, DIM.colBottomY - 0.04, 0);
    ridge.castShadow = true;
    dischargeGroup.add(ridge);

    // Reciprocating stainless shutter slide plate
    const plate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bayW * 0.72, 0.022, DIM.colD - 0.16)),
      mats.stainless,
    );
    plate.position.set(bx, DIM.dischargeY + 0.09, 0);
    plate.userData.baseX = bx;
    plate.castShadow = true;
    dischargeGroup.add(plate);
    shutterPlates.push(plate);

    // Fluted metering roller directly beneath each shutter slot
    const roller = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.058, 0.058, DIM.colD - 0.18, 10)),
      mats.darkSteel,
    );
    roller.rotation.x = Math.PI / 2;
    roller.position.set(bx, DIM.dischargeY - 0.03, 0);
    dischargeGroup.add(roller);
    meteringRollers.push(roller);
  }

  // Front shutter linkage tie-bar + pneumatic actuator cylinder (right side)
  shutterLinkBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(DIM.colW + 0.35, 0.042, 0.042)),
    mats.stainless,
  );
  shutterLinkBar.position.set(0.14, DIM.dischargeY + 0.09, DIM.colHalfD - 0.06);
  dischargeGroup.add(shutterLinkBar);

  // Pneumatic actuator cylinder assembly on right front corner
  const actGroup = new THREE.Group();
  actGroup.position.set(DIM.colHalfW + 0.56, DIM.dischargeY + 0.09, DIM.colHalfD - 0.06);
  const cylBarrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.48, 20)),
    mats.stainless,
  );
  cylBarrel.rotation.z = Math.PI / 2;
  actGroup.add(cylBarrel);

  for (const cx of [-0.24, 0.24]) {
    const cap = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.055, 0.16, 0.16, 2, 0.015)), mats.graphitePaint);
    cap.position.x = cx;
    actGroup.add(cap);
    const fitting = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 8)), mats.brass);
    fitting.position.set(cx, 0.095, 0);
    actGroup.add(fitting);
  }
  // Aqua pneumatic airline tube
  const airlineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, 0.12, 0),
    new THREE.Vector3(-0.18, 0.22, 0.05),
    new THREE.Vector3(0.18, 0.22, 0.05),
    new THREE.Vector3(0.24, 0.12, 0),
  ]);
  const airline = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(airlineCurve, 16, 0.012, 8, false)), mats.aquaAccent);
  actGroup.add(airline);

  pistonRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 14)), mats.stainless);
  pistonRod.rotation.z = Math.PI / 2;
  pistonRod.position.x = -0.34;
  actGroup.add(pistonRod);
  dischargeGroup.add(actGroup);

  // =========================================================================
  // 4. MAIN GRAIN COLUMN & 10 TIERS OF INVERTED-CONICAL TAPERED DUCTS
  // =========================================================================
  const colGroup = new THREE.Group();
  root.add(colGroup);

  // Rear galvanized wall (full column + buffer height)
  const rearH = DIM.bufferTopY - DIM.colBottomY;
  const rearWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(DIM.colW + 0.08, rearH, DIM.sheetT)),
    mats.galvPanel,
  );
  rearWall.position.set(0, DIM.colBottomY + rearH / 2, -DIM.colHalfD);
  rearWall.castShadow = true;
  rearWall.receiveShadow = true;
  colGroup.add(rearWall);

  // Left & Right Plenum Divider Tube-Sheets with punched inverted-conical duct holes!
  const leftHoles = DUCT_TIERS.filter((t) => t.isInlet).flatMap((t) =>
    t.zPositions.map((z) => ({ z, y: t.y, w: DIM.ductWideW, h: DIM.ductWideH })),
  );
  const rightHoles = DUCT_TIERS.filter((t) => !t.isInlet).flatMap((t) =>
    t.zPositions.map((z) => ({ z, y: t.y, w: DIM.ductWideW, h: DIM.ductWideH })),
  );

  const leftDividerGeo = trackGeo(
    createPlenumDividerGeometry(DIM.colD, DIM.colBottomY, DIM.colTopY, DIM.sheetT, leftHoles),
  );
  const leftDivider = new THREE.Mesh(leftDividerGeo, mats.galvInterior);
  leftDivider.position.x = -DIM.colHalfW;
  leftDivider.castShadow = true;
  leftDivider.receiveShadow = true;
  colGroup.add(leftDivider);

  const rightDividerGeo = trackGeo(
    createPlenumDividerGeometry(DIM.colD, DIM.colBottomY, DIM.colTopY, DIM.sheetT, rightHoles),
  );
  const rightDivider = new THREE.Mesh(rightDividerGeo, mats.galvInterior);
  rightDivider.position.x = DIM.colHalfW;
  rightDivider.castShadow = true;
  rightDivider.receiveShadow = true;
  colGroup.add(rightDivider);

  // Inverted-conical tapered galvanized air ducts (40 total)
  const ductLen = DIM.colW - DIM.ductInset;
  const ductGeo = trackGeo(
    createTaperedDuctGeometry(
      ductLen,
      DIM.ductWideW,
      DIM.ductWideH,
      DIM.ductNarrowW,
      DIM.ductNarrowH,
      DIM.ductWallT,
    ),
  );
  const flangeGeo = trackGeo(createDuctFlangeGeometry(DIM.ductWideW, DIM.ductWideH));
  const glowCardGeo = trackGeo(new THREE.PlaneGeometry(DIM.ductWideW * 0.72, DIM.ductWideH * 0.62));
  glowCardGeo.rotateY(Math.PI / 2);

  for (const tier of DUCT_TIERS) {
    const isTopRow = tier.index === DUCT_TIERS.length - 1;
    const ductMat = isTopRow ? mats.galvDuctTop : mats.galvDuct;
    for (const z of tier.zPositions) {
      const duct = new THREE.Mesh(ductGeo, ductMat);
      if (tier.isInlet) {
        // Wide open mouth at left divider (-colHalfW), tapering to closed tip near right
        duct.position.set(-DIM.colHalfW + DIM.sheetT * 0.35, tier.y, z);
      } else {
        // Wide open mouth at right divider (+colHalfW), tapering to closed tip near left
        duct.rotation.y = Math.PI;
        duct.position.set(DIM.colHalfW - DIM.sheetT * 0.35, tier.y, z);
      }
      duct.castShadow = true;
      duct.receiveShadow = true;
      colGroup.add(duct);

      // Bolted flange collar flush on the plenum side of the divider wall
      const flange = new THREE.Mesh(flangeGeo, mats.galvFrame);
      flange.position.set(
        tier.isInlet
          ? -DIM.colHalfW - DIM.sheetT * 0.5 - 0.021
          : DIM.colHalfW + DIM.sheetT * 0.5 - 0.001,
        tier.y,
        z,
      );
      colGroup.add(flange);

      // Subtle glowing inner-mouth card at inlet ducts to reinforce warm/cool air entry
      if (tier.isInlet) {
        const gMat = tier.zone === 'drying' ? mats.ductGlowWarm : mats.ductGlowCool;
        const gMesh = new THREE.Mesh(glowCardGeo, gMat);
        gMesh.position.set(-DIM.colHalfW + 0.08, tier.y + 0.02, z);
        colGroup.add(gMesh);
        ductGlowMeshes.push({ mesh: gMesh, zone: tier.zone });
      }
    }
  }

  // Subtle crisp 70/30 zone-split datum markers & hairline vertical zone strips on front column posts
  const amberStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.2,
    }),
  );
  for (const sx of [-DIM.colHalfW, DIM.colHalfW]) {
    const marker = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.115, 0.038, 0.115)), mats.aquaAccent);
    marker.position.set(sx, DIM.coolTopY, DIM.colHalfD + 0.01);
    colGroup.add(marker);

    // Sleek recessed hairline amber (70% drying) & cyan (30% cooling) zone bars
    const dryStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.016, DIM.dryH - 0.14, 0.014)), amberStripMat);
    dryStrip.position.set(sx, DIM.coolTopY + DIM.dryH * 0.5, DIM.colHalfD + 0.048);
    colGroup.add(dryStrip);

    const coolStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.016, DIM.coolH - 0.14, 0.014)), mats.aquaAccent);
    coolStrip.position.set(sx, DIM.colBottomY + DIM.coolH * 0.5, DIM.colHalfD + 0.048);
    colGroup.add(coolStrip);
  }

  // Corner vertical structural angle posts & horizontal modular flange ribs (rear & sides)
  const postXs = [DIM.leftPlenumOuterX, -DIM.colHalfW, DIM.colHalfW, DIM.rightPlenumOuterX];
  for (const px of postXs) {
    const isInner = Math.abs(px) < 2.2;
    const topY = isInner ? DIM.bufferTopY : DIM.plenumTopY;
    const h = topY - DIM.colBottomY;
    for (const pz of [-DIM.colHalfD, DIM.colHalfD]) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, h, 0.09)), mats.galvFrame);
      post.position.set(px, DIM.colBottomY + h / 2, pz);
      post.castShadow = true;
      post.receiveShadow = true;
      colGroup.add(post);
    }
  }

  // Horizontal flange ribs on rear face (authentic modular bolted Perry sections)
  for (const ry of [3.3, 4.35, 5.58, 6.8, 8.02, 9.25, 10.15, DIM.bufferTopY]) {
    const w = ry > 9.35 ? DIM.colW + 0.14 : totalW + 0.14;
    const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.06, 0.075)), mats.galvFrame);
    rib.position.set(0, ry, -DIM.colHalfD - 0.035);
    colGroup.add(rib);
  }

  // =========================================================================
  // 5. TOP BUFFER SECTION & PITCHED ROOF (y = 9.25 .. 11.55)
  // =========================================================================
  const bufGroup = new THREE.Group();
  root.add(bufGroup);

  const bufH = DIM.bufferTopY - DIM.colTopY;
  for (const sx of [-DIM.colHalfW, DIM.colHalfW]) {
    const sideWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.sheetT, bufH, DIM.colD)), mats.galvPanel);
    sideWall.position.set(sx, DIM.colTopY + bufH / 2, 0);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    bufGroup.add(sideWall);
  }

  // Dual-slope pitched galvanized roof with standing seams
  const roofRise = DIM.roofPeakY - DIM.bufferTopY;
  const roofHalfSpan = DIM.colHalfW + 0.16;
  const roofSlopeLen = Math.hypot(roofHalfSpan, roofRise);
  const roofAngle = Math.atan2(roofRise, roofHalfSpan);

  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(roofSlopeLen, 0.055, DIM.colD + 0.3)),
      mats.galvOuter,
    );
    slope.position.set(side * (roofHalfSpan / 2), DIM.bufferTopY + roofRise / 2, 0);
    slope.rotation.z = -side * roofAngle;
    slope.castShadow = true;
    slope.receiveShadow = true;
    bufGroup.add(slope);

    // Standing seams along Z
    for (let i = -3; i <= 3; i++) {
      const seam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(roofSlopeLen, 0.038, 0.024)), mats.galvFrame);
      seam.position.set(side * (roofHalfSpan / 2), DIM.bufferTopY + roofRise / 2 + 0.032, i * 0.34);
      seam.rotation.z = -side * roofAngle;
      bufGroup.add(seam);
    }
  }

  // Roof ridge cap
  const ridgeCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.08, DIM.colD + 0.34)), mats.galvFrame);
  ridgeCap.position.set(0, DIM.roofPeakY + 0.02, 0);
  bufGroup.add(ridgeCap);

  // Rear gable triangle
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-DIM.colHalfW, 0);
  gableShape.lineTo(DIM.colHalfW, 0);
  gableShape.lineTo(0, roofRise);
  gableShape.closePath();
  const gableGeo = trackGeo(new THREE.ExtrudeGeometry(gableShape, { depth: 0.05, bevelEnabled: false }));
  const rearGable = new THREE.Mesh(gableGeo, mats.galvOuter);
  rearGable.position.set(0, DIM.bufferTopY, -DIM.colHalfD - 0.025);
  bufGroup.add(rearGable);

  // Central wet-grain inlet spout + flanged collar + internal rotary spreader cone
  const spoutCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.42, 0.08, 24)), mats.galvFrame);
  spoutCollar.position.set(0, DIM.roofPeakY + 0.06, 0);
  bufGroup.add(spoutCollar);

  const inletPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.72, 24)), mats.stainless);
  inletPipe.position.set(0, DIM.roofPeakY + 0.42, 0);
  inletPipe.castShadow = true;
  bufGroup.add(inletPipe);

  const inletFlange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 24)), mats.galvFrame);
  inletFlange.position.set(0, DIM.roofPeakY + 0.78, 0);
  bufGroup.add(inletFlange);
  const inletBolts = createBoltRing(0.32, 10, 0.012, 0.06, mats.stainless, 'y');
  inletBolts.position.set(0, DIM.roofPeakY + 0.78, 0);
  bufGroup.add(inletBolts);

  // Outdoor complex tie-in: angled galvanized gravity chute from wet-grain bucket elevator head
  const elevFeedDir = new THREE.Vector3(-2.6, 2.35, -0.55);
  const elevFeedLen = elevFeedDir.length();
  const elevChute = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.24, elevFeedLen, 18)),
    mats.galvOuter,
  );
  elevChute.position.set(elevFeedDir.x * 0.5, DIM.roofPeakY + 0.78 + elevFeedDir.y * 0.5, elevFeedDir.z * 0.5);
  elevChute.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), elevFeedDir.clone().normalize());
  elevChute.castShadow = true;
  bufGroup.add(elevChute);

  // Signature Perry RAL 5005 Cobalt-Blue outdoor architectural crown trim around top reserve tower
  const crownY = DIM.bufferTopY - 0.11;
  const crownH = 0.22;
  const crownFrontBack = trackGeo(new THREE.BoxGeometry(DIM.colW + 0.14, crownH, 0.05));
  const crownRearMesh = new THREE.Mesh(crownFrontBack, mats.perryBlue);
  crownRearMesh.position.set(0, crownY, -DIM.colHalfD - 0.03);
  bufGroup.add(crownRearMesh);
  const crownSideGeo = trackGeo(new THREE.BoxGeometry(0.05, crownH, DIM.colD + 0.14));
  for (const sx of [-DIM.colHalfW - 0.03, DIM.colHalfW + 0.03]) {
    const cs = new THREE.Mesh(crownSideGeo, mats.perryBlue);
    cs.position.set(sx, crownY, 0);
    bufGroup.add(cs);
  }

  // Internal rotary spreader cone (spins gently)
  spreaderCone = new THREE.Group();
  spreaderCone.position.set(0, DIM.bufferTopY + 0.02, 0);
  const sCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.36, 0.26, 20)), mats.stainless);
  spreaderCone.add(sCone);
  for (let i = 0; i < 4; i++) {
    const vane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.05, 0.018)), mats.darkSteel);
    vane.rotation.y = (i / 4) * Math.PI * 2;
    vane.position.y = -0.04;
    spreaderCone.add(vane);
  }
  bufGroup.add(spreaderCone);

  // Capacitive high-level sensor probe inside buffer
  const probe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.75, 10)), mats.stainless);
  probe.position.set(1.22, DIM.bufferTopY - 0.35, 0.15);
  bufGroup.add(probe);
  const probeHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 12)), mats.aquaAccent);
  probeHead.position.set(1.22, DIM.bufferTopY + 0.12, 0.15);
  bufGroup.add(probeHead);

  // Perimeter roof tubular safety guardrail (refined galvanized steel)
  const railH = 0.88;
  const railY0 = DIM.bufferTopY;
  const rx = DIM.colHalfW + 0.06;
  const rz = DIM.colHalfD + 0.06;
  const postCoords: Array<[number, number]> = [
    [-rx, -rz],
    [-rx * 0.35, -rz],
    [rx * 0.35, -rz],
    [rx, -rz],
    [rx, 0],
    [rx, rz],
    [-rx, rz],
    [-rx, 0],
  ];
  const rPostGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, railH, 8));
  for (const [px, pz] of postCoords) {
    const p = new THREE.Mesh(rPostGeo, mats.galvFrame);
    p.position.set(px, railY0 + railH / 2, pz);
    bufGroup.add(p);
  }
  const addRailBar = (x1: number, z1: number, x2: number, z2: number, y: number) => {
    const dir = new THREE.Vector3(x2 - x1, 0, z2 - z1);
    const len = dir.length();
    const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, len, 8)), mats.stainless);
    bar.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    bufGroup.add(bar);
  };
  for (const ry of [railY0 + railH, railY0 + railH * 0.52]) {
    addRailBar(-rx, -rz, rx, -rz, ry);
    addRailBar(-rx, -rz, -rx, rz, ry);
    addRailBar(rx, -rz, rx, rz, ry);
    // Keep front rail slightly lower/minimal or full sleek bar
    addRailBar(-rx, rz, rx, rz, ry);
  }

  // =========================================================================
  // 6. LEFT SIDE (-X): INLET PLENUMS (HOT + COOL) & HEAT CHAMBER
  // =========================================================================
  const leftGroup = new THREE.Group();
  root.add(leftGroup);

  const plenumH = DIM.plenumTopY - DIM.colBottomY;
  const leftMidX = (DIM.leftPlenumOuterX + -DIM.colHalfW) * 0.5;

  // Rear wall & bottom floor of left plenum
  const lpRear = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.plenumW, plenumH, DIM.sheetT)), mats.galvPanel);
  lpRear.position.set(leftMidX, DIM.colBottomY + plenumH / 2, -DIM.colHalfD);
  lpRear.castShadow = true;
  lpRear.receiveShadow = true;
  leftGroup.add(lpRear);

  const lpBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.plenumW, 0.06, DIM.colD)), mats.galvFrame);
  lpBot.position.set(leftMidX, DIM.colBottomY, 0);
  leftGroup.add(lpBot);

  // Sloped weather-shedding roof cap over left plenum
  const lpRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.plenumW + 0.14, 0.06, DIM.colD + 0.18)), mats.galvOuter);
  lpRoof.position.set(leftMidX - 0.02, DIM.plenumTopY + 0.1, 0);
  lpRoof.rotation.z = 0.18;
  lpRoof.castShadow = true;
  leftGroup.add(lpRoof);

  // Outer -X wall of left plenum (with rectangular cutout for heat chamber & lower louver)
  const lpOuterShape = new THREE.Shape();
  lpOuterShape.moveTo(-DIM.colHalfD, DIM.colBottomY);
  lpOuterShape.lineTo(DIM.colHalfD, DIM.colBottomY);
  lpOuterShape.lineTo(DIM.colHalfD, DIM.plenumTopY);
  lpOuterShape.lineTo(-DIM.colHalfD, DIM.plenumTopY);
  lpOuterShape.closePath();

  // Lower cooling louver opening
  const louverHole = new THREE.Path();
  louverHole.moveTo(-0.82, 2.52);
  louverHole.lineTo(0.82, 2.52);
  louverHole.lineTo(0.82, 4.08);
  louverHole.lineTo(-0.82, 4.08);
  louverHole.closePath();
  lpOuterShape.holes.push(louverHole);

  // Upper heat chamber duct opening
  const heatHole = new THREE.Path();
  heatHole.moveTo(-0.74, DIM.heatCenterY - 1.05);
  heatHole.lineTo(0.74, DIM.heatCenterY - 1.05);
  heatHole.lineTo(0.74, DIM.heatCenterY + 1.05);
  heatHole.lineTo(-0.74, DIM.heatCenterY + 1.05);
  heatHole.closePath();
  lpOuterShape.holes.push(heatHole);

  const lpOuterGeo = trackGeo(new THREE.ExtrudeGeometry(lpOuterShape, { depth: DIM.sheetT, bevelEnabled: false }));
  lpOuterGeo.translate(0, 0, -DIM.sheetT / 2);
  lpOuterGeo.rotateY(-Math.PI / 2);
  {
    const uv = lpOuterGeo.attributes.uv;
    const pos = lpOuterGeo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getZ(i) * 0.45, pos.getY(i) * 0.45);
    uv.needsUpdate = true;
  }
  const lpOuter = new THREE.Mesh(lpOuterGeo, mats.galvPanel);
  lpOuter.position.x = DIM.leftPlenumOuterX;
  lpOuter.castShadow = true;
  lpOuter.receiveShadow = true;
  leftGroup.add(lpOuter);

  // 3D angled ambient-air intake louver bank (lower cooling zone, -X)
  const louverFrame = new THREE.Group();
  louverFrame.position.set(DIM.leftPlenumOuterX - 0.05, 3.3, 0);
  const lfTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.06, 1.72)), mats.galvFrame);
  lfTop.position.y = 0.8;
  const lfBot = lfTop.clone();
  lfBot.position.y = -0.8;
  louverFrame.add(lfTop, lfBot);
  for (const lz of [-0.84, 0, 0.84]) {
    const lfSide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.66, 0.05)), mats.galvFrame);
    lfSide.position.z = lz;
    louverFrame.add(lfSide);
  }
  for (let i = 0; i < 12; i++) {
    const ly = -0.68 + i * 0.124;
    const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.016, 1.64)), mats.stainless);
    blade.position.set(-0.01, ly, 0);
    blade.rotation.z = 0.52;
    louverFrame.add(blade);
  }
  leftGroup.add(louverFrame);

  // Horizontal insulated adjustable damper baffle separating Hot (70%) and Cool (30%) inlet plenums
  const lpDamper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.plenumW - 0.04, 0.08, DIM.colD - 0.04)), mats.graphitePaint);
  lpDamper.position.set(leftMidX, DIM.coolTopY, 0);
  leftGroup.add(lpDamper);
  // Crisp aqua trim edge on front of damper
  const lpDamperTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.plenumW - 0.06, 0.025, 0.03)), mats.aquaAccent);
  lpDamperTrim.position.set(leftMidX, DIM.coolTopY, DIM.colHalfD - 0.02);
  leftGroup.add(lpDamperTrim);

  // --- HEAT CHAMBER & TWIN MODULATING BURNERS ---
  const heatGroup = new THREE.Group();
  leftGroup.add(heatGroup);

  // Tapered transition duct from chamber (-3.56) to plenum outer wall (-3.06)
  const transLen = 0.5;
  const transGeo = trackGeo(createTaperedChuteGeometry(2.1, 1.48, 1.8, 1.3, transLen, false));
  transGeo.rotateZ(-Math.PI / 2);
  const transMesh = new THREE.Mesh(transGeo, galvDouble);
  transMesh.position.set(DIM.leftPlenumOuterX - transLen / 2, DIM.heatCenterY, 0);
  transMesh.castShadow = true;
  heatGroup.add(transMesh);

  // Hollow bolted transition flange collar on plenum wall
  const tfShape = new THREE.Shape();
  tfShape.moveTo(-0.82, -1.14);
  tfShape.lineTo(0.82, -1.14);
  tfShape.lineTo(0.82, 1.14);
  tfShape.lineTo(-0.82, 1.14);
  tfShape.closePath();
  const tfHole = new THREE.Path();
  tfHole.moveTo(-0.72, -1.04);
  tfHole.lineTo(0.72, -1.04);
  tfHole.lineTo(0.72, 1.04);
  tfHole.lineTo(-0.72, 1.04);
  tfHole.closePath();
  tfShape.holes.push(tfHole);
  const tfGeo = trackGeo(new THREE.ExtrudeGeometry(tfShape, { depth: 0.06, bevelEnabled: false }));
  tfGeo.rotateY(-Math.PI / 2);
  const transFlange = new THREE.Mesh(tfGeo, mats.galvFrame);
  transFlange.position.set(DIM.leftPlenumOuterX, DIM.heatCenterY, 0);
  heatGroup.add(transFlange);

  // Main insulated heat chamber housing (open front window for cutaway viewing!)
  const hcW = 1.42; // along X
  const hcH = 1.84;
  const hcD = 1.32;
  const hcX = DIM.leftPlenumOuterX - transLen - hcW / 2;
  const hcY = DIM.heatCenterY;

  const hcRear = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hcW, hcH, 0.06)), mats.galvOuter);
  hcRear.position.set(hcX, hcY, -hcD / 2);
  const hcTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hcW, 0.06, hcD)), mats.galvOuter);
  hcTop.position.set(hcX, hcY + hcH / 2, 0);
  const hcBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hcW, 0.06, hcD)), mats.galvOuter);
  hcBot.position.set(hcX, hcY - hcH / 2, 0);
  const hcEnd = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, hcH, hcD)), mats.graphitePaint);
  hcEnd.position.set(hcX - hcW / 2, hcY, 0);
  heatGroup.add(hcRear, hcTop, hcBot, hcEnd);

  // Front window frame border around heat chamber
  for (const fy of [-hcH / 2 + 0.06, hcH / 2 - 0.06]) {
    const fb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hcW, 0.12, 0.06)), mats.galvFrame);
    fb.position.set(hcX, hcY + fy, hcD / 2);
    heatGroup.add(fb);
  }
  for (const fx of [-hcW / 2 + 0.06, hcW / 2 - 0.06]) {
    const fb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, hcH, 0.06)), mats.galvFrame);
    fb.position.set(hcX + fx, hcY, hcD / 2);
    heatGroup.add(fb);
  }

  // Twin internal stainless combustion liners + animated GLSL modulating burner flames
  const flameShaderMat = (phase: number) => {
    const uniforms = {
      uTime: { value: phase },
      uIntensity: { value: 1.0 },
    };
    flameUniforms.push(uniforms);
    return trackMat(
      new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          uniform float uTime;
          void main() {
            vUv = uv;
            vec3 p = position;
            float tip = smoothstep(0.0, 1.0, uv.y);
            p.x += sin(uTime * 14.0 + uv.y * 8.0) * 0.025 * tip;
            p.z += cos(uTime * 11.5 + uv.y * 7.0) * 0.025 * tip;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          uniform float uTime;
          uniform float uIntensity;
          void main() {
            float along = vUv.y; // 0 = nozzle, 1 = tip
            float pulse = 0.85 + 0.15 * sin(uTime * 18.0 - along * 10.0);
            float alpha = (1.0 - smoothstep(0.15, 0.98, along)) * smoothstep(0.0, 0.1, along) * pulse * 0.85 * uIntensity;
            vec3 core = vec3(1.55, 1.25, 0.65);
            vec3 mid = vec3(1.35, 0.56, 0.08);
            vec3 edge = vec3(0.95, 0.22, 0.02);
            vec3 col = mix(core, mid, smoothstep(0.0, 0.45, along));
            col = mix(col, edge, smoothstep(0.45, 0.95, along));
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }),
    );
  };

  for (const [idx, byOff] of [-0.42, 0.42].entries()) {
    const by = hcY + byOff;
    // Stainless cylindrical combustion liner (open-ended cutaway arc facing viewer)
    const liner = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.25, 0.98, 24, 1, true, Math.PI * 0.28, Math.PI * 1.44)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xd8dce0,
          metalness: 0.88,
          roughness: 0.3,
          side: THREE.DoubleSide,
          emissive: new THREE.Color(0x5a2304),
          emissiveIntensity: 0.35,
        }),
      ),
    );
    liner.rotation.z = -Math.PI / 2;
    liner.position.set(hcX - 0.14, by, 0);
    heatGroup.add(liner);

    // Burner blast tube & swirl diffuser
    const nozzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.15, 0.28, 18)), mats.darkSteel);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.set(hcX - hcW / 2 + 0.14, by, 0);
    heatGroup.add(nozzle);

    // Layered flame cones pointing +X into plenum
    const flameOuter = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.16, 0.88, 18, 10, true)),
      flameShaderMat(idx * 2.1),
    );
    flameOuter.rotation.z = -Math.PI / 2;
    flameOuter.position.set(hcX - 0.08, by, 0);
    heatGroup.add(flameOuter);

    const flameInner = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.085, 0.56, 14, 8, true)),
      flameShaderMat(idx * 2.1 + 1.3),
    );
    flameInner.rotation.z = -Math.PI / 2;
    flameInner.position.set(hcX - 0.24, by, 0);
    heatGroup.add(flameInner);

    // External modulating burner head on -X face
    const bHead = new THREE.Group();
    bHead.position.set(hcX - hcW / 2 - 0.26, by, 0);
    const housing = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.46, 0.38, 0.42, 3, 0.05)), mats.graphitePaint);
    bHead.add(housing);
    const blower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 20)), mats.motorSlate);
    blower.rotation.x = Math.PI / 2;
    blower.position.set(-0.04, 0, 0.24);
    bHead.add(blower);
    const intakeRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.02, 10, 22)), mats.stainless);
    intakeRing.position.set(-0.04, 0, 0.35);
    bHead.add(intakeRing);
    const bFlange = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.48, 0.5)), mats.galvFrame);
    bFlange.position.x = 0.23;
    bHead.add(bFlange);
    // Brass fuel valve & tiny gauge
    const valve = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.12, 10)), mats.brass);
    valve.position.set(-0.1, -0.24, -0.06);
    bHead.add(valve);
    const gauge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16)), mats.stainless);
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(-0.18, 0.24, 0.06);
    bHead.add(gauge);
    heatGroup.add(bHead);
  }

  // Vertical fuel/gas manifold pipe connecting both burners down to floor
  const manifold = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.034, 0.034, hcY + 0.65, 12)), mats.stainless);
  manifold.position.set(hcX - hcW / 2 - 0.36, (hcY + 0.65) / 2, -0.22);
  heatGroup.add(manifold);

  // Heat chamber structural support legs down to studio floor
  const hcLegH = hcY - hcH / 2;
  for (const lx of [hcX - hcW / 2 + 0.12, hcX + hcW / 2 - 0.12]) {
    for (const lz of [-hcD / 2 + 0.08, hcD / 2 - 0.08]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, hcLegH, 0.09)), mats.galvFrame);
      leg.position.set(lx, hcLegH / 2, lz);
      leg.castShadow = true;
      heatGroup.add(leg);
      const bp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.028, 0.22)), mats.darkSteel);
      bp.position.set(lx, 0.014, lz);
      heatGroup.add(bp);
    }
  }
  // Cross-ties on heat chamber stand
  const hcTieY = hcLegH * 0.48;
  for (const lz of [-hcD / 2 + 0.08, hcD / 2 - 0.08]) {
    const tie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hcW - 0.2, 0.06, 0.06)), mats.galvFrame);
    tie.position.set(hcX, hcTieY, lz);
    heatGroup.add(tie);
  }
  setShadow(heatGroup, true, true);

  // =========================================================================
  // 7. RIGHT SIDE (+X): EXHAUST PLENUM & 3 SIDE AXIAL FANS
  // =========================================================================
  const rightGroup = new THREE.Group();
  root.add(rightGroup);

  const rightMidX = (DIM.colHalfW + DIM.rightPlenumOuterX) * 0.5;

  const rpRear = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.plenumW, plenumH, DIM.sheetT)), mats.galvPanel);
  rpRear.position.set(rightMidX, DIM.colBottomY + plenumH / 2, -DIM.colHalfD);
  rpRear.castShadow = true;
  rpRear.receiveShadow = true;
  rightGroup.add(rpRear);

  const rpBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.plenumW, 0.06, DIM.colD)), mats.galvFrame);
  rpBot.position.set(rightMidX, DIM.colBottomY, 0);
  rightGroup.add(rpBot);

  const rpRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.plenumW + 0.14, 0.06, DIM.colD + 0.18)), mats.galvOuter);
  rpRoof.position.set(rightMidX + 0.02, DIM.plenumTopY + 0.1, 0);
  rpRoof.rotation.z = -0.18;
  rpRoof.castShadow = true;
  rightGroup.add(rpRoof);

  // Internal horizontal divider separating warm exhaust (upper) & cool exhaust (lower)
  const rpDamper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.plenumW - 0.04, 0.08, DIM.colD - 0.04)), mats.graphitePaint);
  rpDamper.position.set(rightMidX, DIM.coolTopY, 0);
  rightGroup.add(rpDamper);
  const rpDamperTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.plenumW - 0.06, 0.025, 0.03)), mats.aquaAccent);
  rpDamperTrim.position.set(rightMidX, DIM.coolTopY, DIM.colHalfD - 0.02);
  rightGroup.add(rpDamperTrim);

  // Outer +X wall with 3 circular holes for the axial fans
  const rpOuterShape = new THREE.Shape();
  rpOuterShape.moveTo(-DIM.colHalfD, DIM.colBottomY);
  rpOuterShape.lineTo(DIM.colHalfD, DIM.colBottomY);
  rpOuterShape.lineTo(DIM.colHalfD, DIM.plenumTopY);
  rpOuterShape.lineTo(-DIM.colHalfD, DIM.plenumTopY);
  rpOuterShape.closePath();

  for (const f of DIM.fans) {
    const hole = new THREE.Path();
    hole.absarc(0, f.y, f.r * 0.94, 0, Math.PI * 2, true);
    rpOuterShape.holes.push(hole);
  }
  const rpOuterGeo = trackGeo(new THREE.ExtrudeGeometry(rpOuterShape, { depth: DIM.sheetT, bevelEnabled: false, curveSegments: 24 }));
  rpOuterGeo.translate(0, 0, -DIM.sheetT / 2);
  rpOuterGeo.rotateY(-Math.PI / 2);
  {
    const uv = rpOuterGeo.attributes.uv;
    const pos = rpOuterGeo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getZ(i) * 0.45, pos.getY(i) * 0.45);
    uv.needsUpdate = true;
  }
  const rpOuter = new THREE.Mesh(rpOuterGeo, mats.galvPanel);
  rpOuter.position.x = DIM.rightPlenumOuterX;
  rpOuter.castShadow = true;
  rpOuter.receiveShadow = true;
  rightGroup.add(rpOuter);

  // 3 Detailed Side Axial Fans
  const bladeMat = trackMat(mats.stainless.clone());
  bladeMat.side = THREE.DoubleSide;

  for (const f of DIM.fans) {
    const fg = new THREE.Group();
    fg.position.set(DIM.rightPlenumOuterX, f.y, 0);

    // Square bolted mounting plate with circular opening
    const mpShape = new THREE.Shape();
    const ms = f.r * 1.24;
    mpShape.moveTo(-ms, -ms);
    mpShape.lineTo(ms, -ms);
    mpShape.lineTo(ms, ms);
    mpShape.lineTo(-ms, ms);
    mpShape.closePath();
    const mpHole = new THREE.Path();
    mpHole.absarc(0, 0, f.r * 0.96, 0, Math.PI * 2, true);
    mpShape.holes.push(mpHole);
    const mpGeo = trackGeo(new THREE.ExtrudeGeometry(mpShape, { depth: 0.04, bevelEnabled: false, curveSegments: 24 }));
    mpGeo.rotateY(Math.PI / 2);
    const mountPlate = new THREE.Mesh(mpGeo, mats.galvFrame);
    mountPlate.position.x = 0.02;
    fg.add(mountPlate);

    // Tapered bellmouth transition collar
    const bell = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(f.r, f.r * 1.08, 0.22, 32, 1, true)),
      galvDouble,
    );
    bell.rotation.z = -Math.PI / 2;
    bell.position.x = 0.16;
    fg.add(bell);

    // Main cylindrical fan casing
    const casingLen = 0.62;
    const casing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(f.r, f.r, casingLen, 36, 1, true)),
      galvDouble,
    );
    casing.rotation.z = -Math.PI / 2;
    casing.position.x = 0.26 + casingLen / 2;
    casing.castShadow = true;
    fg.add(casing);

    // Twin bolted flange stiffening rings + hex bolt rings
    for (const fx of [0.27, 0.26 + casingLen]) {
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(f.r + 0.032, 0.032, 10, 36)), mats.galvFrame);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = fx;
      fg.add(ring);

      const bolts = createBoltRing(f.r + 0.035, 16, 0.012, 0.075, mats.stainless, 'x');
      bolts.position.x = fx;
      fg.add(bolts);
    }

    // 6 radial stator support struts holding central motor pod
    const hubR = f.r * 0.3;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const strut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, f.r - hubR, 0.024)), mats.darkSteel);
      strut.position.set(0.46, Math.cos(a) * (hubR + (f.r - hubR) / 2), Math.sin(a) * (hubR + (f.r - hubR) / 2));
      strut.rotation.x = a;
      fg.add(strut);
    }

    // Central motor pod + aerodynamic nose cone
    const pod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(hubR, hubR, 0.42, 24)), mats.motorSlate);
    pod.rotation.z = Math.PI / 2;
    pod.position.x = 0.52;
    fg.add(pod);

    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(hubR, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2)), mats.graphitePaint);
    nose.rotation.z = -Math.PI / 2;
    nose.position.x = 0.73;
    fg.add(nose);

    // Subtle zone-color accent ring on motor nose (amber for drying, cyan for cooling)
    const accentMat =
      f.zone === 'drying'
        ? trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.25, roughness: 0.3 }))
        : mats.aquaAccent;
    const noseRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(hubR * 0.98, 0.014, 8, 24)), accentMat);
    noseRing.rotation.y = Math.PI / 2;
    noseRing.position.x = 0.72;
    fg.add(noseRing);

    // Spinning 7-blade airfoil impeller rotor
    const rotor = new THREE.Group();
    rotor.position.x = 0.66;
    const bladeGeo = trackGeo(createAirfoilBladeGeometry(hubR * 0.92, f.r * 0.95));
    const bladeCount = 7;
    for (let i = 0; i < bladeCount; i++) {
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.rotation.x = (i / bladeCount) * Math.PI * 2;
      rotor.add(blade);
    }
    fg.add(rotor);
    fanRotors.push({ group: rotor, speed: f.speed });

    // Concentric wire safety grille at outlet
    const grilleX = 0.28 + casingLen;
    for (const frac of [0.38, 0.58, 0.78, 0.95]) {
      const wire = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(f.r * frac, 0.007, 6, 32)), mats.darkSteel);
      wire.rotation.y = Math.PI / 2;
      wire.position.x = grilleX;
      fg.add(wire);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.007, 0.007, f.r * 1.9, 6)), mats.darkSteel);
      spoke.position.x = grilleX;
      spoke.rotation.x = a;
      fg.add(spoke);
    }

    // Small junction box on top of fan casing
    const jBox = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.16, 0.12, 0.14, 2, 0.015)), mats.graphitePaint);
    jBox.position.set(0.54, f.r + 0.08, 0);
    fg.add(jBox);

    rightGroup.add(fg);
  }

  // Vertical electrical conduit running cleanly down right-rear corner of plenum
  const conduit = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 8.2, 10)), mats.galvFrame);
  conduit.position.set(DIM.rightPlenumOuterX + 0.06, 4.1, -0.88);
  rightGroup.add(conduit);

  // =========================================================================
  // 8. REAR CAGED ACCESS LADDER & SERVICE PLATFORM (for 360° realism)
  // =========================================================================
  const accessGroup = new THREE.Group();
  root.add(accessGroup);

  const ladX = -1.35;
  const ladZ = -DIM.colHalfD - 0.34;
  const ladH = DIM.bufferTopY + 0.85;
  for (const dx of [-0.22, 0.22]) {
    const rail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, ladH, 8)), mats.galvFrame);
    rail.position.set(ladX + dx, ladH / 2, ladZ);
    accessGroup.add(rail);
  }
  const rungCount = Math.floor(ladH / 0.3);
  const rungGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 8));
  rungGeo.rotateZ(Math.PI / 2);
  for (let i = 1; i < rungCount; i++) {
    const rung = new THREE.Mesh(rungGeo, mats.stainless);
    rung.position.set(ladX, i * 0.3, ladZ);
    accessGroup.add(rung);
  }
  // Safety cage hoops above y = 2.6m (arc wraps behind climber toward -Z)
  const hoopGeo = trackGeo(new THREE.TorusGeometry(0.38, 0.014, 6, 20, Math.PI * 1.25));
  hoopGeo.rotateZ(Math.PI * 0.875);
  hoopGeo.rotateX(Math.PI / 2);
  for (let y = 2.8; y <= DIM.bufferTopY; y += 0.95) {
    const hoop = new THREE.Mesh(hoopGeo, mats.galvFrame);
    hoop.position.set(ladX, y, ladZ - 0.26);
    accessGroup.add(hoop);
  }
  // Standoff brackets attaching ladder to rear wall
  for (const y of [1.8, 4.35, 6.8, 9.25]) {
    for (const dx of [-0.22, 0.22]) {
      const br = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.04, 0.34)), mats.galvFrame);
      br.position.set(ladX + dx, y, -DIM.colHalfD - 0.17);
      accessGroup.add(br);
    }
  }

  // =========================================================================
  // 9. STANDALONE PLC CONTROL CABINET (front-left base)
  // =========================================================================
  const plcGroup = new THREE.Group();
  plcGroup.position.set(-3.78, 0, 1.38);
  plcGroup.rotation.y = 0.28;
  const plcPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.92, 0.12)), mats.galvFrame);
  plcPost.position.y = 0.46;
  const plcBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.025, 0.34)), mats.darkSteel);
  plcBase.position.y = 0.012;
  const plcBox = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.68, 0.78, 0.28, 3, 0.025)), mats.galvOuter);
  plcBox.position.y = 1.28;
  const plcBezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.34, 0.02)), mats.graphitePaint);
  plcBezel.position.set(0, 1.38, 0.14);
  const plcScr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.41, 0.29)), mats.plcScreen);
  plcScr.position.set(0, 1.38, 0.152);
  const eStop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 16)), mats.safetyRed);
  eStop.rotation.x = Math.PI / 2;
  eStop.position.set(0.2, 1.05, 0.15);
  const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.016, 10, 10)), mats.aquaAccent);
  led.position.set(-0.2, 1.05, 0.145);
  plcGroup.add(plcPost, plcBase, plcBox, plcBezel, plcScr, eStop, led);
  setShadow(plcGroup, true, true);
  root.add(plcGroup);

  // =========================================================================
  // 10. ANIMATED FRONT GALVANIZED-TO-GLASS CUTAWAY PANEL SYSTEM
  // =========================================================================
  const panelRoot = new THREE.Group();
  root.add(panelRoot);

  const makeCutawayPanel = (opts: {
    w: number;
    h: number;
    pos: [number, number, number];
    rot?: [number, number, number];
    openOffset: [number, number, number];
    openRot?: [number, number, number];
    delay?: number;
    withBadge?: boolean;
    customGeo?: THREE.BufferGeometry;
    ribbed?: boolean;
  }) => {
    const group = new THREE.Group();
    const closedPos = new THREE.Vector3(...opts.pos);
    const closedRot = new THREE.Euler(...(opts.rot ?? [0, 0, 0]));
    group.position.copy(closedPos);
    group.rotation.copy(closedRot);

    const steelGroup = new THREE.Group();
    const steelMat = trackMat((opts.ribbed !== false ? mats.galvPanel : mats.galvOuter).clone());
    steelMat.transparent = true;
    steelMat.opacity = 1;

    const frameMat = trackMat(mats.galvFrame.clone());
    frameMat.transparent = true;
    frameMat.opacity = 1;

    const steelMats: THREE.MeshStandardMaterial[] = [steelMat, frameMat];

    const panelGeo = opts.customGeo ?? trackGeo(new THREE.BoxGeometry(opts.w, opts.h, 0.036));
    const steelMesh = new THREE.Mesh(panelGeo, steelMat);
    steelMesh.castShadow = true;
    steelMesh.receiveShadow = true;
    steelGroup.add(steelMesh);

    // Perimeter flange frame on rectangular panels
    if (!opts.customGeo) {
      const ft = 0.042;
      const fd = 0.056;
      const topF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(opts.w, ft, fd)), frameMat);
      topF.position.y = opts.h / 2 - ft / 2;
      const botF = topF.clone();
      botF.position.y = -opts.h / 2 + ft / 2;
      const leftF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ft, opts.h, fd)), frameMat);
      leftF.position.x = -opts.w / 2 + ft / 2;
      const rightF = leftF.clone();
      rightF.position.x = opts.w / 2 - ft / 2;
      steelGroup.add(topF, botF, leftF, rightF);
    }

    if (opts.withBadge) {
      const badgeMat = trackMat(mats.nameplate.clone());
      badgeMat.transparent = true;
      badgeMat.opacity = 1;
      steelMats.push(badgeMat);
      const badge = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.42, 0.44)), badgeMat);
      badge.position.set(0, 0.08, 0.032);
      steelGroup.add(badge);
    }

    // Semi-transparent low-iron architectural glass shell (replaces steel as it opens/fades)
    const glassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xd9f4fb,
        metalness: 0.05,
        roughness: 0.07,
        transparent: true,
        opacity: 0.0,
        reflectivity: 0.9,
        ior: 1.5,
        envMapIntensity: 1.65,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const glassGeo = opts.customGeo ? opts.customGeo : trackGeo(new THREE.BoxGeometry(opts.w - 0.01, opts.h - 0.01, 0.018));
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.renderOrder = 8;

    // Crisp aqua-cyan chamfered glass edge line
    const edgesGeo = trackGeo(new THREE.EdgesGeometry(glassGeo, 20));
    const edgeMat = trackMat(
      new THREE.LineBasicMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }),
    );
    const edgeLines = new THREE.LineSegments(edgesGeo, edgeMat);
    edgeLines.renderOrder = 9;

    group.add(steelGroup, glassMesh, edgeLines);
    panelRoot.add(group);

    cutawayPanels.push({
      group,
      steelGroup,
      glassMesh,
      edgeLines,
      steelMats,
      glassMat,
      edgeMat,
      closedPos,
      openOffset: new THREE.Vector3(...opts.openOffset),
      closedRot,
      openRot: new THREE.Euler(...(opts.openRot ?? [0, 0, 0])),
      delay: opts.delay ?? 0,
    });
  };

  const frontZ = DIM.colHalfD + 0.02;

  // Top buffer front panel (with crisp PERRY S610 badge) — lifts subtly & turns to glass
  makeCutawayPanel({
    w: DIM.colW - 0.04,
    h: bufH - 0.04,
    pos: [0, DIM.colTopY + bufH / 2, frontZ],
    openOffset: [0, 0.28, 0.72],
    openRot: [-0.08, 0, 0],
    delay: 0.0,
    withBadge: true,
  });

  // Front gable triangle above buffer
  const frontGableGeo = trackGeo(new THREE.ExtrudeGeometry(gableShape, { depth: 0.03, bevelEnabled: false }));
  frontGableGeo.translate(0, 0, -0.015);
  makeCutawayPanel({
    w: DIM.colW,
    h: roofRise,
    pos: [0, DIM.bufferTopY, frontZ],
    openOffset: [0, 0.36, 0.72],
    openRot: [-0.08, 0, 0],
    delay: 0.02,
    customGeo: frontGableGeo,
    ribbed: false,
  });

  // Main drying zone (3 stacked horizontal modular panels split left/right for sleek parting reveal!)
  const drySections = 3;
  const drySecH = DIM.dryH / drySections;
  const halfColW = DIM.colW / 2 - 0.02;
  for (let i = 0; i < drySections; i++) {
    const cy = DIM.coolTopY + (i + 0.5) * drySecH;
    const delay = 0.05 + (drySections - 1 - i) * 0.04;
    // Left half-panel glides left & forward, gently hinged open
    makeCutawayPanel({
      w: halfColW,
      h: drySecH - 0.03,
      pos: [-halfColW / 2 - 0.005, cy, frontZ],
      openOffset: [-0.88, 0, 0.85],
      openRot: [0, -0.26, 0],
      delay,
    });
    // Right half-panel glides right & forward, gently hinged open
    makeCutawayPanel({
      w: halfColW,
      h: drySecH - 0.03,
      pos: [halfColW / 2 + 0.005, cy, frontZ],
      openOffset: [0.88, 0, 0.85],
      openRot: [0, 0.26, 0],
      delay,
    });
  }

  // Lower cooling zone (1 left + 1 right split panel)
  makeCutawayPanel({
    w: halfColW,
    h: DIM.coolH - 0.03,
    pos: [-halfColW / 2 - 0.005, DIM.colBottomY + DIM.coolH / 2, frontZ],
    openOffset: [-0.88, 0, 0.85],
    openRot: [0, -0.26, 0],
    delay: 0.16,
  });
  makeCutawayPanel({
    w: halfColW,
    h: DIM.coolH - 0.03,
    pos: [halfColW / 2 + 0.005, DIM.colBottomY + DIM.coolH / 2, frontZ],
    openOffset: [0.88, 0, 0.85],
    openRot: [0, 0.26, 0],
    delay: 0.16,
  });

  // Left inlet plenum front panels (upper hot + lower cool)
  makeCutawayPanel({
    w: DIM.plenumW - 0.05,
    h: DIM.plenumTopY - DIM.coolTopY - 0.04,
    pos: [leftMidX, (DIM.plenumTopY + DIM.coolTopY) / 2, frontZ],
    openOffset: [-0.62, 0, 0.72],
    openRot: [0, -0.34, 0],
    delay: 0.08,
  });
  makeCutawayPanel({
    w: DIM.plenumW - 0.05,
    h: DIM.coolH - 0.04,
    pos: [leftMidX, DIM.colBottomY + DIM.coolH / 2, frontZ],
    openOffset: [-0.62, 0, 0.72],
    openRot: [0, -0.34, 0],
    delay: 0.18,
  });

  // Right exhaust plenum front panels (upper + lower)
  makeCutawayPanel({
    w: DIM.plenumW - 0.05,
    h: DIM.plenumTopY - DIM.coolTopY - 0.04,
    pos: [rightMidX, (DIM.plenumTopY + DIM.coolTopY) / 2, frontZ],
    openOffset: [0.62, 0, 0.72],
    openRot: [0, 0.34, 0],
    delay: 0.08,
  });
  makeCutawayPanel({
    w: DIM.plenumW - 0.05,
    h: DIM.coolH - 0.04,
    pos: [rightMidX, DIM.colBottomY + DIM.coolH / 2, frontZ],
    openOffset: [0.62, 0, 0.72],
    openRot: [0, 0.34, 0],
    delay: 0.18,
  });

  // Discharge hopper angled front cover plate (top leans forward toward +Z)
  const hopSlopeZ = DIM.colHalfD - (convW - 0.04) / 2;
  const hopSlopeLen = Math.hypot(hopperH, hopSlopeZ);
  const hopAngle = Math.atan2(hopSlopeZ, hopperH);
  makeCutawayPanel({
    w: DIM.colW - 0.16,
    h: hopSlopeLen,
    pos: [0, DIM.hopperBottomY + hopperH / 2, (DIM.colHalfD + (convW - 0.04) / 2) / 2 + 0.015],
    rot: [hopAngle, 0, 0],
    openOffset: [0, -0.08, 0.88],
    openRot: [0.12, 0, 0],
    delay: 0.22,
    ribbed: false,
  });

  // Shutter collar front strip
  makeCutawayPanel({
    w: DIM.colW - 0.04,
    h: collarH - 0.02,
    pos: [0, DIM.dischargeY + collarH / 2, frontZ],
    openOffset: [0, 0, 0.88],
    delay: 0.2,
    ribbed: false,
  });

  // Heat chamber front inspection panel
  makeCutawayPanel({
    w: hcW - 0.22,
    h: hcH - 0.22,
    pos: [hcX, hcY, hcD / 2 + 0.015],
    openOffset: [-0.25, 0, 0.58],
    openRot: [0, -0.22, 0],
    delay: 0.1,
    ribbed: false,
  });

  // Conveyor front inspection cover panel
  makeCutawayPanel({
    w: convLen - 0.18,
    h: convH - 0.08,
    pos: [convCenterX, convMidY, convW / 2 + 0.008],
    openOffset: [0, 0.05, 0.52],
    openRot: [0.12, 0, 0],
    delay: 0.24,
    ribbed: false,
  });

  // Permanent sleek side nameplate on left upper buffer wall (always visible even when open)
  const sideBadge = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.15, 0.36)), mats.nameplate);
  sideBadge.rotation.y = -Math.PI / 2;
  sideBadge.position.set(-DIM.colHalfW - 0.032, DIM.colTopY + bufH * 0.62, 0);
  bufGroup.add(sideBadge);

  // =========================================================================
  // ANIMATION LOOP
  // =========================================================================
  const dummy = new THREE.Object3D();
  const trackStartX = DIM.conveyorStartX + 0.22;
  const trackEndX = DIM.conveyorEndX - 0.22;
  const trackSpan = trackEndX - trackStartX;
  const trackR = 0.145;
  const loopPerim = 2 * trackSpan + 2 * Math.PI * trackR;
  let convOffset = 0;

  const sampleConveyorLoop = (dist: number): { x: number; y: number; angle: number } => {
    const s = ((dist % loopPerim) + loopPerim) % loopPerim;
    if (s < trackSpan) {
      // Bottom carry run: left -> right
      return { x: trackStartX + s, y: convMidY - trackR, angle: 0 };
    } else if (s < trackSpan + Math.PI * trackR) {
      // Right head sprocket arc
      const a = (s - trackSpan) / trackR - Math.PI / 2;
      return { x: trackEndX + Math.cos(a) * trackR, y: convMidY + Math.sin(a) * trackR, angle: a + Math.PI / 2 };
    } else if (s < 2 * trackSpan + Math.PI * trackR) {
      // Top return run: right -> left
      const t = s - (trackSpan + Math.PI * trackR);
      return { x: trackEndX - t, y: convMidY + trackR, angle: Math.PI };
    } else {
      // Left tail sprocket arc
      const a = (s - (2 * trackSpan + Math.PI * trackR)) / trackR + Math.PI / 2;
      return { x: trackStartX + Math.cos(a) * trackR, y: convMidY + Math.sin(a) * trackR, angle: a + Math.PI / 2 };
    }
  };

  const update = (time: number, dt: number, cutaway: number, running: boolean, airflowOn: boolean) => {
    // 1. Axial fan impellers
    if (running) {
      for (const fr of fanRotors) {
        fr.group.rotation.x += fr.speed * dt;
      }
      if (spreaderCone) spreaderCone.rotation.y += 1.4 * dt;
      convOffset += 0.92 * dt;
    }

    // 2. Pneumatic shutter discharge (authentic periodic pulse stroke)
    const cycle = (time * 0.45) % 1;
    const stroke = running
      ? smoothstep(0.08, 0.24, cycle) * (1 - smoothstep(0.46, 0.62, cycle)) * 0.14
      : 0;
    for (const plate of shutterPlates) {
      plate.position.x = (plate.userData.baseX as number) + stroke;
    }
    if (shutterLinkBar) shutterLinkBar.position.x = 0.14 + stroke;
    if (pistonRod) pistonRod.position.x = -0.34 + stroke;
    if (running) {
      for (const r of meteringRollers) {
        r.rotation.y += 1.6 * dt;
      }
    }

    // 3. Chain-and-flight conveyor loop
    if (flightMesh) {
      for (let i = 0; i < flightCount; i++) {
        const p = sampleConveyorLoop((i / flightCount) * loopPerim + convOffset);
        dummy.position.set(p.x, p.y, 0);
        dummy.rotation.set(0, 0, p.angle);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        flightMesh.setMatrixAt(i, dummy.matrix);
      }
      flightMesh.instanceMatrix.needsUpdate = true;
    }
    if (chainMesh) {
      let idx = 0;
      for (const cz of [-0.14, 0.14]) {
        for (let i = 0; i < chainCount; i++) {
          const p = sampleConveyorLoop((i / chainCount) * loopPerim + convOffset);
          dummy.position.set(p.x, p.y, cz);
          dummy.rotation.set(0, 0, p.angle);
          dummy.updateMatrix();
          chainMesh.setMatrixAt(idx++, dummy.matrix);
        }
      }
      chainMesh.instanceMatrix.needsUpdate = true;
    }
    if (running) {
      for (const sp of sprockets) {
        sp.rotation.z -= (0.92 / trackR) * dt;
      }
    }

    // 4. Burner flames & duct mouth glow
    for (const fu of flameUniforms) {
      if (running) fu.uTime.value += dt;
      fu.uIntensity.value = running ? (airflowOn ? 1.0 : 0.72) : 0.28;
    }
    const glowVis = airflowOn && cutaway > 0.08;
    for (const dg of ductGlowMeshes) {
      dg.mesh.visible = glowVis;
    }

    // 5. Smooth galvanized-steel -> semi-transparent glass -> open cutaway transition
    for (const cp of cutawayPanels) {
      const localT = smoothstep(cp.delay, Math.min(1, cp.delay + 0.76), cutaway);
      // Smooth spatial glide (panels gently part outward as they transform into glass)
      const slideT = smoothstep(0.05, 1.0, localT);
      cp.group.position.copy(cp.closedPos).addScaledVector(cp.openOffset, slideT);
      cp.group.rotation.set(
        cp.closedRot.x + cp.openRot.x * slideT,
        cp.closedRot.y + cp.openRot.y * slideT,
        cp.closedRot.z + cp.openRot.z * slideT,
      );

      // Steel fades smoothly away from 0.02 -> 0.48
      const steelAlpha = 1 - smoothstep(0.02, 0.46, localT);
      cp.steelGroup.visible = steelAlpha > 0.01;
      for (const m of cp.steelMats) {
        m.opacity = steelAlpha;
        m.depthWrite = steelAlpha > 0.75;
      }
      cp.steelGroup.traverse((ch) => {
        if (ch instanceof THREE.Mesh) ch.castShadow = steelAlpha > 0.55;
      });

      // Architectural low-iron glass rises in (0.12 -> 0.48), stays sleek & crisp (0.48 -> 0.84), fades gently at full 1.0
      const glassIn = smoothstep(0.1, 0.46, localT);
      const glassOut = 1 - smoothstep(0.84, 1.0, cutaway);
      const glassAlpha = glassIn * glassOut * 0.2;
      cp.glassMesh.visible = glassAlpha > 0.004;
      cp.glassMat.opacity = glassAlpha;

      const edgeAlpha = glassIn * (0.28 + 0.34 * glassOut) * (cutaway < 0.995 ? 1 : 0.18);
      cp.edgeLines.visible = edgeAlpha > 0.01;
      cp.edgeMat.opacity = edgeAlpha;
    }
  };

  // Run initial placement once
  update(0, 0, 0.78, true, true);

  return {
    root,
    update,
    dispose: () => {
      ownedGeometries.forEach((g) => g.dispose());
      ownedMaterials.forEach((m) => m.dispose());
    },
  };
}
