export type QualityTier = "mobile" | "tablet" | "desktop";
export type QualityPreference = "auto" | "high" | "eco";

export interface QualityConfig {
  tier: QualityTier;
  maxDpr: number;
  usePostProcessing: boolean;
  shadowMapSize: number;
  dynamicShadowsEveryFrame: boolean;
  proceduralTexSize: 256 | 512;
  cutawayKernelScale: number;
  plantKernelCount: number;
  interiorPointLights: "reduced" | "full";
}

export function detectHardwareTier(): QualityTier {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return "desktop";
  }

  const ua = navigator.userAgent || "";
  const touchPoints = navigator.maxTouchPoints || 0;
  const isIPad =
    /iPad/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1);
  const isPhone =
    /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua) ||
    (window.innerWidth <= 768 && touchPoints > 0);
  const isAndroidTablet = /Android/i.test(ua) && !/Mobile/i.test(ua);

  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const cores = navigator.hardwareConcurrency || 4;

  if (isPhone || (mem !== undefined && mem <= 3) || cores <= 3) {
    return "mobile";
  }
  if (isIPad || isAndroidTablet || (mem !== undefined && mem <= 6) || touchPoints > 1) {
    return "tablet";
  }
  return "desktop";
}

export function getQualityConfig(pref: QualityPreference = "auto"): QualityConfig {
  const detected = detectHardwareTier();
  const tier: QualityTier =
    pref === "high" ? "desktop" : pref === "eco" ? "mobile" : detected;

  if (tier === "mobile") {
    return {
      tier: "mobile",
      maxDpr: 1.25,
      usePostProcessing: false,
      shadowMapSize: 1024,
      dynamicShadowsEveryFrame: false,
      proceduralTexSize: 256,
      cutawayKernelScale: 0.42,
      plantKernelCount: 160,
      interiorPointLights: "reduced",
    };
  }

  if (tier === "tablet") {
    // Tablets render without an offscreen composer target to limit bandwidth use.
    return {
      tier: "tablet",
      maxDpr: 1.4,
      usePostProcessing: false,
      shadowMapSize: 1024,
      dynamicShadowsEveryFrame: false,
      proceduralTexSize: 256,
      cutawayKernelScale: 0.58,
      plantKernelCount: 240,
      interiorPointLights: "reduced",
    };
  }

  return {
    tier: "desktop",
    maxDpr: 1.65,
    usePostProcessing: true,
    shadowMapSize: 2048,
    dynamicShadowsEveryFrame: false,
    proceduralTexSize: 512,
    cutawayKernelScale: 1.0,
    plantKernelCount: 360,
    interiorPointLights: "full",
  };
}
