import {
  Scene,
  TransformNode,
  MeshBuilder,
  PBRMaterial,
  StandardMaterial,
  Color3,
  Vector3,
  SceneLoader,
  Mesh
} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

export interface WeaponRig {
  gunMesh: TransformNode;
  muzzleNode: TransformNode;
}

// Configurable First-Person Weapon Parameters (Easily adjustable)
export const WEAPON_CONFIG = {
  WEAPON_SCALE: 0.16,                // Normalizes 4.2m raw GLB to ~0.67m FPS viewmodel size
  WEAPON_POSITION_X: 0.22,           // Lower-right screen offset
  WEAPON_POSITION_Y: -0.22,          // Below screen center
  WEAPON_POSITION_Z: 0.48,           // Forward from camera viewpoint
  WEAPON_ROTATION_X: -0.02,          // Slight upward barrel elevation
  WEAPON_ROTATION_Y: -Math.PI / 2,   // -90 deg: points barrel forward away from player towards crosshair
  WEAPON_ROTATION_Z: 0.0,
  MUZZLE_DEBUG_MODE: true            // Enabled temporary visual muzzle indicator at barrel opening
};

export class WeaponModelLoader {
  private scene: Scene;

  constructor(scene: Scene) {
    this.scene = scene;
  }

  /**
   * Loads the appropriate GLB weapon model for the given level.
   * Level 1: Gun.glb (Kitsune Tactical .45)
   * Level 2: weaponshumansfirefightlmg.glb (Firefight LMG Heavy Weapon)
   */
  public async loadWeaponForLevel(levelNum: number = 1): Promise<WeaponRig> {
    if (levelNum === 2) {
      const lmgPaths = [
        '/weaponshumansfirefightlmg.glb',
        '/assets/weapons/weaponshumansfirefightlmg.glb',
        '/assets/weapons/lmg.glb',
        '/assets/weapons/rifle.glb'
      ];

      for (const path of lmgPaths) {
        try {
          const result = await SceneLoader.ImportMeshAsync('', '', path, this.scene);
          if (result.meshes && result.meshes.length > 0) {
            const glGun = new TransformNode('GLGun_LMG', this.scene);
            result.meshes[0].parent = glGun;

            for (const mesh of result.meshes) {
              mesh.isPickable = false;
            }

            // Calculate bounding box to normalize LMG model size
            const bounds = result.meshes[0].getHierarchyBoundingVectors(true);
            const size = bounds.max.subtract(bounds.min);
            const maxDim = Math.max(size.x, size.y, size.z);
            const targetLength = 0.85; // Standard FPS LMG length ~0.85m
            const scaleFactor = maxDim > 0 ? targetLength / maxDim : 0.2;

            glGun.scaling = new Vector3(scaleFactor, scaleFactor, scaleFactor);
            
            // Orient LMG so barrel points forward towards crosshair (+Z) and stock points back at player
            glGun.rotation = new Vector3(-0.02, Math.PI / 2, 0);

            // Place muzzle at the physical forward tip of the barrel
            const gunMesh = result.meshes.length > 1 ? result.meshes[1] : result.meshes[0];
            const muzzleNode = new TransformNode('Muzzle_LMG', this.scene);
            muzzleNode.parent = gunMesh;

            const localBounds = gunMesh.getBoundingInfo().boundingBox;
            muzzleNode.position = new Vector3(
              localBounds.maximum.x,
              (localBounds.maximum.y + localBounds.minimum.y) * 0.5,
              (localBounds.maximum.z + localBounds.minimum.z) * 0.5
            );

            console.log(`[WeaponLoader] Loaded Level 2 Heavy Weapon (Firefight LMG) oriented forward from: ${path}`);
            return { gunMesh: glGun, muzzleNode };
          }
        } catch (e) {
          console.warn(`[WeaponLoader] Could not load LMG from ${path}:`, e);
        }
      }
    }

    // Default: Level 1 (Gun.glb)
    return this.loadWeapon();
  }

