/**
 * Parametric dimensions and layout coordinates (meters, Y-up) for Perry Interactive 3D.
 *
 * IMPORTANT ENGINEERING NOTE:
 * Exact Perry S219 CAD dimensions and site layouts are NOT publicly verified.
 * All numerical values below are reconstructed proportional estimates based on public
 * Perry S-series descriptions and visual references, isolated here for easy revision
 * or replacement by Blender / Unreal Engine GLB assets.
 */
export interface DryerDimensionsConfig {
  readonly unit: "meters";
  readonly status: "reconstructed";
  readonly note: string;
  readonly shaftWidth: number;
  readonly shaftDepth: number;
  readonly supportHeight: number;
  readonly dischargeHeight: number;
  readonly coolingHeight: number;
  readonly dryingHeight: number;
  readonly bufferHeight: number;
  readonly roofCapHeight: number;
  readonly airPlenumWidth: number;
  readonly airPlenumDepth: number;
}

export const DRYER_DIMENSIONS: DryerDimensionsConfig = {
  unit: "meters",
  status: "reconstructed",
  note: "Preliminary proportional blockout (S219 reference); not official Perry CAD dimensions.",
  shaftWidth: 3.2,
  shaftDepth: 2.4,
  supportHeight: 2.2,
  dischargeHeight: 1.4,
  coolingHeight: 2.4,
  dryingHeight: 6.1,
  bufferHeight: 1.4,
  roofCapHeight: 0.45,
  airPlenumWidth: 1.35,
  airPlenumDepth: 2.1,
};

export const DRYER_ELEVATIONS = {
  supportBaseY: 0,
  dischargeBaseY: DRYER_DIMENSIONS.supportHeight,
  coolingBaseY: DRYER_DIMENSIONS.supportHeight + DRYER_DIMENSIONS.dischargeHeight,
  dryingBaseY:
    DRYER_DIMENSIONS.supportHeight +
    DRYER_DIMENSIONS.dischargeHeight +
    DRYER_DIMENSIONS.coolingHeight,
  bufferBaseY:
    DRYER_DIMENSIONS.supportHeight +
    DRYER_DIMENSIONS.dischargeHeight +
    DRYER_DIMENSIONS.coolingHeight +
    DRYER_DIMENSIONS.dryingHeight,
  roofBaseY:
    DRYER_DIMENSIONS.supportHeight +
    DRYER_DIMENSIONS.dischargeHeight +
    DRYER_DIMENSIONS.coolingHeight +
    DRYER_DIMENSIONS.dryingHeight +
    DRYER_DIMENSIONS.bufferHeight,
} as const;

export const COMPLEX_LAYOUT = {
  intakePitPosition: [-10.8, 0, 0] as const,
  intakeElevatorPosition: [-5.6, 0, 0] as const,
  aspiratorPosition: [-4.1, 0, 0.2] as const,
  dryerPosition: [0, 0, 0] as const,
  controlCabinetPosition: [-2.3, 0, 2.9] as const,
  dischargeElevatorPosition: [4.2, 0, 0] as const,
  bufferSilosPositions: [
    [7.4, 0, -1.9] as const,
    [7.4, 0, 1.9] as const,
  ],
  storageSilosPositions: [
    [12.4, 0, -2.5] as const,
    [12.4, 0, 2.5] as const,
  ],
  loadoutPosition: [17.4, 0, 0] as const,
} as const;
