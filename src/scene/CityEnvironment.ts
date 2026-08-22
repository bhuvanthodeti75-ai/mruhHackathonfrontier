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

export class CityEnvironment {
  private scene: Scene;
  private rootNode: TransformNode;
  public shadowGenerator!: ShadowGenerator;

  constructor(scene: Scene) {
    this.scene = scene;
    this.rootNode = new TransformNode('CityEnvironmentRoot', scene);
    this.setupAtmosphere();
    this.setupLighting();
    this.buildDefensePlaza();
    this.buildStreetAndPromenade();
    this.buildSkyscrapers();
    this.buildNeonSignage();
    this.buildStreetFurniture();
    this.buildDistantSkyline();
  }

  private setupAtmosphere() {
    this.scene.clearColor = new Color4(0.03, 0.05, 0.08, 1.0);
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = 0.008; // Subtle atmospheric depth
    this.scene.fogColor = new Color3(0.04, 0.08, 0.12);
  }

  private setupLighting() {
    // 1. Hemispheric Ambient Light (Cool sci-fi sky & dark ground bounce)
    const ambientLight = new HemisphericLight('AmbientLight', new Vector3(0, 1, 0), this.scene);
    ambientLight.diffuse = new Color3(0.22, 0.28, 0.38);
    ambientLight.groundColor = new Color3(0.06, 0.08, 0.12);
    ambientLight.intensity = 1.25;

    // 2. Key Directional Moonlight / Overhead City Floodlight
    const keyLight = new DirectionalLight('KeyLight', new Vector3(-0.35, -0.8, 0.45).normalize(), this.scene);
    keyLight.position = new Vector3(15, 60, -15);
    keyLight.diffuse = new Color3(0.65, 0.75, 0.9);
    keyLight.specular = new Color3(0.4, 0.5, 0.6);
    keyLight.intensity = 1.35;

    this.shadowGenerator = new ShadowGenerator(1024, keyLight);
    this.shadowGenerator.useBlurExponentialShadowMap = true;
    this.shadowGenerator.blurKernel = 32;
    this.shadowGenerator.depthScale = 50;

    // 3. Neon Green & Cyan Accent Point Lights along the boulevard
    const lightPositions = [
      { x: -7, y: 3.5, z: 6, color: new Color3(0.0, 1.0, 0.5), intensity: 1.5, range: 18 },
      { x: 7, y: 3.5, z: 6, color: new Color3(0.0, 0.9, 1.0), intensity: 1.5, range: 18 },
      { x: -9, y: 4.5, z: 28, color: new Color3(0.0, 1.0, 0.4), intensity: 1.8, range: 24 },
      { x: 9, y: 4.5, z: 48, color: new Color3(0.0, 0.85, 1.0), intensity: 1.8, range: 24 }
    ];

    lightPositions.forEach((lp, idx) => {
      const pl = new PointLight(`CityPointLight_${idx}`, new Vector3(lp.x, lp.y, lp.z), this.scene);
      pl.diffuse = lp.color;
      pl.intensity = lp.intensity;
      pl.range = lp.range;
    });
  }

