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

export interface HumanoidEnemyRig {
  root: TransformNode;
  headMesh: Mesh;
  bodyMesh: Mesh;
  leftLeg: TransformNode;
  rightLeg: TransformNode;
  leftArm: TransformNode;
  rightArm: TransformNode;
}

export class EnemyModelLoader {
  private scene: Scene;

  constructor(scene: Scene) {
    this.scene = scene;
  }

  /**
   * Loads alien1.glb and alien2.glb randomly / alternatingly for each spawned enemy.
   * Configures normalized 2m scale, hitboxes (head/body), and animations.
   */
  public async loadEnemyModel(id: number): Promise<HumanoidEnemyRig> {
    // Alternating between alien1.glb and alien2.glb
    const alienPaths = (id % 2 === 1)
      ? ['/alien1.glb', '/assets/enemies/alien1.glb', '/alien2.glb']
      : ['/alien2.glb', '/assets/enemies/alien2.glb', '/alien1.glb'];

    for (const path of alienPaths) {
      try {
        const result = await SceneLoader.ImportMeshAsync('', '', path, this.scene);
        if (result.meshes && result.meshes.length > 0) {
          const rootNode = new TransformNode(`EnemyRoot_${id}`, this.scene);
          
          // Container root for the alien model
          const modelHolder = new TransformNode(`AlienModelHolder_${id}`, this.scene);
          modelHolder.parent = rootNode;
          result.meshes[0].parent = modelHolder;

          // Compute bounding box to normalize alien height to imposing 3.8 meters
          const bounds = result.meshes[0].getHierarchyBoundingVectors(true);
          const size = bounds.max.subtract(bounds.min);
          const rawHeight = Math.max(size.y, size.z, 0.1);
          const targetHeight = 3.8; // Imposing, large alien stature
          const scaleFactor = targetHeight / rawHeight;

          modelHolder.scaling = new Vector3(scaleFactor, scaleFactor, scaleFactor);
          // Base orientation facing forward (+Z in root coordinate space)
          modelHolder.rotation.y = 0;

          // If model has animations, start walk/idle animation
          if (result.animationGroups && result.animationGroups.length > 0) {
            result.animationGroups.forEach((anim) => {
              anim.start(true);
            });
          }

          // Create scaled Body Hitbox (Chest/Torso/Legs)
          const bodyBox = MeshBuilder.CreateBox(`Enemy_Body_${id}`, { width: 1.6, height: 2.4, depth: 1.4 }, this.scene);
          bodyBox.position = new Vector3(0, 1.5, 0);
          bodyBox.isVisible = false;
          bodyBox.isPickable = true;
          bodyBox.parent = rootNode;

          // Create scaled Head Hitbox (Critical Headshot Zone)
          const headBox = MeshBuilder.CreateBox(`Enemy_Head_${id}`, { width: 0.9, height: 0.9, depth: 0.9 }, this.scene);
          headBox.position = new Vector3(0, 3.1, 0);
          headBox.isVisible = false;
          headBox.isPickable = true;
          headBox.parent = rootNode;

          // Ensure all submeshes forward hit detection to this enemy id
          for (const mesh of result.meshes) {
            mesh.name = `${mesh.name}_${id}`;
            mesh.isPickable = true;
          }

          console.log(`[EnemyLoader] Successfully loaded Alien GLB (${path}) for Enemy #${id}`);
          return {
            root: rootNode,
            headMesh: headBox,
            bodyMesh: bodyBox,
            leftLeg: modelHolder,
            rightLeg: modelHolder,
            leftArm: modelHolder,
            rightArm: modelHolder
          };
        }
      } catch (err) {
        console.warn(`[EnemyLoader] Could not load ${path}:`, err);
      }
    }

    return this.generateProceduralHumanoid(id);
  }

