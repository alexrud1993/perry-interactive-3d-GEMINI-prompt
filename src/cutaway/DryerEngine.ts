import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { ANNOTATIONS, CAMERA_PRESETS, type ZoneId } from './constants';
import { createMaterialLibrary } from './textures';
import { createStudioEnvironment } from './environment';
import { buildDryerAssembly } from './buildDryer';
import { createGrainSystem } from './grainSystem';
import { createAirflowSystem } from './airflowSystem';
import { getQualityConfig, type QualityConfig, type QualityPreference } from '../utils/qualityTier';

export interface ProjectedPin {
  id: ZoneId;
  x: number;
  y: number;
  visible: boolean;
}

export interface EngineCallbacks {
  onCutawayProgress?: (value: number) => void;
  onPinsUpdate?: (pins: ProjectedPin[]) => void;
  onContextLost?: () => void;
  onReady?: () => void;
}

export class DryerEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private collisionRaycaster = new THREE.Raycaster();
  private collisionDirection = new THREE.Vector3();
  private lastCollisionCameraPosition = new THREE.Vector3(Number.POSITIVE_INFINITY, 0, 0);
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private bokehPass: BokehPass | null = null;
  private renderTarget: THREE.WebGLRenderTarget | null = null;
  private quality: QualityConfig;
  private pageHidden = false;
  private lastShadowCutaway = -1;

  private mats: ReturnType<typeof createMaterialLibrary>;
  private studio: ReturnType<typeof createStudioEnvironment>;
  private dryer: ReturnType<typeof buildDryerAssembly>;
  private grain: ReturnType<typeof createGrainSystem>;
  private airflow: ReturnType<typeof createAirflowSystem>;

  private callbacks: EngineCallbacks;
  private rafId = 0;
  private lastTime = 0;
  private simTime = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  // Interactive state
  private targetCutaway = 0.78;
  private currentCutaway = 0.04;
  private introActive = true;
  private introElapsed = 0;
  private running = true;
  private airflowOn = true;
  private grainOn = true;
  private dofOn = false;
  private showPins = false;
  private contextLost = false;
  private reducedMotion = false;

  // Smooth camera transition
  private camTransition: {
    startPos: THREE.Vector3;
    endPos: THREE.Vector3;
    startTarget: THREE.Vector3;
    endTarget: THREE.Vector3;
    t: number;
    duration: number;
  } | null = null;

  private projVec = new THREE.Vector3();
  private pinsBuffer: ProjectedPin[] = ANNOTATIONS.map((a) => ({
    id: a.id,
    x: 0,
    y: 0,
    visible: false,
  }));

  constructor(
    container: HTMLElement,
    callbacks: EngineCallbacks = {},
    qualityPref: QualityPreference = 'auto',
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.quality = getQualityConfig(qualityPref);
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (this.reducedMotion) {
      this.introActive = false;
      this.currentCutaway = 0.78;
      this.targetCutaway = 0.78;
    }

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality.maxDpr, 2);

    // Renderer (native MSAA backbuffer; shadowMap.autoUpdate disabled to avoid redrawing static shadows every frame)
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.86;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    container.appendChild(this.renderer.domElement);

    // Scene & Camera (adapt initial distance slightly for narrower/portrait viewports)
    this.scene = new THREE.Scene();
    const overview = CAMERA_PRESETS[0];
    const aspect = width / height;
    const aspectScale = aspect < 1.15 ? 1.15 / Math.max(aspect, 0.55) : 1.0;
    this.camera = new THREE.PerspectiveCamera(36, aspect, 0.15, 180);
    const basePos = new THREE.Vector3(...overview.position);
    const baseTarget = new THREE.Vector3(...overview.target);
    this.camera.position.copy(baseTarget).add(basePos.sub(baseTarget).multiplyScalar(aspectScale));

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...overview.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.rotateSpeed = 0.65;
    this.controls.zoomSpeed = 0.85;
    this.controls.panSpeed = 0.65;
    this.controls.minDistance = 3.8;
    this.controls.maxDistance = 42;
    this.controls.maxPolarAngle = Math.PI * 0.492;
    this.controls.minPolarAngle = 0.12;
    this.controls.touches.ONE = THREE.TOUCH.ROTATE;
    this.controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 0.42;
    this.controls.update();

    // Cancel camera preset glide on user interaction
    this.controls.addEventListener('start', () => {
      this.camTransition = null;
    });

    // Build procedural PBR assets & assemblies (cached textures + adaptive mobile/iPad budget)
    this.mats = createMaterialLibrary(this.quality.proceduralTexSize);
    this.studio = createStudioEnvironment(this.scene, this.renderer, this.mats, {
      shadowMapSize: this.quality.shadowMapSize,
      reducedLights: this.quality.interiorPointLights === 'reduced',
    });
    this.dryer = buildDryerAssembly(this.mats);
    this.grain = createGrainSystem(this.mats, this.quality.cutawayKernelScale);
    this.airflow = createAirflowSystem();

    this.scene.add(this.dryer.root);
    this.scene.add(this.grain.group);
    this.scene.add(this.airflow.group);

    // Keep the half-float composer off lower-tier devices; allocate it lazily if DOF is enabled.
    if (this.quality.usePostProcessing) {
      this.ensurePostProcessing();
    }

    // ResizeObserver & background tab throttle
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    document.addEventListener('visibilitychange', this.handleVisibility);

    // First frame at closed state before smooth intro reveal
    this.dryer.update(0, 0, this.currentCutaway, true, true);
    this.airflow.update(0, 0, true, true, this.currentCutaway);

    this.lastTime = performance.now();
    this.callbacks.onReady?.();
    this.loop(this.lastTime);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.callbacks.onContextLost?.();
  };

  private handleVisibility = () => {
    this.pageHidden = document.hidden;
    if (!this.pageHidden) {
      this.lastTime = performance.now();
    }
  };

  private ensurePostProcessing() {
    if (this.composer) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality.maxDpr, 2);

    this.renderTarget = new THREE.WebGLRenderTarget(width * dpr, height * dpr, {
      type: THREE.HalfFloatType,
      samples: 2,
    });
    this.composer = new EffectComposer(this.renderer, this.renderTarget);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(width, height);

    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.08, 0.36, 1.18);
    this.composer.addPass(this.bloomPass);

    this.bokehPass = new BokehPass(this.scene, this.camera, {
      focus: this.camera.position.distanceTo(this.controls.target),
      aperture: 0.00016,
      maxblur: 0.0038,
    });
    this.bokehPass.enabled = this.dofOn;
    this.composer.addPass(this.bokehPass);

    const outputPass = new OutputPass();
    this.composer.addPass(outputPass);
  }

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality.maxDpr, 2);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    if (this.composer && this.bloomPass) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(width, height);
      this.bloomPass.resolution.set(width, height);
    }
  }

  public setCutaway(value: number, immediate = false) {
    this.introActive = false;
    this.targetCutaway = THREE.MathUtils.clamp(value, 0, 1);
    if (immediate) this.currentCutaway = this.targetCutaway;
  }

  public setRunning(running: boolean) {
    this.running = running;
  }

  public setAirflow(on: boolean) {
    this.airflowOn = on;
  }

  public setGrain(on: boolean) {
    this.grainOn = on;
  }

  public setAutoOrbit(on: boolean) {
    this.controls.autoRotate = on;
  }

  public setDof(on: boolean) {
    this.dofOn = on;
    if (on && !this.composer) {
      this.ensurePostProcessing();
    }
    if (this.bokehPass) {
      this.bokehPass.enabled = on;
    }
  }

  public capturePng(onDone?: () => void): void {
    if (this.contextLost) return;
    if (this.composer && (this.quality.usePostProcessing || this.dofOn)) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.renderer.domElement.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'perry-savannah-cutaway-3d.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      onDone?.();
    }, 'image/png');
  }

  public setShowPins(on: boolean) {
    this.showPins = on;
    if (on) this.projectPins();
  }

  public focusPreset(id: ZoneId) {
    const preset = CAMERA_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    const aspect = this.container.clientWidth / Math.max(1, this.container.clientHeight);
    const scale = id === 'overview' && aspect < 1.15 ? 1.15 / Math.max(aspect, 0.55) : 1.0;
    const endTarget = new THREE.Vector3(...preset.target);
    const endPos = new THREE.Vector3(...preset.position)
      .sub(endTarget)
      .multiplyScalar(scale)
      .add(endTarget);
    if (this.reducedMotion) {
      this.camTransition = null;
      this.camera.position.copy(endPos);
      this.controls.target.copy(endTarget);
      this.controls.update();
      return;
    }
    this.camTransition = {
      startPos: this.camera.position.clone(),
      endPos,
      startTarget: this.controls.target.clone(),
      endTarget,
      t: 0,
      duration: 1.05,
    };
  }

  private projectPins() {
    if (!this.callbacks.onPinsUpdate) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    for (let i = 0; i < ANNOTATIONS.length; i++) {
      const a = ANNOTATIONS[i];
      this.projVec.set(a.position[0], a.position[1], a.position[2]);
      this.projVec.project(this.camera);
      const px = (this.projVec.x * 0.5 + 0.5) * w;
      const py = (-this.projVec.y * 0.5 + 0.5) * h;
      const sparseMobilePin = w < 600 && i % 2 === 1;
      const visible =
        !sparseMobilePin &&
        this.projVec.z > -1 &&
        this.projVec.z < 1 &&
        px > 26 &&
        px < w - 26 &&
        py > 94 &&
        py < h - 138;
      this.pinsBuffer[i].x = px;
      this.pinsBuffer[i].y = py;
      this.pinsBuffer[i].visible = visible;
    }
    this.callbacks.onPinsUpdate(this.pinsBuffer);
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);
    if (this.pageHidden || this.contextLost) return;

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    if (this.running) {
      this.simTime += dt;
    }

    // Smooth intro reveal: galvanized steel panels smoothly open & fade into glass
    if (this.introActive) {
      this.introElapsed += dt;
      const delay = 0.35;
      const dur = 2.3;
      if (this.introElapsed > delay) {
        const u = Math.min(1, (this.introElapsed - delay) / dur);
        // Smooth cubic ease-in-out
        const eased = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        this.currentCutaway = THREE.MathUtils.lerp(0.04, 0.78, eased);
        this.targetCutaway = this.currentCutaway;
        this.callbacks.onCutawayProgress?.(this.currentCutaway);
        if (u >= 1) {
          this.introActive = false;
          this.targetCutaway = 0.78;
        }
      }
    } else {
      // Silky damped tracking of user slider
      const diff = this.targetCutaway - this.currentCutaway;
      if (Math.abs(diff) > 0.0004) {
        this.currentCutaway += diff * (1 - Math.exp(-dt * 11));
      } else {
        this.currentCutaway = this.targetCutaway;
      }
    }

    // Smooth camera preset glide
    if (this.camTransition) {
      const tr = this.camTransition;
      tr.t = Math.min(1, tr.t + dt / tr.duration);
      const ease = 1 - Math.pow(1 - tr.t, 3);
      this.camera.position.lerpVectors(tr.startPos, tr.endPos, ease);
      this.controls.target.lerpVectors(tr.startTarget, tr.endTarget, ease);
      if (tr.t >= 1) this.camTransition = null;
    }

    this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x, -42, 42);
    this.controls.target.y = THREE.MathUtils.clamp(this.controls.target.y, 0.25, 34);
    this.controls.target.z = THREE.MathUtils.clamp(this.controls.target.z, -28, 28);
    this.controls.update();
    // Collision guard — keep the camera from tunnelling *inside* the solid dryer
    // geometry, but never glue it to the shell and never block zoom-out.
    // The ray is cast from the orbit target (which sits at the column centre)
    // toward the camera; the first hit is the near shell surface. The camera is
    // allowed to sit at ANY distance outside that surface, so the user can always
    // orbit and zoom freely (including all the way back to the overview preset).
    // We only push the camera OUT (never pull it in) when it has actually
    // penetrated past the surface (camera distance < surface distance).
    if (this.camera.position.distanceToSquared(this.lastCollisionCameraPosition) > 0.0025) {
      this.lastCollisionCameraPosition.copy(this.camera.position);
      this.collisionDirection.subVectors(this.camera.position, this.controls.target);
      const distance = this.collisionDirection.length();
      this.collisionDirection.normalize();
      this.collisionRaycaster.set(this.controls.target, this.collisionDirection);
      this.collisionRaycaster.near = 0.001;
      this.collisionRaycaster.far = Math.max(this.controls.maxDistance, distance + 1);
      const hit = this.collisionRaycaster.intersectObject(this.dryer.root, true)[0];
      if (hit && distance < hit.distance - 0.35) {
        const safe = Math.max(distance, hit.distance + 0.65, this.controls.minDistance);
        this.camera.position
          .copy(this.controls.target)
          .addScaledVector(this.collisionDirection, safe);
        this.controls.update();
      }
    }

    // Update dynamic DOF focus distance to track orbit target
    if (this.dofOn && this.bokehPass) {
      const dist = this.camera.position.distanceTo(this.controls.target);
      const uniforms = this.bokehPass.uniforms as Record<string, { value: number }>;
      if (uniforms.focus) uniforms.focus.value = dist;
    }

    // Re-bake directional shadow map ONLY when cutaway panel positions actually changed
    if (Math.abs(this.currentCutaway - this.lastShadowCutaway) > 0.002) {
      this.renderer.shadowMap.needsUpdate = true;
      this.lastShadowCutaway = this.currentCutaway;
    }

    // Update 3D subsystems
    this.studio.update(this.simTime, this.airflowOn, this.running);
    this.dryer.update(this.simTime, dt, this.currentCutaway, this.running, this.airflowOn);
    this.grain.update(this.simTime, dt, this.running, this.grainOn);
    this.airflow.update(this.simTime, dt, this.running, this.airflowOn, this.currentCutaway);

    if (this.composer && (this.quality.usePostProcessing || this.dofOn)) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.showPins) {
      this.projectPins();
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.dryer.dispose();
    this.grain.dispose();
    this.airflow.dispose();
    this.studio.dispose();
    this.mats.dispose();
    this.renderTarget?.dispose();
    this.composer?.dispose();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