  private buildDefensePlaza() {
    // Player's Elevated Mezzanine Defense Barrier overlooking the street
    const plazaFloorMat = new PBRMaterial('PlazaFloorMat', this.scene);
    plazaFloorMat.albedoColor = new Color3(0.12, 0.14, 0.16);
    plazaFloorMat.metallic = 0.85;
    plazaFloorMat.roughness = 0.3;

    const plazaFloor = MeshBuilder.CreateBox('PlazaFloor', { width: 28, height: 0.6, depth: 18 }, this.scene);
    plazaFloor.position = new Vector3(0, -0.3, -3);
    plazaFloor.material = plazaFloorMat;
    plazaFloor.receiveShadows = true;
    plazaFloor.parent = this.rootNode;

    // Neon Green LED Perimeter Edge Strip
    const neonGreenMat = new StandardMaterial('NeonGreenMat', this.scene);
    neonGreenMat.emissiveColor = new Color3(0.0, 1.0, 0.45);
    neonGreenMat.disableLighting = true;

    const edgeLED = MeshBuilder.CreateBox('PlazaEdgeLED', { width: 28.2, height: 0.08, depth: 0.25 }, this.scene);
    edgeLED.position = new Vector3(0, 0.04, 5.9);
    edgeLED.material = neonGreenMat;
    edgeLED.parent = this.rootNode;

    // Glass & Steel Defensive Balustrade
    const steelMat = new PBRMaterial('SteelMat', this.scene);
    steelMat.albedoColor = new Color3(0.2, 0.23, 0.26);
    steelMat.metallic = 0.95;
    steelMat.roughness = 0.2;

    const glassMat = new PBRMaterial('DefenseGlassMat', this.scene);
    glassMat.albedoColor = new Color3(0.03, 0.15, 0.18);
    glassMat.alpha = 0.4;
    glassMat.metallic = 0.1;
    glassMat.roughness = 0.05;

    // Top Handrail
    const handrail = MeshBuilder.CreateBox('DefenseHandrail', { width: 28, height: 0.09, depth: 0.18 }, this.scene);
    handrail.position = new Vector3(0, 1.15, 5.8);
    handrail.material = steelMat;
    handrail.parent = this.rootNode;

    // Glass Panels and Posts
    for (let x = -12; x <= 12; x += 3.5) {
      const glass = MeshBuilder.CreateBox(`BalustradeGlass_${x}`, { width: 3.2, height: 0.95, depth: 0.05 }, this.scene);
      glass.position = new Vector3(x, 0.58, 5.8);
      glass.material = glassMat;
      glass.parent = this.rootNode;

      const post = MeshBuilder.CreateCylinder(`BalustradePost_${x}`, { diameter: 0.09, height: 1.15 }, this.scene);
      post.position = new Vector3(x + 1.6, 0.58, 5.8);
      post.material = steelMat;
      post.parent = this.rootNode;
    }

    // Overhead Modern Architecture Canopy
    const canopyMat = new PBRMaterial('CanopyMat', this.scene);
    canopyMat.albedoColor = new Color3(0.09, 0.1, 0.12);
    canopyMat.metallic = 0.9;
    canopyMat.roughness = 0.3;

    const canopy = MeshBuilder.CreateBox('PlazaCanopy', { width: 30, height: 0.6, depth: 16 }, this.scene);
    canopy.position = new Vector3(0, 5.8, -3);
    canopy.material = canopyMat;
    canopy.parent = this.rootNode;

    const cyanMat = new StandardMaterial('CyanCanopyLED', this.scene);
    cyanMat.emissiveColor = new Color3(0.0, 0.9, 1.0);
    cyanMat.disableLighting = true;

    const canopyStripe = MeshBuilder.CreateBox('CanopyStripe', { width: 30.2, height: 0.08, depth: 0.3 }, this.scene);
    canopyStripe.position = new Vector3(0, 5.5, 4.9);
    canopyStripe.material = cyanMat;
    canopyStripe.parent = this.rootNode;
  }

  private buildStreetAndPromenade() {
    // Main Combat Boulevard (Enemies run towards player along this central road)
    const roadMat = new PBRMaterial('BoulevardRoadMat', this.scene);
    roadMat.albedoColor = new Color3(0.08, 0.09, 0.11);
    roadMat.metallic = 0.45;
    roadMat.roughness = 0.45;

    const street = MeshBuilder.CreateGround('MainBoulevard', { width: 26, height: 120 }, this.scene);
    street.position = new Vector3(0, -1.8, 60);
    street.material = roadMat;
    street.receiveShadows = true;
    street.parent = this.rootNode;

    // Glowing Neon Green & Cyan Lane Stripes
    const laneGreenMat = new StandardMaterial('LaneGreenMat', this.scene);
    laneGreenMat.emissiveColor = new Color3(0.0, 1.0, 0.45);
    laneGreenMat.disableLighting = true;

    for (let z = 8; z < 110; z += 9) {
      const divider = MeshBuilder.CreatePlane(`LaneDivider_${z}`, { width: 0.35, height: 4.5 }, this.scene);
      divider.rotation.x = Math.PI / 2;
      divider.position = new Vector3(0, -1.78, z);
      divider.material = laneGreenMat;
      divider.parent = this.rootNode;
    }

    // Sidewalks Left & Right
    const sidewalkMat = new PBRMaterial('SidewalkPBR', this.scene);
    sidewalkMat.albedoColor = new Color3(0.15, 0.16, 0.19);
    sidewalkMat.metallic = 0.5;
    sidewalkMat.roughness = 0.4;

    const sidewalkL = MeshBuilder.CreateBox('SidewalkL', { width: 7, height: 0.4, depth: 120 }, this.scene);
    sidewalkL.position = new Vector3(-13.5, -1.6, 60);
    sidewalkL.material = sidewalkMat;
    sidewalkL.receiveShadows = true;
    sidewalkL.parent = this.rootNode;

    const sidewalkR = MeshBuilder.CreateBox('SidewalkR', { width: 7, height: 0.4, depth: 120 }, this.scene);
    sidewalkR.position = new Vector3(13.5, -1.6, 60);
    sidewalkR.material = sidewalkMat;
    sidewalkR.receiveShadows = true;
    sidewalkR.parent = this.rootNode;

    // Sidewalk Cyan Edge Strips
    const curbCyanMat = new StandardMaterial('CurbCyanMat', this.scene);
    curbCyanMat.emissiveColor = new Color3(0.0, 0.85, 1.0);
    curbCyanMat.disableLighting = true;

    const curbL = MeshBuilder.CreateBox('CurbL', { width: 0.15, height: 0.1, depth: 120 }, this.scene);
    curbL.position = new Vector3(-10, -1.4, 60);
    curbL.material = curbCyanMat;
    curbL.parent = this.rootNode;

    const curbR = MeshBuilder.CreateBox('CurbR', { width: 0.15, height: 0.1, depth: 120 }, this.scene);
    curbR.position = new Vector3(10, -1.4, 60);
    curbR.material = curbCyanMat;
    curbR.parent = this.rootNode;
  }

