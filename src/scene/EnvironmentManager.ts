import {
  Scene,
  Vector3,
  Color3,
  Color4,
  MeshBuilder,
  StandardMaterial,
  PBRMaterial,
  PointLight,
  DirectionalLight,
  HemisphericLight,
  ShadowGenerator,
  Mesh,
  TransformNode,
  DynamicTexture
} from '@babylonjs/core';

export class EnvironmentManager {
  private scene: Scene;
  private rootNode: TransformNode;
  private currentLevelMeshes: Mesh[] = [];
  private currentLevelLights: (PointLight | DirectionalLight | HemisphericLight)[] = [];
  public currentLevel: number = 1;

  constructor(scene: Scene) {
    this.scene = scene;
    this.rootNode = new TransformNode('EnvironmentRoot', scene);
    this.loadLevelEnvironment(1);
  }

  public loadLevelEnvironment(level: number) {
    this.currentLevel = level;
    this.clearDynamicEnvironment();

    if (level === 1) {
      this.buildLevel1CityEntrance();
    } else if (level === 2) {
      this.buildLevel2IndustrialDistrict();
    } else if (level === 3) {
      this.buildLevel3EnergyDistrict();
    } else {
      this.buildLevel4CityCore();
    }
  }

  private clearDynamicEnvironment() {
    for (const mesh of this.currentLevelMeshes) {
      mesh.dispose();
    }
    this.currentLevelMeshes = [];

    for (const light of this.currentLevelLights) {
      light.dispose();
    }
    this.currentLevelLights = [];
  }

  // =========================================================================
  // LEVEL 1: CITY ENTRANCE (EXACT 100% ORIGINAL APPROVED LEVEL 1 ENVIRONMENT)
  // =========================================================================
  private buildLevel1CityEntrance() {
    this.scene.clearColor = new Color4(0.03, 0.05, 0.08, 1.0);
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = 0.008;
    this.scene.fogColor = new Color3(0.04, 0.08, 0.12);

    // 1. Hemispheric Ambient Light
    const ambientLight = new HemisphericLight('L1_AmbientLight', new Vector3(0, 1, 0), this.scene);
    ambientLight.diffuse = new Color3(0.22, 0.28, 0.38);
    ambientLight.groundColor = new Color3(0.06, 0.08, 0.12);
    ambientLight.intensity = 1.25;
    this.currentLevelLights.push(ambientLight);

    // 2. Key Directional Moonlight
    const keyLight = new DirectionalLight('L1_KeyLight', new Vector3(-0.35, -0.8, 0.45).normalize(), this.scene);
    keyLight.position = new Vector3(15, 60, -15);
    keyLight.diffuse = new Color3(0.65, 0.75, 0.9);
    keyLight.specular = new Color3(0.4, 0.5, 0.6);
    keyLight.intensity = 1.35;
    this.currentLevelLights.push(keyLight);

    // 3. Point lights along boulevard
    const lightPositions = [
      { x: -7, y: 3.5, z: 6, color: new Color3(0.0, 1.0, 0.5), intensity: 1.5, range: 18 },
      { x: 7, y: 3.5, z: 6, color: new Color3(0.0, 0.9, 1.0), intensity: 1.5, range: 18 },
      { x: -9, y: 4.5, z: 28, color: new Color3(0.0, 1.0, 0.4), intensity: 1.8, range: 24 },
      { x: 9, y: 4.5, z: 48, color: new Color3(0.0, 0.85, 1.0), intensity: 1.8, range: 24 }
    ];

    lightPositions.forEach((lp, idx) => {
      const pl = new PointLight(`L1_PointLight_${idx}`, new Vector3(lp.x, lp.y, lp.z), this.scene);
      pl.diffuse = lp.color;
      pl.intensity = lp.intensity;
      pl.range = lp.range;
      this.currentLevelLights.push(pl);
    });

    // 4. Exact Original Defense Plaza
    this.buildOriginalLevel1DefensePlaza();

    // 5. Exact Original Street & Sidewalks
    this.buildOriginalLevel1Street();

    // 6. Exact Original Skyscrapers & Skybridge
    this.buildOriginalLevel1Skyscrapers();

    // 7. Exact Original Neon Signage
    this.buildOriginalLevel1NeonSignage();

    // 8. Exact Original Street Furniture (Lamps)
    this.buildOriginalLevel1StreetFurniture();

    // 9. Exact Original Distant Skyline
    this.buildOriginalLevel1DistantSkyline();
  }

  private buildOriginalLevel1DefensePlaza() {
    const plazaFloorMat = new PBRMaterial('L1_PlazaFloorMat', this.scene);
    plazaFloorMat.albedoColor = new Color3(0.12, 0.14, 0.16);
    plazaFloorMat.metallic = 0.85;
    plazaFloorMat.roughness = 0.3;

    const plazaFloor = MeshBuilder.CreateBox('L1_PlazaFloor', { width: 28, height: 0.6, depth: 18 }, this.scene);
    plazaFloor.position = new Vector3(0, -0.3, -3);
    plazaFloor.material = plazaFloorMat;
    plazaFloor.receiveShadows = true;
    plazaFloor.parent = this.rootNode;
    this.currentLevelMeshes.push(plazaFloor);

    const neonGreenMat = new StandardMaterial('L1_NeonGreenMat', this.scene);
    neonGreenMat.emissiveColor = new Color3(0.0, 1.0, 0.45);
    neonGreenMat.disableLighting = true;

    const edgeLED = MeshBuilder.CreateBox('L1_PlazaEdgeLED', { width: 28.2, height: 0.08, depth: 0.25 }, this.scene);
    edgeLED.position = new Vector3(0, 0.04, 5.9);
    edgeLED.material = neonGreenMat;
    edgeLED.parent = this.rootNode;
    this.currentLevelMeshes.push(edgeLED);

    const steelMat = new PBRMaterial('L1_SteelMat', this.scene);
    steelMat.albedoColor = new Color3(0.2, 0.23, 0.26);
    steelMat.metallic = 0.95;
    steelMat.roughness = 0.2;

    const glassMat = new PBRMaterial('L1_DefenseGlassMat', this.scene);
    glassMat.albedoColor = new Color3(0.03, 0.15, 0.18);
    glassMat.alpha = 0.4;
    glassMat.metallic = 0.1;
    glassMat.roughness = 0.05;

    const handrail = MeshBuilder.CreateBox('L1_DefenseHandrail', { width: 28, height: 0.09, depth: 0.18 }, this.scene);
    handrail.position = new Vector3(0, 1.15, 5.8);
    handrail.material = steelMat;
    handrail.parent = this.rootNode;
    this.currentLevelMeshes.push(handrail);

    for (let x = -12; x <= 12; x += 3.5) {
      const glass = MeshBuilder.CreateBox(`L1_BalustradeGlass_${x}`, { width: 3.2, height: 0.95, depth: 0.05 }, this.scene);
      glass.position = new Vector3(x, 0.58, 5.8);
      glass.material = glassMat;
      glass.parent = this.rootNode;
      this.currentLevelMeshes.push(glass);

      const post = MeshBuilder.CreateCylinder(`L1_BalustradePost_${x}`, { diameter: 0.09, height: 1.15 }, this.scene);
      post.position = new Vector3(x + 1.6, 0.58, 5.8);
      post.material = steelMat;
      post.parent = this.rootNode;
      this.currentLevelMeshes.push(post);
    }

    const canopyMat = new PBRMaterial('L1_CanopyMat', this.scene);
    canopyMat.albedoColor = new Color3(0.09, 0.1, 0.12);
    canopyMat.metallic = 0.9;
    canopyMat.roughness = 0.3;

    const canopy = MeshBuilder.CreateBox('L1_PlazaCanopy', { width: 30, height: 0.6, depth: 16 }, this.scene);
    canopy.position = new Vector3(0, 5.8, -3);
    canopy.material = canopyMat;
    canopy.parent = this.rootNode;
    this.currentLevelMeshes.push(canopy);

    const cyanMat = new StandardMaterial('L1_CyanCanopyLED', this.scene);
    cyanMat.emissiveColor = new Color3(0.0, 0.9, 1.0);
    cyanMat.disableLighting = true;

    const canopyStripe = MeshBuilder.CreateBox('L1_CanopyStripe', { width: 30.2, height: 0.08, depth: 0.3 }, this.scene);
    canopyStripe.position = new Vector3(0, 5.5, 4.9);
    canopyStripe.material = cyanMat;
    canopyStripe.parent = this.rootNode;
    this.currentLevelMeshes.push(canopyStripe);
  }

