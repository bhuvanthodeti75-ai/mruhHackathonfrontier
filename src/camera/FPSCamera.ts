import {
  Scene,
  UniversalCamera,
  Vector3
} from '@babylonjs/core';

export class FPSCamera {
  public camera: UniversalCamera;
  private scene: Scene;
  public basePosition: Vector3 = new Vector3(0, 1.7, 0);
  public minZBackward: number = -4.0;
  public maxZForward: number = 0.0;

  // Camera angles (radians)
  public yaw: number = 0;
  public pitch: number = 0;

  // Configurable Hand-Tracking Parameters
  private baseSensitivityX: number = 3.6;
  private baseSensitivityY: number = 2.8;
  public cameraSensitivityX: number = 3.6;
  public cameraSensitivityY: number = 2.8;
  public deadZone: number = 0.025;
  public smoothingSpeed: number = 8.0;

  // Recoil / camera shake offsets
  private shakeOffset: Vector3 = Vector3.Zero();

  public setSensitivityMultiplier(multiplier: number) {
    const m = Math.max(0.2, Math.min(3.0, multiplier));
    this.cameraSensitivityX = this.baseSensitivityX * m;
    this.cameraSensitivityY = this.baseSensitivityY * m;
  }

  // Angle limits
  public maxPitchUp: number = -1.15;   // ~66 deg looking up
  public maxPitchDown: number = 1.0;   // ~57 deg looking down
  public maxYawLeft: number = -1.8;    // ~103 deg looking left
  public maxYawRight: number = 1.8;    // ~103 deg looking right

  // Hand tracking state
  private rawHandX: number = 0.5;
  private rawHandY: number = 0.5;
  private smoothedHandX: number = 0.5;
  private smoothedHandY: number = 0.5;
  private neutralX: number = 0.5;
  private neutralY: number = 0.5;
  private isCalibrated: boolean = false;
  private hasTrackedHand: boolean = false;
  private handYaw: number = 0;
  private handPitch: number = 0;

  // Mouse input offset (backup)
  private mouseYaw: number = 0;
  private mousePitch: number = 0;

  // Keyboard state for backward-only defensive movement
  private keys: { [key: string]: boolean } = {};

  constructor(scene: Scene, canvas: HTMLCanvasElement) {
    this.scene = scene;
    this.camera = new UniversalCamera('FPSCamera', this.basePosition.clone(), this.scene);
    this.camera.fov = 1.05;
    this.camera.minZ = 0.05;
    this.camera.maxZ = 400;

    // Clear default Babylon input controls so we have full programmatic control
    this.camera.inputs.clear();

    this.setupMouseLook(canvas);
    this.setupMovement();
  }