  private buildSkyscrapers() {
    const darkTowerMat = new PBRMaterial('DarkTowerPBR', this.scene);
    darkTowerMat.albedoColor = new Color3(0.09, 0.11, 0.14);
    darkTowerMat.metallic = 0.9;
    darkTowerMat.roughness = 0.28;

    const glassTowerMat = new PBRMaterial('GlassTowerPBR', this.scene);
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
      const bldg = MeshBuilder.CreateBox(`Building_${idx}`, { width: b.w, height: b.h, depth: b.d }, this.scene);
      bldg.position = new Vector3(b.x, b.h / 2 - 2, b.z);
      bldg.rotation.y = b.rot;
      bldg.material = idx % 2 === 0 ? darkTowerMat : glassTowerMat;
      bldg.receiveShadows = true;
      bldg.parent = this.rootNode;
      this.shadowGenerator.addShadowCaster(bldg);

      this.addWindowStrips(bldg, b.w, b.h, b.d, idx);
    });

    // Overhead Sci-Fi Skybridge connecting high-rises across the avenue
    const bridge = MeshBuilder.CreateBox('AvenueSkybridge', { width: 38, height: 5.0, depth: 9 }, this.scene);
    bridge.position = new Vector3(0, 24, 65);
    bridge.material = darkTowerMat;
    bridge.parent = this.rootNode;

    const bridgeGlowMat = new StandardMaterial('BridgeGlowMat', this.scene);
    bridgeGlowMat.emissiveColor = new Color3(0.0, 1.0, 0.45);
    bridgeGlowMat.disableLighting = true;

    const bridgeStripe = MeshBuilder.CreateBox('BridgeStripe', { width: 38.2, height: 0.35, depth: 9.2 }, this.scene);
    bridgeStripe.position = new Vector3(0, 21.8, 65);
    bridgeStripe.material = bridgeGlowMat;
    bridgeStripe.parent = this.rootNode;
  }

  private addWindowStrips(bldg: Mesh, w: number, h: number, d: number, seed: number) {
    const cyanLightMat = new StandardMaterial(`WinCyan_${seed}`, this.scene);
    cyanLightMat.emissiveColor = new Color3(0.0, 0.85, 1.0);
    cyanLightMat.disableLighting = true;

    const greenLightMat = new StandardMaterial(`WinGreen_${seed}`, this.scene);
    greenLightMat.emissiveColor = new Color3(0.0, 1.0, 0.4);
    greenLightMat.disableLighting = true;

    const numStrips = Math.floor(h / 6);
    for (let i = 2; i < numStrips; i++) {
      const y = (i * 6) - (h / 2);
      const strip = MeshBuilder.CreateBox(`WinStrip_${seed}_${i}`, { width: w * 0.85, height: 0.45, depth: 0.1 }, this.scene);
      strip.position = new Vector3(0, y, d / 2 + 0.06);
      strip.material = (i + seed) % 2 === 0 ? cyanLightMat : greenLightMat;
      strip.parent = bldg;
    }
  }

  private buildNeonSignage() {
    // Tactical Sci-Fi Holographic Signage matching Cyberpunk References
    const signs = [
      { text: 'AVANTE // SECTOR 07', x: 17, y: 12, z: 25, rotY: -Math.PI / 2, color: '#00ff66', bg: '#002610' },
      { text: 'ARASAKA DEFENSE', x: -17, y: 14, z: 32, rotY: Math.PI / 2, color: '#00e5ff', bg: '#001a26' },
      { text: 'KITSUNE OVERWATCH', x: -17, y: 8, z: 12, rotY: Math.PI / 2, color: '#00ff66', bg: '#002610' },
      { text: 'NIGHT CITY CENTRAL DEFENSE', x: 0, y: 26.8, z: 64.8, rotY: 0, color: '#00e5ff', bg: '#001a26' }
    ];

    signs.forEach((s, idx) => {
      const tex = new DynamicTexture(`NeonTex_${idx}`, { width: 512, height: 128 }, this.scene, true);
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

      const signMat = new StandardMaterial(`NeonMat_${idx}`, this.scene);
      signMat.emissiveTexture = tex;
      signMat.diffuseTexture = tex;
      signMat.disableLighting = true;

      const signMesh = MeshBuilder.CreatePlane(`Sign_${idx}`, { width: 8.5, height: 2.2 }, this.scene);
      signMesh.position = new Vector3(s.x, s.y, s.z);
      signMesh.rotation.y = s.rotY;
      signMesh.material = signMat;
      signMesh.parent = this.rootNode;
    });
  }

  private buildStreetFurniture() {
    // Modern Tactical Street Lamps with Dual Cyan/Green Emitters
    const poleMat = new PBRMaterial('StreetLampPoleMat', this.scene);
    poleMat.albedoColor = new Color3(0.2, 0.22, 0.25);
    poleMat.metallic = 0.95;
    poleMat.roughness = 0.2;

    const cyanGlowMat = new StandardMaterial('LampCyanGlow', this.scene);
    cyanGlowMat.emissiveColor = new Color3(0.0, 0.95, 1.0);
    cyanGlowMat.disableLighting = true;

    for (let z = 15; z <= 85; z += 22) {
      // Left side lamp
      const poleL = MeshBuilder.CreateCylinder(`LampPoleL_${z}`, { diameter: 0.22, height: 8.5 }, this.scene);
      poleL.position = new Vector3(-10, 2.45, z);
      poleL.material = poleMat;
      poleL.parent = this.rootNode;

      const headL = MeshBuilder.CreateBox(`LampHeadL_${z}`, { width: 2.0, height: 0.22, depth: 0.65 }, this.scene);
      headL.position = new Vector3(-9.1, 6.6, z);
      headL.material = poleMat;
      headL.parent = this.rootNode;

      const bulbL = MeshBuilder.CreateBox(`LampBulbL_${z}`, { width: 1.8, height: 0.06, depth: 0.45 }, this.scene);
      bulbL.position = new Vector3(-9.1, 6.45, z);
      bulbL.material = cyanGlowMat;
      bulbL.parent = this.rootNode;

      // Right side lamp
      const poleR = MeshBuilder.CreateCylinder(`LampPoleR_${z}`, { diameter: 0.22, height: 8.5 }, this.scene);
      poleR.position = new Vector3(10, 2.45, z);
      poleR.material = poleMat;
      poleR.parent = this.rootNode;

      const headR = MeshBuilder.CreateBox(`LampHeadR_${z}`, { width: 2.0, height: 0.22, depth: 0.65 }, this.scene);
      headR.position = new Vector3(9.1, 6.6, z);
      headR.material = poleMat;
      headR.parent = this.rootNode;

      const bulbR = MeshBuilder.CreateBox(`LampBulbR_${z}`, { width: 1.8, height: 0.06, depth: 0.45 }, this.scene);
      bulbR.position = new Vector3(9.1, 6.45, z);
      bulbR.material = cyanGlowMat;
      bulbR.parent = this.rootNode;
    }
  }

  private buildDistantSkyline() {
    const skylineMat = new StandardMaterial('SkylineMat', this.scene);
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
      const tower = MeshBuilder.CreateBox(`DistantTower_${i}`, { width: t.w, height: t.h, depth: t.d }, this.scene);
      tower.position = new Vector3(t.x, t.h / 2 - 5, t.z);
      tower.material = skylineMat;
      tower.parent = this.rootNode;
    });
  }
}