  private buildOriginalLevel1Street() {
    const roadMat = new PBRMaterial('L1_BoulevardRoadMat', this.scene);
    roadMat.albedoColor = new Color3(0.08, 0.09, 0.11);
    roadMat.metallic = 0.45;
    roadMat.roughness = 0.45;

    const street = MeshBuilder.CreateGround('L1_MainBoulevard', { width: 26, height: 120 }, this.scene);
    street.position = new Vector3(0, -1.8, 60);
    street.material = roadMat;
    street.receiveShadows = true;
    street.parent = this.rootNode;
    this.currentLevelMeshes.push(street);

    const laneGreenMat = new StandardMaterial('L1_LaneGreenMat', this.scene);
    laneGreenMat.emissiveColor = new Color3(0.0, 1.0, 0.45);
    laneGreenMat.disableLighting = true;

    for (let z = 8; z < 110; z += 9) {
      const divider = MeshBuilder.CreatePlane(`L1_LaneDivider_${z}`, { width: 0.35, height: 4.5 }, this.scene);
      divider.rotation.x = Math.PI / 2;
      divider.position = new Vector3(0, -1.78, z);
      divider.material = laneGreenMat;
      divider.parent = this.rootNode;
      this.currentLevelMeshes.push(divider);
    }

    const sidewalkMat = new PBRMaterial('L1_SidewalkPBR', this.scene);
    sidewalkMat.albedoColor = new Color3(0.15, 0.16, 0.19);
    sidewalkMat.metallic = 0.5;
    sidewalkMat.roughness = 0.4;

    const sidewalkL = MeshBuilder.CreateBox('L1_SidewalkL', { width: 7, height: 0.4, depth: 120 }, this.scene);
    sidewalkL.position = new Vector3(-13.5, -1.6, 60);
    sidewalkL.material = sidewalkMat;
    sidewalkL.receiveShadows = true;
    sidewalkL.parent = this.rootNode;
    this.currentLevelMeshes.push(sidewalkL);

    const sidewalkR = MeshBuilder.CreateBox('L1_SidewalkR', { width: 7, height: 0.4, depth: 120 }, this.scene);
    sidewalkR.position = new Vector3(13.5, -1.6, 60);
    sidewalkR.material = sidewalkMat;
    sidewalkR.receiveShadows = true;
    sidewalkR.parent = this.rootNode;
    this.currentLevelMeshes.push(sidewalkR);

    const curbCyanMat = new StandardMaterial('L1_CurbCyanMat', this.scene);
    curbCyanMat.emissiveColor = new Color3(0.0, 0.85, 1.0);
    curbCyanMat.disableLighting = true;

    const curbL = MeshBuilder.CreateBox('L1_CurbL', { width: 0.15, height: 0.1, depth: 120 }, this.scene);
    curbL.position = new Vector3(-10, -1.4, 60);
    curbL.material = curbCyanMat;
    curbL.parent = this.rootNode;
    this.currentLevelMeshes.push(curbL);

    const curbR = MeshBuilder.CreateBox('L1_CurbR', { width: 0.15, height: 0.1, depth: 120 }, this.scene);
    curbR.position = new Vector3(10, -1.4, 60);
    curbR.material = curbCyanMat;
    curbR.parent = this.rootNode;
    this.currentLevelMeshes.push(curbR);
  }

  private buildOriginalLevel1Skyscrapers() {
    const darkTowerMat = new PBRMaterial('L1_DarkTowerPBR', this.scene);
    darkTowerMat.albedoColor = new Color3(0.09, 0.11, 0.14);
    darkTowerMat.metallic = 0.9;
    darkTowerMat.roughness = 0.28;

    const glassTowerMat = new PBRMaterial('L1_GlassTowerPBR', this.scene);
    glassTowerMat.albedoColor = new Color3(0.05, 0.1, 0.16);
    glassTowerMat.metallic = 0.95;
    glassTowerMat.roughness = 0.12;

    const buildings = [
      { x: -24, z: 20, w: 14, d: 24, h: 54, rot: 0 },
      { x: -28, z: 54, w: 16, d: 28, h: 74, rot: 0.04 },
      { x: -26, z: 92, w: 18, d: 32, h: 95, rot: -0.03 },
      { x: -20, z: -4, w: 12, d: 18, h: 42, rot: 0 },

      { x: 24,  z: 20, w: 14, d: 24, h: 58, rot: -0.02 },
      { x: 28,  z: 54, w: 16, d: 28, h: 80, rot: 0.03 },
      { x: 27,  z: 92, w: 18, d: 32, h: 105, rot: -0.04 },
      { x: 20,  z: -4, w: 12, d: 18, h: 45, rot: 0 }
    ];

    buildings.forEach((b, idx) => {
      const bldg = MeshBuilder.CreateBox(`L1_Building_${idx}`, { width: b.w, height: b.h, depth: b.d }, this.scene);
      bldg.position = new Vector3(b.x, b.h / 2 - 2, b.z);
      bldg.rotation.y = b.rot;
      bldg.material = idx % 2 === 0 ? darkTowerMat : glassTowerMat;
      bldg.receiveShadows = true;
      bldg.parent = this.rootNode;
      this.currentLevelMeshes.push(bldg);

      // Windows
      const cyanLightMat = new StandardMaterial(`L1_WinCyan_${idx}`, this.scene);
      cyanLightMat.emissiveColor = new Color3(0.0, 0.85, 1.0);
      cyanLightMat.disableLighting = true;

      const greenLightMat = new StandardMaterial(`L1_WinGreen_${idx}`, this.scene);
      greenLightMat.emissiveColor = new Color3(0.0, 1.0, 0.4);
      greenLightMat.disableLighting = true;

      const numStrips = Math.floor(b.h / 6);
      for (let i = 2; i < numStrips; i++) {
        const y = (i * 6) - (b.h / 2);
        const strip = MeshBuilder.CreateBox(`L1_WinStrip_${idx}_${i}`, { width: b.w * 0.85, height: 0.45, depth: 0.1 }, this.scene);
        strip.position = new Vector3(0, y, b.d / 2 + 0.06);
        strip.material = (i + idx) % 2 === 0 ? cyanLightMat : greenLightMat;
        strip.parent = bldg;
        this.currentLevelMeshes.push(strip);
      }
    });

    // Overhead Sci-Fi Skybridge
    const bridge = MeshBuilder.CreateBox('L1_AvenueSkybridge', { width: 38, height: 5.0, depth: 9 }, this.scene);
    bridge.position = new Vector3(0, 24, 65);
    bridge.material = darkTowerMat;
    bridge.parent = this.rootNode;
    this.currentLevelMeshes.push(bridge);

    const bridgeGlowMat = new StandardMaterial('L1_BridgeGlowMat', this.scene);
    bridgeGlowMat.emissiveColor = new Color3(0.0, 1.0, 0.45);
    bridgeGlowMat.disableLighting = true;

    const bridgeStripe = MeshBuilder.CreateBox('L1_BridgeStripe', { width: 38.2, height: 0.35, depth: 9.2 }, this.scene);
    bridgeStripe.position = new Vector3(0, 21.8, 65);
    bridgeStripe.material = bridgeGlowMat;
    bridgeStripe.parent = this.rootNode;
    this.currentLevelMeshes.push(bridgeStripe);
  }