  private setupMouseLook(canvas: HTMLCanvasElement) {
    canvas.addEventListener('click', () => {
      if (document.pointerLockElement !== canvas) {
        canvas.requestPointerLock();
      }
    });

    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === canvas) {
        const sensitivity = 0.0022;
        this.mouseYaw += e.movementX * sensitivity;
        this.mousePitch += e.movementY * sensitivity;

        this.mousePitch = Math.max(this.maxPitchUp, Math.min(this.maxPitchDown, this.mousePitch));
        this.mouseYaw = Math.max(this.maxYawLeft, Math.min(this.maxYawRight, this.mouseYaw));
      }
    });
  }

  private setupMovement() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  /**
   * Calibrates neutral hand position to the specified coordinates.
   */
  public calibrateHand(handX: number, handY: number) {
    this.neutralX = handX;
    this.neutralY = handY;
    this.smoothedHandX = handX;
    this.smoothedHandY = handY;
    this.isCalibrated = true;
  }

  /**
   * Resets calibration state so the next detected hand position establishes the neutral position.
   */
  public resetCalibration() {
    this.isCalibrated = false;
    this.hasTrackedHand = false;
  }

  /**
   * Receives real-time optical hand position from HandTracker.
   * Hand coordinates:
   * rawHandX (0 = left, 1 = right in user view)
   * rawHandY (0 = down, 1 = up in user view)
   */
  public updateHandAim(rawHandX: number, rawHandY: number, hasHand: boolean) {
    if (!hasHand) {
      this.hasTrackedHand = false;
      return;
    }

    this.rawHandX = rawHandX;
    this.rawHandY = rawHandY;

    if (!this.isCalibrated) {
      this.calibrateHand(rawHandX, rawHandY);
    } else if (!this.hasTrackedHand) {
      // Smoothly re-acquire tracking without position jump
      this.smoothedHandX = rawHandX;
      this.smoothedHandY = rawHandY;
    }

    this.hasTrackedHand = true;
  }

  /**
   * Main per-frame update loop:
   * 1. Interpolates hand position coordinates smoothly
   * 2. Computes delta from calibrated neutral position
   * 3. Applies dead zone filter
   * 4. Maps delta to camera yaw and pitch
   * 5. Clamps angles and applies rotation to Babylon.js Camera
   * 6. Forces camera world matrix update so child Gun/WeaponHolder follow synchronously
   */
  public update(deltaTime: number) {
    if (this.hasTrackedHand && this.isCalibrated) {
      // 1. Temporal Smoothing on Hand Coordinates (Exponential filter)
      const factor = 1 - Math.exp(-this.smoothingSpeed * deltaTime);
      this.smoothedHandX += (this.rawHandX - this.smoothedHandX) * factor;
      this.smoothedHandY += (this.rawHandY - this.smoothedHandY) * factor;

      // 2. Relative delta from neutral position
      const deltaX = this.smoothedHandX - this.neutralX; // > 0 means hand moved right
      const deltaY = this.smoothedHandY - this.neutralY; // > 0 means hand moved up

      // 3. Dead Zone Filter
      let effectiveDeltaX = 0;
      let effectiveDeltaY = 0;

      if (Math.abs(deltaX) > this.deadZone) {
        effectiveDeltaX = deltaX - Math.sign(deltaX) * this.deadZone;
      }
      if (Math.abs(deltaY) > this.deadZone) {
        effectiveDeltaY = deltaY - Math.sign(deltaY) * this.deadZone;
      }

      // 4. Map to Camera Yaw & Pitch
      // Hand moved right -> positive yaw (camera rotates right)
      // Hand moved left -> negative yaw (camera rotates left)
      // Hand moved up -> negative pitch in Babylon.js (camera looks up)
      // Hand moved down -> positive pitch in Babylon.js (camera looks down)
      this.handYaw = effectiveDeltaX * this.cameraSensitivityX;
      this.handPitch = -effectiveDeltaY * this.cameraSensitivityY;
    }

    // Decay shakeOffset smoothly over time
    const decayFactor = Math.exp(-22 * deltaTime);
    this.shakeOffset.scaleInPlace(decayFactor);

    // Combine hand orientation, backup mouse look, and camera shake offset
    this.yaw = this.handYaw + this.mouseYaw + this.shakeOffset.x;
    this.pitch = this.handPitch + this.mousePitch + this.shakeOffset.y;

    // 5. Clamp camera angles to defensive FPS viewing frustum
    this.pitch = Math.max(this.maxPitchUp, Math.min(this.maxPitchDown, this.pitch));
    this.yaw = Math.max(this.maxYawLeft, Math.min(this.maxYawRight, this.yaw));

    // 6. Apply rotation to Babylon Camera
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    // Ensure camera world matrix updates immediately for child view-model (WeaponHolder -> Gun)
    this.camera.computeWorldMatrix();

    // Defensive backward/forward movement (keyboard S/W)
    const moveSpeed = 3.0;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) {
      this.camera.position.z -= moveSpeed * deltaTime;
      if (this.camera.position.z < this.minZBackward) {
        this.camera.position.z = this.minZBackward;
      }
    } else if (this.keys['KeyW'] || this.keys['ArrowUp']) {
      if (this.camera.position.z < this.maxZForward) {
        this.camera.position.z += moveSpeed * deltaTime;
        if (this.camera.position.z > this.maxZForward) {
          this.camera.position.z = this.maxZForward;
        }
      }
    }

    this.camera.position.x = 0;
    this.camera.position.y = 1.7;
  }

  public addCameraShake(intensity: number = 0.015) {
    const shakeX = (Math.random() - 0.5) * intensity;
    const shakeY = (Math.random() - 0.5) * intensity;
    this.shakeOffset.x += shakeX;
    this.shakeOffset.y += shakeY;
  }
}