  /**
   * Generates a realistic tactical humanoid Cyber-Trooper with articulated limbs.
   */
  private generateProceduralHumanoid(id: number): HumanoidEnemyRig {
    const root = new TransformNode(`EnemyRoot_${id}`, this.scene);

    // Materials
    const armorMat = new PBRMaterial(`EnemyArmor_${id}`, this.scene);
    armorMat.albedoColor = new Color3(0.1, 0.12, 0.14);
    armorMat.metallic = 0.85;
    armorMat.roughness = 0.35;

    const suitMat = new PBRMaterial(`EnemySuit_${id}`, this.scene);
    suitMat.albedoColor = new Color3(0.05, 0.05, 0.06);
    suitMat.metallic = 0.1;
    suitMat.roughness = 0.8;

    const visorMat = new StandardMaterial(`VisorGlow_${id}`, this.scene);
    visorMat.emissiveColor = new Color3(1.0, 0.15, 0.15); // Red/Amber hostile visor
    visorMat.disableLighting = true;

    const gunMat = new PBRMaterial(`EnemyGunMat_${id}`, this.scene);
    gunMat.albedoColor = new Color3(0.15, 0.15, 0.18);
    gunMat.metallic = 0.9;
    gunMat.roughness = 0.25;

    // 1. Torso / Chest Armor
    const torso = MeshBuilder.CreateBox(`Enemy_Body_${id}`, { width: 0.6, height: 0.7, depth: 0.35 }, this.scene);
    torso.position = new Vector3(0, 1.15, 0);
    torso.material = armorMat;
    torso.isPickable = true;
    torso.parent = root;

    // Chest Plate Accent
    const chestPlate = MeshBuilder.CreateBox(`ChestPlate_${id}`, { width: 0.5, height: 0.45, depth: 0.1 }, this.scene);
    chestPlate.position = new Vector3(0, 1.2, 0.15);
    chestPlate.material = armorMat;
    chestPlate.parent = root;

    // 2. Tactical Helmet & Visor (Head Hitbox)
    const head = MeshBuilder.CreateBox(`Enemy_Head_${id}`, { width: 0.32, height: 0.34, depth: 0.32 }, this.scene);
    head.position = new Vector3(0, 1.72, 0);
    head.material = armorMat;
    head.isPickable = true;
    head.parent = root;

    const visor = MeshBuilder.CreateBox(`Visor_${id}`, { width: 0.26, height: 0.08, depth: 0.04 }, this.scene);
    visor.position = new Vector3(0, 1.72, 0.16);
    visor.material = visorMat;
    visor.parent = root;

    // 3. Articulated Legs
    const leftLeg = new TransformNode(`LeftLeg_${id}`, this.scene);
    leftLeg.position = new Vector3(-0.18, 0.8, 0);
    leftLeg.parent = root;

    const lThigh = MeshBuilder.CreateBox(`LThigh_${id}`, { width: 0.18, height: 0.45, depth: 0.2 }, this.scene);
    lThigh.position = new Vector3(0, -0.22, 0);
    lThigh.material = suitMat;
    lThigh.parent = leftLeg;

    const lShin = MeshBuilder.CreateBox(`LShin_${id}`, { width: 0.16, height: 0.45, depth: 0.18 }, this.scene);
    lShin.position = new Vector3(0, -0.6, 0);
    lShin.material = armorMat;
    lShin.parent = leftLeg;

    const rightLeg = new TransformNode(`RightLeg_${id}`, this.scene);
    rightLeg.position = new Vector3(0.18, 0.8, 0);
    rightLeg.parent = root;

    const rThigh = MeshBuilder.CreateBox(`RThigh_${id}`, { width: 0.18, height: 0.45, depth: 0.2 }, this.scene);
    rThigh.position = new Vector3(0, -0.22, 0);
    rThigh.material = suitMat;
    rThigh.parent = rightLeg;

    const rShin = MeshBuilder.CreateBox(`RShin_${id}`, { width: 0.16, height: 0.45, depth: 0.18 }, this.scene);
    rShin.position = new Vector3(0, -0.6, 0);
    rShin.material = armorMat;
    rShin.parent = rightLeg;

    // 4. Articulated Arms & Weapon
    const leftArm = new TransformNode(`LeftArm_${id}`, this.scene);
    leftArm.position = new Vector3(-0.38, 1.4, 0);
    leftArm.parent = root;

    const lBicep = MeshBuilder.CreateBox(`LBicep_${id}`, { width: 0.14, height: 0.35, depth: 0.16 }, this.scene);
    lBicep.position = new Vector3(0, -0.18, 0);
    lBicep.material = armorMat;
    lBicep.parent = leftArm;

    const rightArm = new TransformNode(`RightArm_${id}`, this.scene);
    rightArm.position = new Vector3(0.38, 1.4, 0);
    rightArm.parent = root;

    const rBicep = MeshBuilder.CreateBox(`RBicep_${id}`, { width: 0.14, height: 0.35, depth: 0.16 }, this.scene);
    rBicep.position = new Vector3(0, -0.18, 0);
    rBicep.material = armorMat;
    rBicep.parent = rightArm;

    // Enemy Assault Carbine held in hands
    const enemyGun = MeshBuilder.CreateBox(`EnemyGun_${id}`, { width: 0.1, height: 0.15, depth: 0.65 }, this.scene);
    enemyGun.position = new Vector3(0.1, 1.15, 0.35);
    enemyGun.material = gunMat;
    enemyGun.parent = root;

    return {
      root,
      headMesh: head,
      bodyMesh: torso,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm
    };
  }
}