  /**
   * Attempts to load user GLB weapon (Gun.glb).
   * Attaches to first-person viewmodel hierarchy (Camera -> WeaponHolder -> GLGun -> Muzzle)
   * with normalized scale, orientation, and barrel tip alignment.
   */
  public async loadWeapon(): Promise<WeaponRig> {
    const candidatePaths = [
      '/Gun.glb',
      '/gun.glb',
      '/assets/weapons/gun.glb',
      '/assets/weapons/Gun.glb',
      '/assets/weapons/rifle.glb',
      '/assets/weapons/weapon.glb',
      '/assets/weapons/pistol.glb'
    ];

    for (const path of candidatePaths) {
      try {
        const result = await SceneLoader.ImportMeshAsync('', '', path, this.scene);
        if (result.meshes && result.meshes.length > 0) {
          // 1. Create GLGun root TransformNode
          const glGun = new TransformNode('GLGun', this.scene);
          result.meshes[0].parent = glGun;

          // Prevent player viewmodel meshes from intercepting shooting raycasts
          for (const mesh of result.meshes) {
            mesh.isPickable = false;
          }

          // 2. Apply configurable first-person scale and base rotation
          glGun.scaling = new Vector3(
            WEAPON_CONFIG.WEAPON_SCALE,
            WEAPON_CONFIG.WEAPON_SCALE,
            WEAPON_CONFIG.WEAPON_SCALE
          );
          glGun.rotation = new Vector3(
            WEAPON_CONFIG.WEAPON_ROTATION_X,
            WEAPON_CONFIG.WEAPON_ROTATION_Y,
            WEAPON_CONFIG.WEAPON_ROTATION_Z
          );

          // 3. Create Muzzle TransformNode at the exact physical barrel opening vertex
          const gunMesh = result.meshes.length > 1 ? result.meshes[1] : result.meshes[0];
          const muzzleNode = new TransformNode('Muzzle', this.scene);
          muzzleNode.parent = gunMesh;
          muzzleNode.position = new Vector3(-2.10, -0.039, -0.98);

          // 4. Temporary Muzzle Debug Marker (Glowing sphere at barrel tip)
          if (WEAPON_CONFIG.MUZZLE_DEBUG_MODE) {
            const debugSphere = MeshBuilder.CreateSphere('MuzzleDebugMarker', { diameter: 0.15 }, this.scene);
            const debugMat = new StandardMaterial('MuzzleDebugMat', this.scene);
            debugMat.emissiveColor = new Color3(1.0, 0.0, 1.0); // Bright Magenta
            debugMat.disableLighting = true;
            debugSphere.material = debugMat;
            debugSphere.isPickable = false;
            debugSphere.parent = muzzleNode;
          }

          console.log(`[WeaponLoader] Loaded and rigged custom GLB weapon with Muzzle at barrel tip from: ${path}`);
          return { gunMesh: glGun, muzzleNode };
        }
      } catch (e) {
        console.warn(`[WeaponLoader] Could not load from ${path}:`, e);
      }
    }

    console.log('[WeaponLoader] Generating high-fidelity Cyberpunk FPS weapon viewmodel.');
    return this.generateProceduralTacticalWeapon();
  }