  private buildOriginalLevel1NeonSignage() {
    const signs = [
      { text: 'AVANTE // SECTOR 07', x: 17, y: 12, z: 25, rotY: -Math.PI / 2, color: '#00ff66', bg: '#002610' },
      { text: 'ARASAKA DEFENSE', x: -17, y: 14, z: 32, rotY: Math.PI / 2, color: '#00e5ff', bg: '#001a26' },
      { text: 'KITSUNE OVERWATCH', x: -17, y: 8, z: 12, rotY: Math.PI / 2, color: '#00ff66', bg: '#002610' },
      { text: 'NIGHT CITY CENTRAL DEFENSE', x: 0, y: 26.8, z: 64.8, rotY: 0, color: '#00e5ff', bg: '#001a26' }
    ];

    signs.forEach((s, idx) => {
      const tex = new DynamicTexture(`L1_NeonTex_${idx}`, { width: 512, height: 128 }, this.scene, true);
      const ctx = tex.getContext() as CanvasRenderingContext2D;
      ctx.fillStyle = s.bg;
      ctx.fillRect(0, 0, 512, 128);

      ctx.strokeStyle = s.color;
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, 500, 116);

      ctx.font = 'bold 34px "Courier New", monospace';
      ctx.fillStyle = s.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.text, 256, 64);
      tex.update();

      const signMat = new StandardMaterial(`L1_NeonMat_${idx}`, this.scene);
      signMat.emissiveTexture = tex;
      signMat.diffuseTexture = tex;
      signMat.disableLighting = true;

      const signMesh = MeshBuilder.CreatePlane(`L1_Sign_${idx}`, { width: 8.5, height: 2.2 }, this.scene);
      signMesh.position = new Vector3(s.x, s.y, s.z);
      signMesh.rotation.y = s.rotY;
      signMesh.material = signMat;
      signMesh.parent = this.rootNode;
      this.currentLevelMeshes.push(signMesh);
    });
  }

  private buildOriginalLevel1StreetFurniture() {
    const poleMat = new PBRMaterial('L1_StreetLampPoleMat', this.scene);
    poleMat.albedoColor = new Color3(0.2, 0.22, 0.25);
    poleMat.metallic = 0.95;
    poleMat.roughness = 0.2;

    const cyanGlowMat = new StandardMaterial('L1_LampCyanGlow', this.scene);
    cyanGlowMat.emissiveColor = new Color3(0.0, 0.95, 1.0);
    cyanGlowMat.disableLighting = true;

    for (let z = 15; z <= 85; z += 22) {
      const poleL = MeshBuilder.CreateCylinder(`L1_LampPoleL_${z}`, { diameter: 0.22, height: 8.5 }, this.scene);
      poleL.position = new Vector3(-10, 2.45, z);
      poleL.material = poleMat;
      poleL.parent = this.rootNode;
      this.currentLevelMeshes.push(poleL);

      const headL = MeshBuilder.CreateBox(`L1_LampHeadL_${z}`, { width: 2.0, height: 0.22, depth: 0.65 }, this.scene);
      headL.position = new Vector3(-9.1, 6.6, z);
      headL.material = poleMat;
      headL.parent = this.rootNode;
      this.currentLevelMeshes.push(headL);

      const bulbL = MeshBuilder.CreateBox(`L1_LampBulbL_${z}`, { width: 1.8, height: 0.06, depth: 0.45 }, this.scene);
      bulbL.position = new Vector3(-9.1, 6.45, z);
      bulbL.material = cyanGlowMat;
      bulbL.parent = this.rootNode;
      this.currentLevelMeshes.push(bulbL);

      const poleR = MeshBuilder.CreateCylinder(`L1_LampPoleR_${z}`, { diameter: 0.22, height: 8.5 }, this.scene);
      poleR.position = new Vector3(10, 2.45, z);
      poleR.material = poleMat;
      poleR.parent = this.rootNode;
      this.currentLevelMeshes.push(poleR);

      const headR = MeshBuilder.CreateBox(`L1_LampHeadR_${z}`, { width: 2.0, height: 0.22, depth: 0.65 }, this.scene);
      headR.position = new Vector3(9.1, 6.6, z);
      headR.material = poleMat;
      headR.parent = this.rootNode;
      this.currentLevelMeshes.push(headR);

      const bulbR = MeshBuilder.CreateBox(`L1_LampBulbR_${z}`, { width: 1.8, height: 0.06, depth: 0.45 }, this.scene);
      bulbR.position = new Vector3(9.1, 6.45, z);
      bulbR.material = cyanGlowMat;
      bulbR.parent = this.rootNode;
      this.currentLevelMeshes.push(bulbR);
    }
  }

  private buildOriginalLevel1DistantSkyline() {
    const skylineMat = new StandardMaterial('L1_SkylineMat', this.scene);
    skylineMat.diffuseColor = new Color3(0.04, 0.07, 0.11);
    skylineMat.emissiveColor = new Color3(0.02, 0.05, 0.08);

    const distantTowers = [
      { x: -55, z: 170, w: 38, h: 150, d: 38 },
      { x: 0,   z: 190, w: 48, h: 190, d: 48 },
      { x: 60,  z: 175, w: 42, h: 160, d: 42 },
      { x: -95, z: 200, w: 55, h: 170, d: 55 },
      { x: 100, z: 200, w: 55, h: 180, d: 55 }
    ];

    distantTowers.forEach((t, i) => {
      const tower = MeshBuilder.CreateBox(`L1_DistantTower_${i}`, { width: t.w, height: t.h, depth: t.d }, this.scene);
      tower.position = new Vector3(t.x, t.h / 2 - 5, t.z);
      tower.material = skylineMat;
      tower.parent = this.rootNode;
      this.currentLevelMeshes.push(tower);
    });
  }

  // =========================================================================
  // LEVEL 2: SCI-FI TACTICAL COMPLEX / HANGAR (EXACT REFERENCE IMAGE 1)
  // =========================================================================
  private buildLevel2IndustrialDistrict() {
    // Chartreuse / Olive-Gold futuristic indoor complex
    this.scene.clearColor = new Color4(0.04, 0.06, 0.04, 1.0);
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = 0.007;
    this.scene.fogColor = new Color3(0.06, 0.09, 0.05);

    // 1. Ambient Light
    const ambientLight = new HemisphericLight('L2_AmbientLight', new Vector3(0, 1, 0), this.scene);
    ambientLight.diffuse = new Color3(0.35, 0.42, 0.25);
    ambientLight.groundColor = new Color3(0.06, 0.08, 0.04);
    ambientLight.intensity = 1.35;
    this.currentLevelLights.push(ambientLight);

    // 2. Key Overhead Floodlight
    const keyLight = new DirectionalLight('L2_KeyLight', new Vector3(-0.25, -0.85, 0.35).normalize(), this.scene);
    keyLight.position = new Vector3(10, 50, -10);
    keyLight.diffuse = new Color3(0.85, 0.95, 0.6);
    keyLight.specular = new Color3(0.6, 0.7, 0.4);
    keyLight.intensity = 1.3;
    this.currentLevelLights.push(keyLight);

    // 3. Neon Chartreuse Point Lights along the corridor
    const lightPositions = [
      { x: -6, y: 4, z: 10, color: new Color3(0.85, 1.0, 0.15), intensity: 2.2, range: 22 },
      { x: 6, y: 4, z: 10, color: new Color3(0.85, 1.0, 0.15), intensity: 2.2, range: 22 },
      { x: -8, y: 5, z: 38, color: new Color3(0.8, 1.0, 0.2), intensity: 2.5, range: 28 },
      { x: 8, y: 5, z: 38, color: new Color3(0.8, 1.0, 0.2), intensity: 2.5, range: 28 },
      { x: 0, y: 5, z: 65, color: new Color3(0.9, 1.0, 0.3), intensity: 3.0, range: 35 }
    ];

    lightPositions.forEach((lp, idx) => {
      const pl = new PointLight(`L2_PointLight_${idx}`, new Vector3(lp.x, lp.y, lp.z), this.scene);
      pl.diffuse = lp.color;
      pl.intensity = lp.intensity;
      pl.range = lp.range;
      this.currentLevelLights.push(pl);
    });

    // 4. Materials
    const wallDarkMat = new PBRMaterial('L2_WallDark', this.scene);
    wallDarkMat.albedoColor = new Color3(0.12, 0.16, 0.13);
    wallDarkMat.metallic = 0.85;
    wallDarkMat.roughness = 0.35;

    const wallLightMat = new PBRMaterial('L2_WallLight', this.scene);
    wallLightMat.albedoColor = new Color3(0.72, 0.78, 0.68);
    wallLightMat.metallic = 0.5;
    wallLightMat.roughness = 0.4;

    const chartreuseNeonMat = new StandardMaterial('L2_ChartreuseNeon', this.scene);
    chartreuseNeonMat.emissiveColor = new Color3(0.85, 1.0, 0.15); // Vibrant Yellow-Green
    chartreuseNeonMat.disableLighting = true;

    const cyanCoreMat = new StandardMaterial('L2_CyanCore', this.scene);
    cyanCoreMat.emissiveColor = new Color3(0.0, 0.9, 1.0);
    cyanCoreMat.disableLighting = true;

    const floorGridMat = new PBRMaterial('L2_FloorGrid', this.scene);
    floorGridMat.albedoColor = new Color3(0.08, 0.12, 0.10);
    floorGridMat.metallic = 0.6;
    floorGridMat.roughness = 0.3;

    // 5. Grid Floor with Center Line and Perspective Grid Strips
    const floor = MeshBuilder.CreateBox('L2_GridFloor', { width: 22, height: 0.4, depth: 95 }, this.scene);
    floor.position = new Vector3(0, -1.8, 45);
    floor.material = floorGridMat;
    floor.parent = this.rootNode;
    this.currentLevelMeshes.push(floor);

    // Longitudinal Grid Lines
    for (let x = -8; x <= 8; x += 2) {
      const isCenter = x === 0;
      const line = MeshBuilder.CreatePlane(`L2_GridLineX_${x}`, { width: isCenter ? 0.3 : 0.08, height: 94 }, this.scene);
      line.rotation.x = Math.PI / 2;
      line.position = new Vector3(x, -1.58, 45);
      line.material = chartreuseNeonMat;
      line.parent = this.rootNode;
      this.currentLevelMeshes.push(line);
    }

    // Transverse Grid Lines across the floor
    for (let z = 5; z <= 90; z += 6) {
      const lineZ = MeshBuilder.CreatePlane(`L2_GridLineZ_${z}`, { width: 18, height: 0.08 }, this.scene);
      lineZ.rotation.x = Math.PI / 2;
      lineZ.position = new Vector3(0, -1.58, z);
      lineZ.material = chartreuseNeonMat;
      lineZ.parent = this.rootNode;
      this.currentLevelMeshes.push(lineZ);
    }

    // 6. Left and Right Corridor Walls with Continuous Horizontal Light Bands
    [-11, 11].forEach((sideX, sideIdx) => {
      const wallBase = MeshBuilder.CreateBox(`L2_WallBase_${sideIdx}`, { width: 2.0, height: 18, depth: 95 }, this.scene);
      wallBase.position = new Vector3(sideX, 7, 45);
      wallBase.material = wallDarkMat;
      wallBase.parent = this.rootNode;
      this.currentLevelMeshes.push(wallBase);

      // Light panel insets
      const panel = MeshBuilder.CreateBox(`L2_WallPanel_${sideIdx}`, { width: 2.1, height: 4.5, depth: 94 }, this.scene);
      panel.position = new Vector3(sideX, 6.5, 45);
      panel.material = wallLightMat;
      panel.parent = this.rootNode;
      this.currentLevelMeshes.push(panel);

      // Long Horizontal Continuous Yellow-Green Neon Light Bars
      [3.2, 5.8, 8.8, 12.0].forEach((lightY, bandIdx) => {
        const lightBar = MeshBuilder.CreateBox(`L2_LightBar_${sideIdx}_${bandIdx}`, { width: 0.15, height: 0.25, depth: 94 }, this.scene);
        lightBar.position = new Vector3(sideX + (sideX < 0 ? 1.05 : -1.05), lightY, 45);
        lightBar.material = chartreuseNeonMat;
        lightBar.parent = this.rootNode;
        this.currentLevelMeshes.push(lightBar);
      });
    });

    // 7. Tactical Barrier Cubicles with Glowing Bracket Trim `[` `]`
    for (let z = 14; z <= 75; z += 18) {
      [-7.5, 7.5].forEach((bx, bIdx) => {
        const barrier = MeshBuilder.CreateBox(`L2_Barrier_${z}_${bIdx}`, { width: 2.8, height: 2.2, depth: 4.5 }, this.scene);
        barrier.position = new Vector3(bx, -0.5, z);
        barrier.material = wallDarkMat;
        barrier.parent = this.rootNode;
        this.currentLevelMeshes.push(barrier);

        const barrierTop = MeshBuilder.CreateBox(`L2_BarrierTop_${z}_${bIdx}`, { width: 2.85, height: 0.6, depth: 4.55 }, this.scene);
        barrierTop.position = new Vector3(bx, 0.4, z);
        barrierTop.material = wallLightMat;
        barrierTop.parent = this.rootNode;
        this.currentLevelMeshes.push(barrierTop);

        // Glowing Bracket Trim `[` and `]` on front face facing player
        const bracketHoriz1 = MeshBuilder.CreatePlane(`L2_BrkH1_${z}_${bIdx}`, { width: 1.4, height: 0.12 }, this.scene);
        bracketHoriz1.position = new Vector3(bx, 0.2, z - 2.3);
        bracketHoriz1.material = chartreuseNeonMat;
        bracketHoriz1.parent = this.rootNode;
        this.currentLevelMeshes.push(bracketHoriz1);

        const bracketHoriz2 = MeshBuilder.CreatePlane(`L2_BrkH2_${z}_${bIdx}`, { width: 1.4, height: 0.12 }, this.scene);
        bracketHoriz2.position = new Vector3(bx, -0.8, z - 2.3);
        bracketHoriz2.material = chartreuseNeonMat;
        bracketHoriz2.parent = this.rootNode;
        this.currentLevelMeshes.push(bracketHoriz2);

        const bracketVert = MeshBuilder.CreatePlane(`L2_BrkV_${z}_${bIdx}`, { width: 0.12, height: 1.0 }, this.scene);
        bracketVert.position = new Vector3(bx + (bx < 0 ? 0.65 : -0.65), -0.3, z - 2.3);
        bracketVert.material = chartreuseNeonMat;
        bracketVert.parent = this.rootNode;
        this.currentLevelMeshes.push(bracketVert);

        // Vertical glowing indicator slit on the barrier
        const vSlit = MeshBuilder.CreatePlane(`L2_VSlit_${z}_${bIdx}`, { width: 0.08, height: 1.6 }, this.scene);
        vSlit.position = new Vector3(bx + (bx < 0 ? -1.41 : 1.41), -0.3, z);
        vSlit.rotation.y = bx < 0 ? -Math.PI / 2 : Math.PI / 2;
        vSlit.material = chartreuseNeonMat;
        vSlit.parent = this.rootNode;
        this.currentLevelMeshes.push(vSlit);
      });
    }

    // 8. Distant Back Wall & Illuminated Gateway (matching Image 1 center)
    const backWall = MeshBuilder.CreateBox('L2_BackWall', { width: 26, height: 18, depth: 1 }, this.scene);
    backWall.position = new Vector3(0, 7, 92);
    backWall.material = wallDarkMat;
    backWall.parent = this.rootNode;
    this.currentLevelMeshes.push(backWall);

    // Continuous Horizontal Neon Bands across back wall
    [5.8, 8.8].forEach((hY, bIdx) => {
      const backNeon = MeshBuilder.CreateBox(`L2_BackNeon_${bIdx}`, { width: 25.8, height: 0.25, depth: 0.1 }, this.scene);
      backNeon.position = new Vector3(0, hY, 91.4);
      backNeon.material = chartreuseNeonMat;
      backNeon.parent = this.rootNode;
      this.currentLevelMeshes.push(backNeon);
    });

    // Center Gateway Frame in distance
    const gateFrame = MeshBuilder.CreateBox('L2_GateFrame', { width: 4.8, height: 6.5, depth: 0.2 }, this.scene);
    gateFrame.position = new Vector3(0, 1.45, 91.3);
    gateFrame.material = wallLightMat;
    gateFrame.parent = this.rootNode;
    this.currentLevelMeshes.push(gateFrame);

    const gateOpening = MeshBuilder.CreatePlane('L2_GateOpening', { width: 3.6, height: 5.5 }, this.scene);
    gateOpening.position = new Vector3(0, 1.45, 91.15);
    gateOpening.material = chartreuseNeonMat;
    gateOpening.parent = this.rootNode;
    this.currentLevelMeshes.push(gateOpening);

    // Center Holographic Indicator Ring
    const holoRing = MeshBuilder.CreateTorus('L2_HoloRing', { diameter: 2.2, thickness: 0.1 }, this.scene);
    holoRing.position = new Vector3(0, -1.3, 38);
    holoRing.material = cyanCoreMat;
    holoRing.parent = this.rootNode;
    this.currentLevelMeshes.push(holoRing);

    // 9. Overhead Ceiling Beams & Structural Ribs
    for (let z = 10; z <= 85; z += 15) {
      const beam = MeshBuilder.CreateBox(`L2_CeilingBeam_${z}`, { width: 24, height: 1.4, depth: 2.0 }, this.scene);
      beam.position = new Vector3(0, 14, z);
      beam.material = wallDarkMat;
      beam.parent = this.rootNode;
      this.currentLevelMeshes.push(beam);

      const beamLight = MeshBuilder.CreateBox(`L2_BeamLight_${z}`, { width: 20, height: 0.15, depth: 0.35 }, this.scene);
      beamLight.position = new Vector3(0, 13.2, z);
      beamLight.material = chartreuseNeonMat;
      beamLight.parent = this.rootNode;
      this.currentLevelMeshes.push(beamLight);
    }
  }

  // =========================================================================
  // LEVEL 3: CYBERPUNK URBAN CANYON / ALLEYWAY (EXACT REFERENCE IMAGE 2)
  // =========================================================================
  private buildLevel3EnergyDistrict() {
    // Atmospheric dark blue-grey cyberpunk urban canyon with mist
    this.scene.clearColor = new Color4(0.03, 0.04, 0.06, 1.0);
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = 0.009;
    this.scene.fogColor = new Color3(0.05, 0.07, 0.10);

    // 1. Ambient Light
    const ambientLight = new HemisphericLight('L3_AmbientLight', new Vector3(0, 1, 0), this.scene);
    ambientLight.diffuse = new Color3(0.25, 0.32, 0.42);
    ambientLight.groundColor = new Color3(0.04, 0.06, 0.09);
    ambientLight.intensity = 1.3;
    this.currentLevelLights.push(ambientLight);

    // 2. Directional Moonlight through the urban canyon
    const keyLight = new DirectionalLight('L3_KeyLight', new Vector3(-0.3, -0.85, 0.4).normalize(), this.scene);
    keyLight.position = new Vector3(15, 70, -15);
    keyLight.diffuse = new Color3(0.55, 0.7, 0.9);
    keyLight.specular = new Color3(0.4, 0.5, 0.7);
    keyLight.intensity = 1.35;
    this.currentLevelLights.push(keyLight);

    // 3. Cyberpunk Point Lights (Electric Cyan & Magenta/Pink Billboards)
    const alleyLights = [
      { x: -9, y: 8, z: 16, color: new Color3(0.0, 0.9, 1.0), intensity: 2.5, range: 24 },
      { x: 9, y: 12, z: 24, color: new Color3(1.0, 0.1, 0.6), intensity: 2.8, range: 26 },
      { x: -11, y: 14, z: 45, color: new Color3(0.1, 0.85, 1.0), intensity: 2.8, range: 30 },
      { x: 11, y: 10, z: 65, color: new Color3(1.0, 0.2, 0.7), intensity: 3.0, range: 32 }
    ];

    alleyLights.forEach((lp, idx) => {
      const pl = new PointLight(`L3_AlleyLight_${idx}`, new Vector3(lp.x, lp.y, lp.z), this.scene);
      pl.diffuse = lp.color;
      pl.intensity = lp.intensity;
      pl.range = lp.range;
      this.currentLevelLights.push(pl);
    });

    // 4. Materials
    const wetAsphaltMat = new PBRMaterial('L3_WetAsphalt', this.scene);
    wetAsphaltMat.albedoColor = new Color3(0.06, 0.07, 0.09);
    wetAsphaltMat.metallic = 0.55;
    wetAsphaltMat.roughness = 0.2; // Wet reflective asphalt

    const buildingConcreteMat = new PBRMaterial('L3_BuildingConcrete', this.scene);
    buildingConcreteMat.albedoColor = new Color3(0.08, 0.10, 0.13);
    buildingConcreteMat.metallic = 0.8;
    buildingConcreteMat.roughness = 0.4;

    const windowGlassMat = new PBRMaterial('L3_WindowGlass', this.scene);
    windowGlassMat.albedoColor = new Color3(0.05, 0.08, 0.12);
    windowGlassMat.metallic = 0.95;
    windowGlassMat.roughness = 0.1;

    const cyanNeonMat = new StandardMaterial('L3_CyanNeon', this.scene);
    cyanNeonMat.emissiveColor = new Color3(0.0, 0.9, 1.0);
    cyanNeonMat.disableLighting = true;

    const pinkNeonMat = new StandardMaterial('L3_PinkNeon', this.scene);
    pinkNeonMat.emissiveColor = new Color3(1.0, 0.1, 0.6);
    pinkNeonMat.disableLighting = true;

    const orangeBeaconMat = new StandardMaterial('L3_OrangeBeacon', this.scene);
    orangeBeaconMat.emissiveColor = new Color3(1.0, 0.45, 0.0);
    orangeBeaconMat.disableLighting = true;

    const wireMat = new StandardMaterial('L3_WireMat', this.scene);
    wireMat.diffuseColor = new Color3(0.05, 0.05, 0.07);
    wireMat.emissiveColor = new Color3(0.02, 0.02, 0.03);

    // 5. Wet Asphalt Combat Road & Sidewalks
    const road = MeshBuilder.CreateBox('L3_Road', { width: 18, height: 0.4, depth: 95 }, this.scene);
    road.position = new Vector3(0, -1.8, 45);
    road.material = wetAsphaltMat;
    road.parent = this.rootNode;
    this.currentLevelMeshes.push(road);

    // Curb lines
    [-8.9, 8.9].forEach((cx, cIdx) => {
      const curb = MeshBuilder.CreateBox(`L3_Curb_${cIdx}`, { width: 0.25, height: 0.1, depth: 94 }, this.scene);
      curb.position = new Vector3(cx, -1.55, 45);
      curb.material = cyanNeonMat;
      curb.parent = this.rootNode;
      this.currentLevelMeshes.push(curb);
    });

    // 6. Tall Dense Cyberpunk Urban Canyon High-Rises (Left & Right)
    const buildings = [
      { x: -18, z: 12, w: 14, h: 50, d: 20 },
      { x: -20, z: 36, w: 16, h: 65, d: 24 },
      { x: -19, z: 65, w: 15, h: 80, d: 30 },
      { x: 18, z: 14, w: 14, h: 55, d: 22 },
      { x: 20, z: 40, w: 16, h: 70, d: 25 },
      { x: 19, z: 68, w: 15, h: 85, d: 30 }
    ];

    buildings.forEach((b, idx) => {
      const bldg = MeshBuilder.CreateBox(`L3_Bldg_${idx}`, { width: b.w, height: b.h, depth: b.d }, this.scene);
      bldg.position = new Vector3(b.x, b.h / 2 - 2, b.z);
      bldg.material = buildingConcreteMat;
      bldg.parent = this.rootNode;
      this.currentLevelMeshes.push(bldg);

      // Add window row insets
      for (let y = 6; y < b.h - 6; y += 7) {
        const win = MeshBuilder.CreateBox(`L3_Win_${idx}_${y}`, { width: b.w * 0.8, height: 2.2, depth: 0.1 }, this.scene);
        win.position = new Vector3(b.x, y - 2, b.z + (b.x < 0 ? 0.05 : -0.05));
        win.material = windowGlassMat;
        win.parent = this.rootNode;
        this.currentLevelMeshes.push(win);
      }
    });

    // 7. Overhead Power Cables / Transmission Wires Crisscrossing Between Buildings
    const wireSpans = [
      { start: new Vector3(-12, 10, 10), end: new Vector3(12, 12, 14) },
      { start: new Vector3(-12, 14, 18), end: new Vector3(12, 9, 25) },
      { start: new Vector3(-13, 8, 28), end: new Vector3(13, 15, 34) },
      { start: new Vector3(-13, 16, 42), end: new Vector3(13, 11, 48) },
      { start: new Vector3(-12, 12, 55), end: new Vector3(12, 17, 62) },
      { start: new Vector3(-12, 19, 68), end: new Vector3(13, 13, 75) }
    ];

    wireSpans.forEach((ws, idx) => {
      const dist = Vector3.Distance(ws.start, ws.end);
      const wire = MeshBuilder.CreateCylinder(`L3_Wire_${idx}`, { diameter: 0.08, height: dist }, this.scene);
      wire.position = Vector3.Center(ws.start, ws.end);
      wire.lookAt(ws.end);
      wire.rotation.x += Math.PI / 2;
      wire.material = wireMat;
      wire.parent = this.rootNode;
      this.currentLevelMeshes.push(wire);
    });

    // 8. Glowing Vertical & Rectangular Holographic Neon Billboards (Cyan & Magenta - Image 2)
    // Left Main Cyan Lightbox: exactly like Image 2 left side
    const leftCyanBox = MeshBuilder.CreateBox('L3_LeftCyanBox', { width: 0.4, height: 7.5, depth: 5.2 }, this.scene);
    leftCyanBox.position = new Vector3(-10.8, 10, 18);
    leftCyanBox.material = cyanNeonMat;
    leftCyanBox.parent = this.rootNode;
    this.currentLevelMeshes.push(leftCyanBox);

    // Right Purple/Pink Vertical Sign: exactly like Image 2 right side
    const rightPinkSign = MeshBuilder.CreateBox('L3_RightPinkSign', { width: 0.3, height: 9.0, depth: 1.8 }, this.scene);
    rightPinkSign.position = new Vector3(10.8, 12, 22);
    rightPinkSign.material = pinkNeonMat;
    rightPinkSign.parent = this.rootNode;
    this.currentLevelMeshes.push(rightPinkSign);

    const neonSigns = [
      { text: 'CAPSULE HOTEL // 2077', x: -10.5, y: 10, z: 18, rotY: Math.PI / 2, w: 5.0, h: 7.2, isPink: false },
      { text: 'CYBER TECH / AI', x: 10.5, y: 14, z: 32, rotY: -Math.PI / 2, w: 5.5, h: 3.5, isPink: true },
      { text: 'ENERGY CORP', x: -11.5, y: 16, z: 44, rotY: Math.PI / 2, w: 5.0, h: 8.0, isPink: false },
      { text: 'NIGHT DISTRICT', x: 11.5, y: 12, z: 58, rotY: -Math.PI / 2, w: 6.0, h: 3.5, isPink: true },
      { text: 'SECTOR OVERWATCH', x: -11.0, y: 11, z: 70, rotY: Math.PI / 2, w: 4.5, h: 6.0, isPink: false }
    ];

    neonSigns.forEach((s, idx) => {
      const tex = new DynamicTexture(`L3_SignTex_${idx}`, { width: 512, height: 256 }, this.scene, true);
      const ctx = tex.getContext() as CanvasRenderingContext2D;
      const color = s.isPink ? '#ff007f' : '#00e5ff';
      const bg = s.isPink ? '#1a0010' : '#001420';

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 256);

      ctx.strokeStyle = color;
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, 492, 236);

      ctx.font = 'bold 36px "Share Tech Mono", monospace';
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.text, 256, 128);
      tex.update();

      const signMat = new StandardMaterial(`L3_SignMat_${idx}`, this.scene);
      signMat.emissiveTexture = tex;
      signMat.diffuseTexture = tex;
      signMat.disableLighting = true;

      const signMesh = MeshBuilder.CreatePlane(`L3_SignMesh_${idx}`, { width: s.w, height: s.h }, this.scene);
      signMesh.position = new Vector3(s.x, s.y, s.z);
      signMesh.rotation.y = s.rotY;
      signMesh.material = signMat;
      signMesh.parent = this.rootNode;
      this.currentLevelMeshes.push(signMesh);
    });

    // 9. Floating Holographic Beacon / Capture Point in the deep distance (matching Image 2 center)
    const beaconTex = new DynamicTexture('L3_BeaconTex', { width: 256, height: 64 }, this.scene, true);
    const bCtx = beaconTex.getContext() as CanvasRenderingContext2D;
    bCtx.fillStyle = 'rgba(0,0,0,0)';
    bCtx.fillRect(0, 0, 256, 64);
    bCtx.font = 'bold 22px "Share Tech Mono", monospace';
    bCtx.fillStyle = '#ff6600';
    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    bCtx.fillText('✦ CAPTURE POINT', 128, 32);
    beaconTex.update();

    const beaconMat = new StandardMaterial('L3_BeaconMat', this.scene);
    beaconMat.emissiveTexture = beaconTex;
    beaconMat.diffuseTexture = beaconTex;
    beaconMat.disableLighting = true;

    const beaconPlane = MeshBuilder.CreatePlane('L3_BeaconPlane', { width: 6.0, height: 1.5 }, this.scene);
    beaconPlane.position = new Vector3(0, 12, 68);
    beaconPlane.material = beaconMat;
    beaconPlane.parent = this.rootNode;
    this.currentLevelMeshes.push(beaconPlane);

    const beaconDot = MeshBuilder.CreateSphere('L3_BeaconDot', { diameter: 0.8 }, this.scene);
    beaconDot.position = new Vector3(0, 10, 68);
    beaconDot.material = orangeBeaconMat;
    beaconDot.parent = this.rootNode;
    this.currentLevelMeshes.push(beaconDot);
  }

  // =========================================================================
  // LEVEL 4: CITY CORE (MASSIVE NEXUS MEGA-SPIRES, CRIMSON & GOLD ARCHITECTURE)
  // =========================================================================
  private buildLevel4CityCore() {
    this.scene.clearColor = new Color4(0.05, 0.01, 0.02, 1.0);
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = 0.009;
    this.scene.fogColor = new Color3(0.12, 0.02, 0.04);

    const ambientLight = new HemisphericLight('L4_AmbientLight', new Vector3(0, 1, 0), this.scene);
    ambientLight.diffuse = new Color3(0.35, 0.18, 0.22);
    ambientLight.groundColor = new Color3(0.08, 0.02, 0.03);
    ambientLight.intensity = 1.35;
    this.currentLevelLights.push(ambientLight);

    const keyLight = new DirectionalLight('L4_KeyLight', new Vector3(-0.2, -0.85, 0.45).normalize(), this.scene);
    keyLight.position = new Vector3(10, 70, -15);
    keyLight.diffuse = new Color3(1.0, 0.35, 0.35);
    keyLight.specular = new Color3(1.0, 0.7, 0.3);
    keyLight.intensity = 1.5;
    this.currentLevelLights.push(keyLight);

    // City Core Lights (Intense Nexus Crimson + Pure Gold Accents)
    const coreLights = [
      { x: -7, y: 4, z: 8, color: new Color3(1.0, 0.1, 0.2), intensity: 2.4, range: 24 },
      { x: 7, y: 4, z: 8, color: new Color3(1.0, 0.8, 0.2), intensity: 2.2, range: 22 },
      { x: -10, y: 7, z: 35, color: new Color3(1.0, 0.15, 0.25), intensity: 2.8, range: 30 },
      { x: 10, y: 7, z: 55, color: new Color3(1.0, 0.2, 0.1), intensity: 3.0, range: 32 }
    ];

    coreLights.forEach((lp, idx) => {
      const pl = new PointLight(`L4_PointLight_${idx}`, new Vector3(lp.x, lp.y, lp.z), this.scene);
      pl.diffuse = lp.color;
      pl.intensity = lp.intensity;
      pl.range = lp.range;
      this.currentLevelLights.push(pl);
    });

    this.buildDefensePlazaCommon(new Color3(1.0, 0.2, 0.25));
    this.buildStreetAndPromenadeCommon(new Color3(1.0, 0.15, 0.2), new Color3(1.0, 0.75, 0.1));

    // Monumental Nexus Mega-Spires and Holographic Citadel Gates
    const coreStructureMat = new PBRMaterial('CoreStructureMat', this.scene);
    coreStructureMat.albedoColor = new Color3(0.08, 0.08, 0.1);
    coreStructureMat.metallic = 0.95;
    coreStructureMat.roughness = 0.15;

    const nexusRedMat = new StandardMaterial('NexusRedMat', this.scene);
    nexusRedMat.emissiveColor = new Color3(1.0, 0.1, 0.2);
    nexusRedMat.disableLighting = true;

    const nexusGoldMat = new StandardMaterial('NexusGoldMat', this.scene);
    nexusGoldMat.emissiveColor = new Color3(1.0, 0.75, 0.1);
    nexusGoldMat.disableLighting = true;

    // Distant Grand Nexus Arch over the road end
    const grandGate = MeshBuilder.CreateBox('GrandNexusGate', { width: 32, height: 48, depth: 8 }, this.scene);
    grandGate.position = new Vector3(0, 22, 75);
    grandGate.material = coreStructureMat;
    grandGate.parent = this.rootNode;
    this.currentLevelMeshes.push(grandGate);

    const gateHolo = MeshBuilder.CreatePlane('GateHolo', { width: 18, height: 26 }, this.scene);
    gateHolo.position = new Vector3(0, 16, 70.8);
    gateHolo.material = nexusRedMat;
    gateHolo.parent = this.rootNode;
    this.currentLevelMeshes.push(gateHolo);

    // Tall towering core spires
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (16 + Math.random() * 6);
      const z = 8 + i * 8.5;
      const height = 45 + Math.random() * 30;

      const spire = MeshBuilder.CreateBox(`CoreSpire_${i}`, { width: 7, height, depth: 7 }, this.scene);
      spire.position = new Vector3(x, height / 2 - 2, z);
      spire.material = coreStructureMat;
      spire.parent = this.rootNode;
      this.currentLevelMeshes.push(spire);

      // Gold / Red vertical LED beacon
      const beacon = MeshBuilder.CreateBox(`SpireBeacon_${i}`, { width: 0.6, height, depth: 0.6 }, this.scene);
      beacon.position = new Vector3(x + (side === -1 ? 3.5 : -3.5), height / 2 - 2, z);
      beacon.material = i % 2 === 0 ? nexusRedMat : nexusGoldMat;
      beacon.parent = this.rootNode;
      this.currentLevelMeshes.push(beacon);
    }
  }

  // =========================================================================
  // SHARED FOUNDATION PIECES
  // =========================================================================
  private buildDefensePlazaCommon(ledColor: Color3) {
    const plazaFloorMat = new PBRMaterial('PlazaFloorMat', this.scene);
    plazaFloorMat.albedoColor = new Color3(0.12, 0.14, 0.16);
    plazaFloorMat.metallic = 0.85;
    plazaFloorMat.roughness = 0.3;

    const plazaFloor = MeshBuilder.CreateBox('PlazaFloor', { width: 28, height: 0.6, depth: 18 }, this.scene);
    plazaFloor.position = new Vector3(0, -0.3, -3);
    plazaFloor.material = plazaFloorMat;
    plazaFloor.receiveShadows = true;
    plazaFloor.parent = this.rootNode;
    this.currentLevelMeshes.push(plazaFloor);

    const ledMat = new StandardMaterial('PlazaLEDMat', this.scene);
    ledMat.emissiveColor = ledColor;
    ledMat.disableLighting = true;

    const edgeLED = MeshBuilder.CreateBox('PlazaEdgeLED', { width: 28.2, height: 0.08, depth: 0.25 }, this.scene);
    edgeLED.position = new Vector3(0, 0.04, 5.9);
    edgeLED.material = ledMat;
    edgeLED.parent = this.rootNode;
    this.currentLevelMeshes.push(edgeLED);

    const steelMat = new PBRMaterial('SteelMat', this.scene);
    steelMat.albedoColor = new Color3(0.2, 0.23, 0.26);
    steelMat.metallic = 0.95;
    steelMat.roughness = 0.2;

    const handrail = MeshBuilder.CreateBox('DefenseHandrail', { width: 28, height: 0.09, depth: 0.18 }, this.scene);
    handrail.position = new Vector3(0, 1.15, 5.8);
    handrail.material = steelMat;
    handrail.parent = this.rootNode;
    this.currentLevelMeshes.push(handrail);
  }

  private buildStreetAndPromenadeCommon(curbColor: Color3, centerStripColor: Color3) {
    const roadMat = new PBRMaterial('CombatRoadMat', this.scene);
    roadMat.albedoColor = new Color3(0.08, 0.09, 0.11);
    roadMat.metallic = 0.4;
    roadMat.roughness = 0.35;

    const road = MeshBuilder.CreateBox('CombatRoad', { width: 16, height: 0.4, depth: 85 }, this.scene);
    road.position = new Vector3(0, -2.0, 44);
    road.material = roadMat;
    road.parent = this.rootNode;
    this.currentLevelMeshes.push(road);

    const centerMat = new StandardMaterial('RoadCenterStripMat', this.scene);
    centerMat.emissiveColor = centerStripColor;
    centerMat.disableLighting = true;

    const centerStrip = MeshBuilder.CreateBox('RoadCenterStrip', { width: 0.4, height: 0.05, depth: 84 }, this.scene);
    centerStrip.position = new Vector3(0, -1.78, 44);
    centerStrip.material = centerMat;
    centerStrip.parent = this.rootNode;
    this.currentLevelMeshes.push(centerStrip);

    const curbMat = new StandardMaterial('CurbStripMat', this.scene);
    curbMat.emissiveColor = curbColor;
    curbMat.disableLighting = true;

    [-7.9, 7.9].forEach((x, i) => {
      const curb = MeshBuilder.CreateBox(`CurbLED_${i}`, { width: 0.25, height: 0.1, depth: 84 }, this.scene);
      curb.position = new Vector3(x, -1.75, 44);
      curb.material = curbMat;
      curb.parent = this.rootNode;
      this.currentLevelMeshes.push(curb);
    });
  }

  private buildSkyscrapersLevel1() {
    const buildingMat = new PBRMaterial('L1_BuildingMat', this.scene);
    buildingMat.albedoColor = new Color3(0.06, 0.08, 0.11);
    buildingMat.metallic = 0.85;
    buildingMat.roughness = 0.35;

    const neonCyan = new StandardMaterial('L1_NeonCyan', this.scene);
    neonCyan.emissiveColor = new Color3(0.0, 0.85, 1.0);
    neonCyan.disableLighting = true;

    const neonGreen = new StandardMaterial('L1_NeonGreen', this.scene);
    neonGreen.emissiveColor = new Color3(0.0, 1.0, 0.4);
    neonGreen.disableLighting = true;

    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (17 + Math.random() * 8);
      const z = 8 + i * 7.5;
      const height = 30 + Math.random() * 25;

      const tower = MeshBuilder.CreateBox(`L1_Tower_${i}`, { width: 8, height, depth: 8 }, this.scene);
      tower.position = new Vector3(x, height / 2 - 2, z);
      tower.material = buildingMat;
      tower.parent = this.rootNode;
      this.currentLevelMeshes.push(tower);

      const strip = MeshBuilder.CreateBox(`L1_Strip_${i}`, { width: 0.3, height, depth: 0.3 }, this.scene);
      strip.position = new Vector3(x + (side === -1 ? 4 : -4), height / 2 - 2, z);
      strip.material = i % 2 === 0 ? neonCyan : neonGreen;
      strip.parent = this.rootNode;
      this.currentLevelMeshes.push(strip);
    }
  }
}
