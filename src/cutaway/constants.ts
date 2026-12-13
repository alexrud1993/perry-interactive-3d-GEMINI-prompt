export type ZoneId =
  | 'overview'
  | 'buffer'
  | 'drying'
  | 'cooling'
  | 'discharge'
  | 'heat'
  | 'fans';

export interface CameraPreset {
  id: ZoneId;
  label: string;
  shortLabel: string;
  position: [number, number, number];
  target: [number, number, number];
  accent: 'cyan' | 'amber' | 'gold' | 'slate';
  title: string;
  subtitle: string;
  description: string;
  specs: Array<{ label: string; value: string }>;
}

export interface AnnotationDef {
  id: ZoneId;
  index: string;
  label: string;
  position: [number, number, number];
  accent: 'cyan' | 'amber' | 'gold';
}

export interface DuctTier {
  index: number;
  y: number;
  isInlet: boolean; // true = open to left (-X) plenum; false = open to right (+X) plenum
  zone: 'drying' | 'cooling';
  zPositions: number[];
}

/**
 * Shared CAD dimensions (1 unit = 1 meter, y = 0 is studio floor).
 * Perry S610-inspired continuous mixed-flow grain dryer.
 */
export const DIM = {
  // Grain column interior
  colW: 3.8, // x: -1.90 .. +1.90
  colD: 2.2, // z: -1.10 .. +1.10
  colHalfW: 1.9,
  colHalfD: 1.1,

  // Vertical stack
  baseY: 0,
  conveyorY: 0.42,
  conveyorH: 0.46,
  conveyorW: 0.56,
  conveyorStartX: -2.35,
  conveyorEndX: 4.55,

  hopperBottomY: 0.9,
  frameTopY: 1.72,
  dischargeY: 2.02, // pneumatic shutter plane
  colBottomY: 2.25,

  // Active grain column = 7.00 m total -> 30% cooling (2.10 m) + 70% drying (4.90 m)
  coolTopY: 4.35,
  colTopY: 9.25,
  colH: 7.0,
  coolH: 2.1,
  dryH: 4.9,

  // Top buffer section (wet grain hopper)
  bufferTopY: 11.05,
  roofPeakY: 11.55,

  // Side air plenums
  plenumW: 1.16,
  leftPlenumOuterX: -3.06,
  rightPlenumOuterX: 3.06,
  plenumTopY: 9.32,

  // Divider wall (tube sheet) thickness
  sheetT: 0.055,

  // Duct cross-section (inverted conical tapered hood)
  ductWideW: 0.38,
  ductWideH: 0.36,
  ductNarrowW: 0.11,
  ductNarrowH: 0.11,
  ductWallT: 0.016,
  ductInset: 0.12, // closed tip stops slightly shy of opposite plenum wall

  // Heat chamber (left, -X)
  heatCenterY: 6.15,
  heatStartX: -3.06,
  heatEndX: -4.95,

  // Axial fans (right, +X)
  fans: [
    { y: 7.72, r: 0.64, zone: 'drying' as const, speed: 11.5 },
    { y: 5.62, r: 0.64, zone: 'drying' as const, speed: 11.0 },
    { y: 3.3, r: 0.54, zone: 'cooling' as const, speed: 12.8 },
  ],
} as const;

// Staggered Z coordinates across column depth (0.48 m pitch > 0.38 m wide mouth, zero overlap)
const INLET_Z = [-0.64, -0.16, 0.32, 0.8];
const EXHAUST_Z = [-0.8, -0.32, 0.16, 0.64];

/**
 * 10 horizontal duct tiers: 3 in lower 30% cooling zone, 7 in upper 70% drying zone.
 * Alternating inlet (open left, tapering right) and exhaust (open right, tapering left).
 */