  /**
   * Generates a realistic tactical sci-fi pistol/carbine matching Reference Images 1 & 3.
   * Forward is +Z, Up is +Y, Right is +X.
   */
  private generateProceduralTacticalWeapon(): WeaponRig {
    const gunRoot = new TransformNode('Gun', this.scene);

    // 1. Materials
    const gunMetalMat = new PBRMaterial('GunMetalMat', this.scene);
    gunMetalMat.albedoColor = new Color3(0.14, 0.15, 0.17);
    gunMetalMat.metallic = 0.95;
    gunMetalMat.roughness = 0.25;

    const darkPolymerMat = new PBRMaterial('DarkPolymerMat', this.scene);
    darkPolymerMat.albedoColor = new Color3(0.05, 0.06, 0.07);
    darkPolymerMat.metallic = 0.15;
    darkPolymerMat.roughness = 0.65;

    const chromeMat = new PBRMaterial('ChromeMat', this.scene);
    chromeMat.albedoColor = new Color3(0.75, 0.78, 0.82);
    chromeMat.metallic = 0.98;
    chromeMat.roughness = 0.12;

    const neonGreenMat = new StandardMaterial('NeonGreenLED', this.scene);
    neonGreenMat.emissiveColor = new Color3(0.0, 1.0, 0.4);
    neonGreenMat.disableLighting = true;

    const cyanLEDMat = new StandardMaterial('CyanLED', this.scene);
    cyanLEDMat.emissiveColor = new Color3(0.0, 0.95, 1.0);
    cyanLEDMat.disableLighting = true;

    const sightGlassMat = new PBRMaterial('SightGlassMat', this.scene);
    sightGlassMat.albedoColor = new Color3(0.05, 0.15, 0.2);
    sightGlassMat.alpha = 0.35;
    sightGlassMat.metallic = 0.1;
    sightGlassMat.roughness = 0.05;

    const reticleMat = new StandardMaterial('ReticleMat', this.scene);
    reticleMat.emissiveColor = new Color3(0.0, 1.0, 0.4); // Neon Green Reticle matching Ref 1
    reticleMat.disableLighting = true;

    // 2. Lower Receiver / Frame
    const frame = MeshBuilder.CreateBox('GunFrame', { width: 0.16, height: 0.20, depth: 0.9 }, this.scene);
    frame.position = new Vector3(0, 0, 0);
    frame.material = darkPolymerMat;
    frame.parent = gunRoot;

    // 3. Upper Slide (Milled Tactical Steel)
    const slide = MeshBuilder.CreateBox('GunSlide', { width: 0.15, height: 0.16, depth: 0.85 }, this.scene);
    slide.position = new Vector3(0, 0.14, 0.02);
    slide.material = gunMetalMat;
    slide.parent = gunRoot;

    // Slide Top Chamfer & Vents
    for (let z = -0.15; z <= 0.28; z += 0.09) {
      const ventL = MeshBuilder.CreateBox(`VentL_${z}`, { width: 0.025, height: 0.045, depth: 0.04 }, this.scene);
      ventL.position = new Vector3(-0.076, 0.15, z);
      ventL.material = darkPolymerMat;
      ventL.parent = gunRoot;

      const ventR = MeshBuilder.CreateBox(`VentR_${z}`, { width: 0.025, height: 0.045, depth: 0.04 }, this.scene);
      ventR.position = new Vector3(0.076, 0.15, z);
      ventR.material = darkPolymerMat;
      ventR.parent = gunRoot;
    }

    // 4. Barrel & Tactical Muzzle Compensator
    const barrel = MeshBuilder.CreateCylinder('GunBarrel', { diameter: 0.08, height: 0.45 }, this.scene);
    barrel.rotation.x = Math.PI / 2;
    barrel.position = new Vector3(0, 0.14, 0.55);
    barrel.material = chromeMat;
    barrel.parent = gunRoot;

    const compensator = MeshBuilder.CreateBox('Compensator', { width: 0.14, height: 0.14, depth: 0.18 }, this.scene);
    compensator.position = new Vector3(0, 0.14, 0.72);
    compensator.material = gunMetalMat;
    compensator.parent = gunRoot;

    // 5. Ergonomic Tactical Grip
    const grip = MeshBuilder.CreateBox('GunGrip', { width: 0.14, height: 0.46, depth: 0.20 }, this.scene);
    grip.rotation.x = -0.32;
    grip.position = new Vector3(0, -0.24, -0.22);
    grip.material = darkPolymerMat;
    grip.parent = gunRoot;

    const gripPanelL = MeshBuilder.CreateBox('GripPanelL', { width: 0.018, height: 0.38, depth: 0.16 }, this.scene);
    gripPanelL.rotation.x = -0.32;
    gripPanelL.position = new Vector3(-0.072, -0.24, -0.22);
    gripPanelL.material = gunMetalMat;
    gripPanelL.parent = gunRoot;

    const gripPanelR = MeshBuilder.CreateBox('GripPanelR', { width: 0.018, height: 0.38, depth: 0.16 }, this.scene);
    gripPanelR.rotation.x = -0.32;
    gripPanelR.position = new Vector3(0.072, -0.24, -0.22);
    gripPanelR.material = gunMetalMat;
    gripPanelR.parent = gunRoot;

    // 6. Magazine Floorplate with LED Charge Indicator
    const magBase = MeshBuilder.CreateBox('MagBase', { width: 0.15, height: 0.05, depth: 0.22 }, this.scene);
    magBase.rotation.x = -0.32;
    magBase.position = new Vector3(0, -0.46, -0.30);
    magBase.material = gunMetalMat;
    magBase.parent = gunRoot;

    const magLED = MeshBuilder.CreateBox('MagLED', { width: 0.05, height: 0.02, depth: 0.14 }, this.scene);
    magLED.rotation.x = -0.32;
    magLED.position = new Vector3(0.07, -0.38, -0.27);
    magLED.material = neonGreenMat;
    magLED.parent = gunRoot;

    // 7. Tactical Holographic Reflex Sight (Matching Reference 1 Kitsune Optic)
    const sightBase = MeshBuilder.CreateBox('SightBase', { width: 0.16, height: 0.06, depth: 0.32 }, this.scene);
    sightBase.position = new Vector3(0, 0.24, 0.06);
    sightBase.material = gunMetalMat;
    sightBase.parent = gunRoot;

    const sightHood = MeshBuilder.CreateBox('SightHood', { width: 0.18, height: 0.18, depth: 0.26 }, this.scene);
    sightHood.position = new Vector3(0, 0.35, 0.06);
    sightHood.material = darkPolymerMat;
    sightHood.parent = gunRoot;

    const sightLens = MeshBuilder.CreatePlane('SightLens', { width: 0.14, height: 0.14 }, this.scene);
    sightLens.position = new Vector3(0, 0.35, 0.07);
    sightLens.material = sightGlassMat;
    sightLens.parent = gunRoot;

    const reticleDot = MeshBuilder.CreateDisc('ReticleDot', { radius: 0.01, tessellation: 12 }, this.scene);
    reticleDot.position = new Vector3(0, 0.35, 0.068);
    reticleDot.material = reticleMat;
    reticleDot.parent = gunRoot;

    // 8. Underbarrel Tactical Module
    const tacModule = MeshBuilder.CreateBox('TacModule', { width: 0.12, height: 0.10, depth: 0.35 }, this.scene);
    tacModule.position = new Vector3(0, -0.08, 0.34);
    tacModule.material = darkPolymerMat;
    tacModule.parent = gunRoot;

    const tacLED = MeshBuilder.CreateCylinder('TacLED', { diameter: 0.04, height: 0.02 }, this.scene);
    tacLED.rotation.x = Math.PI / 2;
    tacLED.position = new Vector3(0, -0.08, 0.52);
    tacLED.material = cyanLEDMat;
    tacLED.parent = gunRoot;

    // 9. Muzzle Node
    const muzzleNode = new TransformNode('Muzzle', this.scene);
    muzzleNode.position = new Vector3(0, 0.14, 0.82);
    muzzleNode.parent = gunRoot;

    return { gunMesh: gunRoot, muzzleNode };
  }
}