export const DUCT_TIERS: DuctTier[] = [
  // Lower 30% Cooling Zone (y: 2.25 .. 4.35)
  { index: 0, y: 2.66, isInlet: true, zone: 'cooling', zPositions: INLET_Z },
  { index: 1, y: 3.3, isInlet: false, zone: 'cooling', zPositions: EXHAUST_Z },
  { index: 2, y: 3.92, isInlet: true, zone: 'cooling', zPositions: INLET_Z },

  // Upper 70% Drying Zone (y: 4.35 .. 9.25)
  { index: 3, y: 4.78, isInlet: false, zone: 'drying', zPositions: EXHAUST_Z },
  { index: 4, y: 5.42, isInlet: true, zone: 'drying', zPositions: INLET_Z },
  { index: 5, y: 6.06, isInlet: false, zone: 'drying', zPositions: EXHAUST_Z },
  { index: 6, y: 6.7, isInlet: true, zone: 'drying', zPositions: INLET_Z },
  { index: 7, y: 7.34, isInlet: false, zone: 'drying', zPositions: EXHAUST_Z },
  { index: 8, y: 7.98, isInlet: true, zone: 'drying', zPositions: INLET_Z },
  { index: 9, y: 8.62, isInlet: false, zone: 'drying', zPositions: EXHAUST_Z },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Overview',
    shortLabel: 'Overview',
    position: [-4.4, 6.5, 22.8],
    target: [0.0, 5.65, 0.0],
    accent: 'cyan',
    title: 'Perry S610 Dryer',
    subtitle: 'Continuous Mixed-Flow Architecture',
    description:
      'Modular galvanized steel column featuring ledge-free tapered air ducts, 70/30 drying-to-cooling split, twin-burner heat chamber, and induced-draft axial fans.',
    specs: [
      { label: 'Capacity', value: '20.0 t/h' },
      { label: 'Moisture Drop', value: '18% → 13%' },
      { label: 'Column Split', value: '70 / 30 %' },
      { label: 'Power Demand', value: '46 kW' },
    ],
  },
  {
    id: 'buffer',
    label: 'Top Buffer',
    shortLabel: 'Buffer',
    position: [-2.8, 10.7, 7.6],
    target: [0.0, 10.05, 0.1],
    accent: 'gold',
    title: 'Wet-Grain Buffer Hopper',
    subtitle: 'Continuous Gravity Feed',
    description:
      'Overhead reserve hopper maintains a constant head of incoming wet grain above the top duct tier, sealing airflow and preventing column starvation.',
    specs: [
      { label: 'Inlet Feed', value: 'Rotary Spreader' },
      { label: 'Level Control', value: 'Capacitive Probe' },
      { label: 'Inlet Moisture', value: '18.0 % MC' },
      { label: 'Top Duct Gauge', value: '3.0 mm Galv.' },
    ],
  },
  {
    id: 'drying',
    label: 'Drying Zone',
    shortLabel: 'Drying 70%',
    position: [-2.1, 6.85, 8.6],
    target: [0.0, 6.75, 0.2],
    accent: 'amber',
    title: 'Upper Drying Zone (70%)',
    subtitle: 'Warm Mixed-Flow Evaporation',
    description:
      'Seven staggered tiers of tapered inverted-conical galvanized ducts distribute heated air uniformly, passing co- and counter-current through the descending grain.',
    specs: [
      { label: 'Zone Height', value: '4.90 m (70%)' },
      { label: 'Duct Tiers', value: '7 Staggered' },
      { label: 'Hot Air Temp', value: '110 °C' },
      { label: 'Column Steel', value: '2.0 mm Galv.' },
    ],
  },
  {
    id: 'cooling',
    label: 'Cooling Zone',
    shortLabel: 'Cooling 30%',
    position: [-2.0, 3.55, 7.6],
    target: [0.0, 3.3, 0.2],
    accent: 'cyan',
    title: 'Lower Cooling Zone (30%)',
    subtitle: 'Ambient Air Stabilization',
    description:
      'Isolated below an adjustable plenum damper, crisp ambient air enters via side louvers and draws residual heat from the dried grain prior to safe storage discharge.',
    specs: [
      { label: 'Zone Height', value: '2.10 m (30%)' },
      { label: 'Duct Tiers', value: '3 Staggered' },
      { label: 'Ambient Inlet', value: '22 °C' },
      { label: 'Exit Grain', value: 'Ambient +3 °C' },
    ],
  },
  {
    id: 'discharge',
    label: 'Discharge',
    shortLabel: 'Discharge',
    position: [2.8, 2.05, 6.8],
    target: [0.75, 1.25, 0.05],
    accent: 'cyan',
    title: 'Shutter Discharge & Conveyor',
    subtitle: 'Pneumatic Metering System',
    description:
      'Reciprocating pneumatic shutter plates meter cooled grain evenly across the full column cross-section into the bottom hopper and enclosed chain-and-flight conveyor.',
    specs: [
      { label: 'Actuation', value: 'Pneumatic Slide' },
      { label: 'Conveyor', value: 'Chain & Flight' },
      { label: 'Discharge MC', value: '13.0 %' },
      { label: 'Flow Rate', value: '20.0 t/h' },
    ],
  },
  {
    id: 'heat',
    label: 'Heat Chamber',
    shortLabel: 'Burner',
    position: [-7.8, 5.9, 6.8],
    target: [-3.55, 5.95, 0.0],
    accent: 'amber',
    title: 'Heat Chamber & Inlet Plenum',
    subtitle: 'Twin Modulating Burners',
    description:
      'Insulated stainless combustion chamber feeds evenly blended 110 °C air into the upper hot-air plenum, while lower louvers supply clean ambient cooling air.',
    specs: [
      { label: 'Burners', value: '2× Modulating' },
      { label: 'Fuel', value: 'Diesel / Gas' },
      { label: 'Plenum Temp', value: '110 °C PID' },
      { label: 'Draft Mode', value: 'Negative Press.' },
    ],
  },
  {
    id: 'fans',
    label: 'Axial Fans',
    shortLabel: 'Fans',
    position: [8.0, 5.8, 7.2],
    target: [3.2, 5.65, 0.0],
    accent: 'cyan',
    title: 'Exhaust Plenum & Axial Fans',
    subtitle: 'Induced-Draft Extraction',
    description:
      'Three high-efficiency axial fans mounted on flanged transitions pull moisture-laden warm air from the upper plenum and spent cooling air from the lower chamber.',
    specs: [
      { label: 'Fan Array', value: '3× Axial (7-Blade)' },
      { label: 'Drying Fans', value: '2× Ø1.28 m' },
      { label: 'Cooling Fan', value: '1× Ø1.08 m' },
      { label: 'Control', value: 'VFD / PLC' },
    ],
  },
];

export const ANNOTATIONS: AnnotationDef[] = [
  {
    id: 'buffer',
    index: '01',
    label: 'Buffer Hopper',
    position: [0.0, 10.25, 1.15],
    accent: 'gold',
  },
  {
    id: 'drying',
    index: '02',
    label: 'Drying Zone · 70%',
    position: [0.0, 6.85, 1.15],
    accent: 'amber',
  },
  {
    id: 'cooling',
    index: '03',
    label: 'Cooling Zone · 30%',
    position: [0.0, 3.3, 1.15],
    accent: 'cyan',
  },
  {
    id: 'discharge',
    index: '04',
    label: 'Discharge & Conveyor',
    position: [1.1, 1.05, 0.95],
    accent: 'cyan',
  },
  {
    id: 'heat',
    index: '05',
    label: 'Heat Chamber',
    position: [-4.15, 6.2, 0.95],
    accent: 'amber',
  },
  {
    id: 'fans',
    index: '06',
    label: 'Axial Exhaust Fans',
    position: [3.95, 5.65, 0.75],
    accent: 'cyan',
  },
];
