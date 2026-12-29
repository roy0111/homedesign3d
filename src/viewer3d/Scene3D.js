import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CATALOG_MAP, FLOOR_MATERIALS } from '../data/catalog.js';
import { createItemMesh } from './ModelFactory.js';

const FLOOR_MAT_MAP = Object.fromEntries(FLOOR_MATERIALS.map((m) => [m.id, m]));

function makeProceduralTexture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (kind === 'grass') {
    ctx.fillStyle = '#5c9449';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2800; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(68, 124, 48, 0.45)' : 'rgba(130, 184, 92, 0.35)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 6);
    }
  } else if (kind === 'snow') {
    ctx.fillStyle = '#e8f1f8';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.85)' : 'rgba(186, 214, 236, 0.42)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 4);
    }
  } else if (kind === 'wood' || kind === 'deck') {
    ctx.fillStyle = kind === 'deck' ? '#9c6844' : '#c89b6c';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = `rgba(90, 52, 24, ${0.06 + (y % 64 === 0 ? 0.08 : 0.02)})`;
      ctx.fillRect(0, y, 256, 30);
      ctx.fillStyle = 'rgba(55, 30, 12, 0.25)';
      ctx.fillRect(0, y, 256, 2);
    }
  } else if (kind === 'tile' || kind === 'stone') {
    ctx.fillStyle = kind === 'stone' ? '#9da3a8' : '#dde2e7';
    ctx.fillRect(0, 0, 256, 256);
    const step = 64;
    for (let x = 0; x < 256; x += step) {
      for (let y = 0; y < 256; y += step) {
        ctx.fillStyle = ((x + y) / step) % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.04)';
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      }
    }
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.26)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 256; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  } else if (kind === 'playfloor') {
    const cols = ['#93c5fd', '#fde68a', '#fbcfe8', '#bbf7d0'];
    const step = 64;
    for (let x = 0; x < 256; x += step) {
      for (let y = 0; y < 256; y += step) {
        ctx.fillStyle = cols[((x / step) + (y / step)) % cols.length];
        ctx.fillRect(x, y, step, step);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
      }
    }
  } else if (kind === 'gymfloor') {
    ctx.fillStyle = '#293241';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(56,189,248,0.22)' : 'rgba(226,232,240,0.16)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2.5, 2.5);
    }
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0); ctx.lineTo(i, 256);
      ctx.moveTo(0, i); ctx.lineTo(256, i);
      ctx.stroke();
    }
  } else if (kind === 'concrete') {
    ctx.fillStyle = '#9aa2aa';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
    }
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.2)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 256, 256);
  } else {
    ctx.fillStyle = '#c5bfb6';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSnowflakeSprite() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(235,246,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkyTexture(mode) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);

  if (mode === 'sunset') {
    g.addColorStop(0, '#1e1b4b');
    g.addColorStop(0.35, '#9d174d');
    g.addColorStop(0.62, '#f97316');
    g.addColorStop(0.85, '#fde68a');
    g.addColorStop(1, '#f5b982');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
  } else if (mode === 'night') {
    g.addColorStop(0, '#020617');
    g.addColorStop(0.55, '#0f172a');
    g.addColorStop(1, '#1e293b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    // Twinkling starfield
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.65})`;
      const r = Math.random() * 1.6;
      ctx.beginPath();
      ctx.arc(Math.random() * 512, Math.random() * 145, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    g.addColorStop(0, '#2563eb');
    g.addColorStop(0.45, '#60a5fa');
    g.addColorStop(0.78, '#bae6fd');
    g.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    // Soft clouds
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 14; i++) {
      const cx = (i * 41 + 20) % 512;
      const cy = 65 + (i % 3) * 24;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 34, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 18, cy - 5, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Scene3D {
  constructor(container, store, { onWalkUpdate, onToast } = {}) {
    this.container = container;
    this.store = store;
    this.onWalkUpdate = onWalkUpdate || (() => {});
    this.onToast = onToast || (() => {});

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, 1, 0.1, 260);
    this.camera.position.set(13, 11.5, 16);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.domElement.className = 'canvas-3d';
    this.container.appendChild(this.renderer.domElement);

    // Rich Image-Based Lighting (IBL) reflections for metallic cars, stoves, glass & mirrors!
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.025;
    this.controls.minDistance = 2.2;
    this.controls.maxDistance = 48;
    this.controls.target.set(0, 0.9, -0.5);

    this.textures = {
      grass: makeProceduralTexture('grass'),
      snow: makeProceduralTexture('snow'),
      wood: makeProceduralTexture('wood'),
      deck: makeProceduralTexture('deck'),
      tile: makeProceduralTexture('tile'),
      stone: makeProceduralTexture('stone'),
      carpet: makeProceduralTexture('carpet'),
      concrete: makeProceduralTexture('concrete'),
      playfloor: makeProceduralTexture('playfloor'),
      gymfloor: makeProceduralTexture('gymfloor'),
    };

    this.skyTextures = {
      day: makeSkyTexture('day'),
      sunset: makeSkyTexture('sunset'),
      night: makeSkyTexture('night'),
    };

    // Scene groups
    this.archGroup = new THREE.Group();
    this.itemsGroup = new THREE.Group();
    this.roofGroup = new THREE.Group();
    this.interiorLightsGroup = new THREE.Group();
    this.scene.add(this.archGroup, this.itemsGroup, this.roofGroup, this.interiorLightsGroup);

    this.itemMeshes = new Map();
    this.animRegistry = [];
    this.selectionRing = null;

    // Walk-in tour state
    this.walkMode = false;
    this.walkPos = new THREE.Vector3(0.4, 1.65, 6.2);
    this.walkYaw = 0;
    this.walkPitch = -0.04;
    this.keys = new Set();
    this.isPointerLocked = false;
    this.isLookDragging = false;
    this.lastLookPointer = null;
    this.autoTourTime = 0;

    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    this.setupEnvironment();
    this.setupSnowSystem();
    this.bindEvents();
    this.rebuildAll();
    this.applyAtmosphere(this.store.ui.timeOfDay, this.store.ui.weather);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
    this.resize();

    this.store.subscribe((changeType) => {
      if (changeType === 'all' || changeType === 'plan') {
        this.rebuildAll();
      } else if (changeType === 'live') {
        if (this.store.ui.selection?.kind === 'item') {
          this.syncItemTransforms();
        } else {
          this.rebuildAll();
        }
      } else if (changeType === 'selection') {
        this.updateSelectionHighlight();
      }
      this.applyAtmosphere(this.store.ui.timeOfDay, this.store.ui.weather);
      this.roofGroup.visible = !!this.store.ui.showRoof;
      this.setWalkMode(this.store.ui.viewMode === 'walk');
    });

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.animate();
  }

  setupEnvironment() {
    // Procedural Sky Dome
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(120, 28, 18),
      new THREE.MeshBasicMaterial({ map: this.skyTextures.day, side: THREE.BackSide, fog: false })
    );
    this.scene.add(this.skyDome);

    // Grass / Snow ground plane
    const grassTex = this.textures.grass;
    grassTex.repeat.set(44, 44);
    this.textures.snow.repeat.set(44, 44);
    this.groundMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94, metalness: 0 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), this.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Lights
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x4d7c4f, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff7ed, 1.65);
    this.sunLight.position.set(18, 26, 16);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 85;
    const d = 26;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    // Fill light from opposite angle so shadows are crisp yet richly readable
    this.fillLight = new THREE.DirectionalLight(0xbfdbfe, 0.35);
    this.fillLight.position.set(-16, 12, -14);
    this.scene.add(this.fillLight);

    // Selection ring helper
    const ringGeo = new THREE.RingGeometry(0.46, 0.56, 36);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6, side: THREE.DoubleSide });
    this.selectionRing = new THREE.Mesh(ringGeo, ringMat);
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.position.y = 0.05;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);
  }

  setupSnowSystem() {
    const count = 1800;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const drifts = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 48;
      positions[i * 3 + 1] = Math.random() * 19;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 48;
      speeds[i] = 1.0 + Math.random() * 1.45;
      drifts[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const snowMat = new THREE.PointsMaterial({
      size: 0.28,
      map: makeSnowflakeSprite(),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffffff,
    });

    this.snowParticles = new THREE.Points(geo, snowMat);
    this.snowMeta = { count, speeds, drifts };
    this.snowParticles.visible = false;
    this.scene.add(this.snowParticles);
  }

  updateSnow(dt) {
    if (!this.snowParticles || !this.snowParticles.visible) return;
    const posAttr = this.snowParticles.geometry.attributes.position;
    const arr = posAttr.array;
    const { count, speeds, drifts } = this.snowMeta;
    const t = this.elapsed;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      arr[idx] += Math.sin(t * 0.9 + drifts[i]) * 0.45 * dt + 0.25 * dt;
      arr[idx + 1] -= speeds[i] * dt;
      arr[idx + 2] += Math.cos(t * 0.75 + drifts[i]) * 0.35 * dt;

      if (arr[idx + 1] < 0.05) {
        arr[idx + 1] = 18.5 + Math.random() * 2;
        arr[idx] = (Math.random() - 0.5) * 48;
        arr[idx + 2] = (Math.random() - 0.5) * 48;
      }
      if (arr[idx] > 24) arr[idx] = -24;
      if (arr[idx] < -24) arr[idx] = 24;
    }
    posAttr.needsUpdate = true;
  }

  applyAtmosphere(mode, weather = 'clear') {
    const key = `${mode}_${weather}`;
    if (this._currentAtmo === key) return;
    this._currentAtmo = key;

    const isSnow = weather === 'snow';
    this.skyDome.material.map = this.skyTextures[mode] || this.skyTextures.day;
    this.skyDome.material.needsUpdate = true;

    if (this.snowParticles) {
      this.snowParticles.visible = isSnow;
      this.snowParticles.material.color.set(mode === 'sunset' ? '#ffe4c4' : mode === 'night' ? '#dbeafe' : '#ffffff');
      this.snowParticles.material.opacity = mode === 'night' ? 0.85 : 0.92;
    }
    if (this.groundMat) {
      this.groundMat.map = isSnow ? this.textures.snow : this.textures.grass;
      this.groundMat.roughness = isSnow ? 0.78 : 0.94;
      this.groundMat.needsUpdate = true;
    }

    if (mode === 'sunset') {
      this.scene.fog = new THREE.FogExp2(isSnow ? '#d8b4a6' : '#f5b982', isSnow ? 0.013 : 0.0085);
      this.sunLight.color.set('#ff9e5e');
      this.sunLight.intensity = isSnow ? 1.25 : 1.55;
      this.sunLight.position.set(-26, 9, 14);
      this.hemiLight.color.set('#fde68a');
      this.hemiLight.groundColor.set(isSnow ? '#94a3b8' : '#5c4033');
      this.hemiLight.intensity = 0.72;
      this.scene.environmentIntensity = 0.45;
      this.interiorLightsGroup.visible = true;
    } else if (mode === 'night') {
      this.scene.fog = new THREE.FogExp2(isSnow ? '#132038' : '#0f172a', isSnow ? 0.016 : 0.011);
      this.sunLight.color.set('#93c5fd');
      this.sunLight.intensity = isSnow ? 0.52 : 0.38;
      this.sunLight.position.set(-14, 18, -12);
      this.hemiLight.color.set('#475569');
      this.hemiLight.groundColor.set(isSnow ? '#334155' : '#0f172a');
      this.hemiLight.intensity = isSnow ? 0.42 : 0.30;
      this.scene.environmentIntensity = 0.25;
      this.interiorLightsGroup.visible = true;
    } else {
      this.scene.fog = new THREE.FogExp2(isSnow ? '#dbeafe' : '#d7ecfa', isSnow ? 0.012 : 0.006);
      this.sunLight.color.set(isSnow ? '#f0f9ff' : '#fff9ee');
      this.sunLight.intensity = isSnow ? 1.45 : 1.65;
      this.sunLight.position.set(18, 26, 16);
      this.hemiLight.color.set('#e0f2fe');
      this.hemiLight.groundColor.set(isSnow ? '#cbd5e1' : '#4c7c48');
      this.hemiLight.intensity = isSnow ? 0.95 : 0.85;
      this.scene.environmentIntensity = 0.60;
      this.interiorLightsGroup.visible = false;
    }
  }

  setOrbitPreset(preset) {
    if (this.walkMode) return;
    if (preset === 'front') {
      this.camera.position.set(0.5, 8.5, 19);
      this.controls.target.set(0, 1.0, 0);
    } else if (preset === 'garage') {
      this.camera.position.set(15, 7.5, 12.5);
      this.controls.target.set(8.2, 1.0, 1.2);
    } else if (preset === 'gym') {
      this.camera.position.set(15.5, 7.2, -9.2);
      this.controls.target.set(8.2, 1.0, -4.2);
    } else if (preset === 'backyard') {
      this.camera.position.set(-11, 9.5, -18.5);
      this.controls.target.set(-1.5, 1.0, -5.5);
    } else if (preset === 'top') {
      this.camera.position.set(0, 26, 6);
      this.controls.target.set(0, 0, -0.5);
    } else {
      this.camera.position.set(13, 11.5, 16);
      this.controls.target.set(0, 0.9, -0.5);
    }
    this.controls.update();
  }

  setWalkMode(enabled) {
    if (this.walkMode === enabled) return;
    this.walkMode = enabled;
    this.controls.enabled = !enabled;

    if (enabled) {
      this.walkPos.set(0.4, 1.65, 6.2);
      this.walkYaw = 0;
      this.walkPitch = -0.04;
      this.syncWalkCamera();
    } else {
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
      this.onWalkUpdate(null);
      this.setOrbitPreset('default');
    }
  }

  teleportWalk(x, z, yaw = 0) {
    this.walkPos.set(x, 1.65, z);
    this.walkYaw = yaw;
    this.walkPitch = -0.04;
    this.syncWalkCamera();
  }

  syncWalkCamera() {
    this.camera.position.copy(this.walkPos);
    const euler = new THREE.Euler(this.walkPitch, this.walkYaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);
    this.onWalkUpdate({ x: this.walkPos.x, z: this.walkPos.z, yaw: this.walkYaw });
  }

  // ==================== BUILD ARCHITECTURE & ITEMS ====================

  clearGroup(group) {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  rebuildAll() {
    this.clearGroup(this.archGroup);
    this.clearGroup(this.itemsGroup);
    this.clearGroup(this.roofGroup);
    this.clearGroup(this.interiorLightsGroup);
    this.itemMeshes.clear();
    this.animRegistry = [];

    // 1. Floor Zones (supports custom color tint on every floor!)
    this.store.plan.floors.forEach((f, idx) => {
      const matDef = FLOOR_MAT_MAP[f.material] || FLOOR_MATERIALS[0];
      const tex = (this.textures[f.material] || this.textures.wood).clone();
      tex.needsUpdate = true;
      tex.repeat.set(Math.max(1, f.w / 2), Math.max(1, f.d / 2));

      const floorMat = new THREE.MeshStandardMaterial({
        map: tex,
        color: f.color ? new THREE.Color(f.color) : new THREE.Color(0xffffff),
        roughness: matDef.roughness,
        metalness: 0.04,
      });

      const mesh = new THREE.Mesh(new THREE.BoxGeometry(f.w, 0.045, f.d), floorMat);
      mesh.position.set(f.x + f.w / 2, 0.022 + idx * 0.002, f.z + f.d / 2);
      mesh.receiveShadow = true;
      mesh.userData = { kind: 'floor', id: f.id };
      this.archGroup.add(mesh);
    });

    // 2. Walls with cut openings (Doors, Windows & Roll-up Garage Doors!)
    for (const wall of this.store.plan.walls) {
      this.buildWallMesh(wall);
    }

    // 3. Optional roof slab (colorable!) + warm interior lights
    if (this.store.plan.walls.length > 0) {
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      let maxH = 2.95;
      for (const w of this.store.plan.walls) {
        minX = Math.min(minX, w.x1, w.x2);
        maxX = Math.max(maxX, w.x1, w.x2);
        minZ = Math.min(minZ, w.z1, w.z2);
        maxZ = Math.max(maxZ, w.z1, w.z2);
        maxH = Math.max(maxH, w.height || 2.95);
      }
      const rw = maxX - minX + 0.9;
      const rd = maxZ - minZ + 0.9;
      const roofSlab = new THREE.Mesh(
        new THREE.BoxGeometry(rw, 0.22, rd),
        new THREE.MeshStandardMaterial({ color: this.store.plan.roofColor || '#334155', roughness: 0.72, metalness: 0.1 })
      );
      roofSlab.position.set((minX + maxX) / 2, maxH + 0.11, (minZ + maxZ) / 2);
      roofSlab.castShadow = true;
      roofSlab.receiveShadow = true;
      this.roofGroup.add(roofSlab);

      for (const lx of [minX + (maxX - minX) * 0.22, minX + (maxX - minX) * 0.52, minX + (maxX - minX) * 0.80]) {
        for (const lz of [minZ + (maxZ - minZ) * 0.32, minZ + (maxZ - minZ) * 0.72]) {
          const light = new THREE.PointLight(0xffe4b5, 2.0, 14, 1.5);
          light.position.set(lx, maxH - 0.35, lz);
          this.interiorLightsGroup.add(light);
        }
      }
    }
    this.roofGroup.visible = !!this.store.ui.showRoof;

    // 4. Items (with animation registry for Live TV, Spinning AC Fan, Swings, Trees, Pool!)
    for (const item of this.store.plan.items) {
      const mesh = createItemMesh(item, this.animRegistry);
      mesh.position.set(item.x, 0.035, item.z);
      mesh.rotation.y = -(item.rotation || 0);
      const s = item.scale || 1;
      mesh.scale.set(s, s, s);
      mesh.userData = { kind: 'item', id: item.id };
      mesh.traverse((child) => {
        if (child.isMesh) {
          child.userData = { kind: 'item', id: item.id };
        }
      });
      this.itemsGroup.add(mesh);
      this.itemMeshes.set(item.id, mesh);
    }

    this.updateSelectionHighlight();
  }

  buildWallMesh(wall) {
    const dx = wall.x2 - wall.x1;
    const dz = wall.z2 - wall.z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;

    const angle = Math.atan2(dz, dx);
    const h = wall.height || 2.95;
    const thick = wall.thickness || 0.18;
    const wallGroup = new THREE.Group();
    wallGroup.position.set(wall.x1, 0, wall.z1);
    wallGroup.rotation.y = -angle;

    const isSel = this.store.ui.selection?.kind === 'wall' && this.store.ui.selection.id === wall.id;
    const wallMat = new THREE.MeshStandardMaterial({
      color: wall.color || '#f4f1ea',
      roughness: 0.78,
      metalness: 0.03,
      emissive: isSel ? new THREE.Color('#1d4ed8') : new THREE.Color(0x000000),
      emissiveIntensity: isSel ? 0.14 : 0,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#e6e2d8', roughness: 0.55 });

    const wallOpenings = this.store.plan.openings
      .filter((o) => o.wallId === wall.id)
      .map((o) => {
        const center = o.t * len;
        const hw = Math.min(o.width / 2, len / 2 - 0.05);
        return {
          ...o,
          start: Math.max(0.05, center - hw),
          end: Math.min(len - 0.05, center + hw),
        };
      })
      .sort((a, b) => a.start - b.start);

    const addSeg = (xStart, xEnd, yBottom, yTop) => {
      const segLen = xEnd - xStart;
      const segH = yTop - yBottom;
      if (segLen < 0.02 || segH < 0.02) return;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(segLen, segH, thick), wallMat);
      mesh.position.set(xStart + segLen / 2, yBottom + segH / 2, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { kind: 'wall', id: wall.id };
      wallGroup.add(mesh);

      // Architectural skirting / baseboard along floor-level wall segments
      if (yBottom < 0.05) {
        const base = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.10, thick + 0.022), trimMat);
        base.position.set(xStart + segLen / 2, 0.08, 0);
        base.userData = { kind: 'wall', id: wall.id };
        wallGroup.add(base);
      }
    };

    let cursor = 0;
    for (const o of wallOpenings) {
      if (o.start > cursor) {
        addSeg(cursor, o.start, 0, h);
      }
      const sill = o.sillHeight || 0;
      const top = Math.min(h - 0.05, sill + (o.height || 2.1));
      if (sill > 0.02) {
        addSeg(o.start, o.end, 0, sill);
      }
      if (top < h - 0.02) {
        addSeg(o.start, o.end, top, h);
      }
      this.buildOpeningDetail(wallGroup, o, o.start, o.end, sill, top, thick);
      cursor = Math.max(cursor, o.end);
    }

    if (cursor < len) {
      addSeg(cursor, len, 0, h);
    }

    // Crisp architectural top wall cap
    const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.01, 0.035, thick + 0.015), trimMat);
    cap.position.set(len / 2, h + 0.017, 0);
    cap.userData = { kind: 'wall', id: wall.id };
    wallGroup.add(cap);

    this.archGroup.add(wallGroup);
  }

  buildOpeningDetail(wallGroup, opening, start, end, sill, top, wallThick) {
    const def = CATALOG_MAP[opening.type];
    const w = end - start;
    const h = top - sill;
    const cx = (start + end) / 2;
    const cy = (sill + top) / 2;
    const frameThick = 0.06;
    const frameDepth = wallThick + 0.04;
    const customColor = opening.color || def?.color || '#334155';

    const tag = (mesh) => {
      mesh.userData = { kind: 'opening', id: opening.id };
      return mesh;
    };

    const frameMat = new THREE.MeshStandardMaterial({
      color: def?.openingKind === 'door' ? '#5c3c24' : customColor,
      roughness: 0.42,
      metalness: def?.openingKind === 'door' ? 0.05 : 0.35,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      roughness: 0.06,
      metalness: 0.35,
      transparent: true,
      opacity: 0.36,
    });

    const leftJamb = tag(new THREE.Mesh(new THREE.BoxGeometry(frameThick, h, frameDepth), frameMat));
    leftJamb.position.set(start + frameThick / 2, cy, 0);
    const rightJamb = tag(new THREE.Mesh(new THREE.BoxGeometry(frameThick, h, frameDepth), frameMat));
    rightJamb.position.set(end - frameThick / 2, cy, 0);
    const head = tag(new THREE.Mesh(new THREE.BoxGeometry(w, frameThick, frameDepth), frameMat));
    head.position.set(cx, top - frameThick / 2, 0);
    wallGroup.add(leftJamb, rightJamb, head);

    if (def?.openingKind === 'window') {
      const sillMesh = tag(new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, frameThick, frameDepth + 0.06), frameMat));
      sillMesh.position.set(cx, sill + frameThick / 2, 0);
      const glass = tag(new THREE.Mesh(new THREE.BoxGeometry(w - frameThick * 2, h - frameThick * 2, 0.02), glassMat));
      glass.position.set(cx, cy, 0);
      const mullion = tag(new THREE.Mesh(new THREE.BoxGeometry(0.04, h - frameThick * 2, 0.045), frameMat));
      mullion.position.set(cx, cy, 0);
      wallGroup.add(sillMesh, glass, mullion);
    } else if (def?.openingKind === 'garage_door') {
      // Sectional Roll-up Garage Door (open or closed!)
      const isOpen = opening.garageOpen !== false;
      const panelMat = new THREE.MeshStandardMaterial({ color: customColor, roughness: 0.45, metalness: 0.2 });
      const panelW = w - frameThick * 2;
      if (isOpen) {
        // Rolled up slightly visible under the lintel + ceiling tracks inside garage!
        const headerPanel = tag(new THREE.Mesh(new THREE.BoxGeometry(panelW, 0.36, 0.06), panelMat));
        headerPanel.position.set(cx, top - 0.22, 0);
        wallGroup.add(headerPanel);
        // Horizontal rolled-up door slab hovering near garage ceiling inside
        const rolled = tag(new THREE.Mesh(new THREE.BoxGeometry(panelW, 0.06, 1.85), panelMat));
        rolled.position.set(cx, top - 0.08, 1.0);
        wallGroup.add(rolled);
      } else {
        // 4 Horizontal sectional panels + top frosted glass windows
        const rows = 4;
        const rowH = (h - frameThick) / rows;
        for (let r = 0; r < rows; r++) {
          const py = sill + rowH * (r + 0.5);
          const p = tag(new THREE.Mesh(new THREE.BoxGeometry(panelW, rowH - 0.025, 0.06), panelMat));
          p.position.set(cx, py, 0);
          p.castShadow = true;
          wallGroup.add(p);
          if (r === rows - 1) {
            for (let g = -1.5; g <= 1.5; g += 1) {
              const win = tag(new THREE.Mesh(new THREE.BoxGeometry(panelW * 0.18, rowH * 0.48, 0.07), glassMat));
              win.position.set(cx + g * (panelW * 0.23), py, 0);
              wallGroup.add(win);
            }
          }
        }
      }
    } else if (def?.openingKind === 'sliding_door') {
      const panelW = (w - frameThick * 2) * 0.48;
      const panel1 = tag(new THREE.Mesh(new THREE.BoxGeometry(panelW, h - frameThick, 0.03), glassMat));
      panel1.position.set(start + frameThick + panelW / 2, cy, 0.02);
      const stile = tag(new THREE.Mesh(new THREE.BoxGeometry(0.05, h - frameThick, 0.05), frameMat));
      stile.position.set(start + frameThick + panelW, cy, 0.02);
      wallGroup.add(panel1, stile);
    } else {
      const doorLeafW = w - frameThick * 2;
      const pivot = new THREE.Group();
      pivot.position.set(start + frameThick, sill, 0);
      pivot.rotation.y = -1.12;
      const leaf = tag(new THREE.Mesh(
        new THREE.BoxGeometry(doorLeafW, h - frameThick, 0.048),
        new THREE.MeshStandardMaterial({ color: customColor, roughness: 0.48 })
      ));
      leaf.position.set(doorLeafW / 2, (h - frameThick) / 2, 0);
      leaf.castShadow = true;
      const knob = tag(new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 10, 10),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.18, metalness: 0.92 })
      ));
      knob.position.set(doorLeafW - 0.10, 0.96, 0.045);
      pivot.add(leaf, knob);
      wallGroup.add(pivot);
    }
  }

  syncItemTransforms() {
    for (const item of this.store.plan.items) {
      const mesh = this.itemMeshes.get(item.id);
      if (!mesh) continue;
      mesh.position.set(item.x, 0.035, item.z);
      mesh.rotation.y = -(item.rotation || 0);
      const s = item.scale || 1;
      mesh.scale.set(s, s, s);
    }
    this.updateSelectionHighlight();
  }

  updateSelectionHighlight() {
    const sel = this.store.ui.selection;
    if (!sel || sel.kind !== 'item') {
      this.selectionRing.visible = false;
      return;
    }
    const item = this.store.plan.items.find((i) => i.id === sel.id);
    if (!item) {
      this.selectionRing.visible = false;
      return;
    }
    const def = CATALOG_MAP[item.type];
    const r = Math.max(def.width, def.depth) * (item.scale || 1) * 0.62;
    this.selectionRing.visible = true;
    this.selectionRing.position.set(item.x, 0.055, item.z);
    this.selectionRing.scale.set(r, r, 1);
  }

  // ==================== INTERACTION & WALK-IN TOUR ====================

  bindEvents() {
    const dom = this.renderer.domElement;

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === dom;
    });

    let pointerDownPos = null;

    dom.addEventListener('pointerdown', (e) => {
      if (this.walkMode) {
        if (e.button === 0) {
          this.isLookDragging = true;
          this.lastLookPointer = { x: e.clientX, y: e.clientY };
        }
        return;
      }
      if (e.button === 0) {
        pointerDownPos = { x: e.clientX, y: e.clientY };
      }
    });

    // Click (without orbiting drag) in 3D selects ANY item, wall, opening, or floor for instant coloring!
    dom.addEventListener('pointerup', (e) => {
      if (this.walkMode || e.button !== 0 || !pointerDownPos) return;
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (moved > 5) return;

      const rect = dom.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.camera);

      // Priority: Items -> Walls/Openings/Floors
      const itemHits = this.raycaster.intersectObjects(this.itemsGroup.children, true);
      if (itemHits.length > 0 && itemHits[0].object.userData?.kind === 'item') {
        this.store.setSelection({ kind: 'item', id: itemHits[0].object.userData.id });
        return;
      }
      const archHits = this.raycaster.intersectObjects(this.archGroup.children, true);
      if (archHits.length > 0 && archHits[0].object.userData?.kind) {
        const { kind, id } = archHits[0].object.userData;
        this.store.setSelection({ kind, id });
      }
    });

    dom.addEventListener('dblclick', () => {
      if (this.walkMode && !this.isPointerLocked && dom.requestPointerLock) {
        dom.requestPointerLock();
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.walkMode) return;
      if (this.isPointerLocked) {
        this.walkYaw -= e.movementX * 0.0024;
        this.walkPitch = Math.max(-1.15, Math.min(1.15, this.walkPitch - e.movementY * 0.0024));
        this.syncWalkCamera();
      } else if (this.isLookDragging && this.lastLookPointer) {
        const dx = e.clientX - this.lastLookPointer.x;
        const dy = e.clientY - this.lastLookPointer.y;
        this.lastLookPointer = { x: e.clientX, y: e.clientY };
        this.walkYaw -= dx * 0.0045;
        this.walkPitch = Math.max(-1.15, Math.min(1.15, this.walkPitch - dy * 0.0045));
        this.syncWalkCamera();
      }
    });

    window.addEventListener('pointerup', () => {
      this.isLookDragging = false;
      this.lastLookPointer = null;
    });

    dom.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    });

    dom.addEventListener('drop', (e) => {
      e.preventDefault();
      const type = e.dataTransfer.getData('text/plain') || window.__dragCatalogType;
      if (!type || !CATALOG_MAP[type]) return;
      const rect = dom.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.camera);
      const hitPt = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.groundPlane, hitPt)) {
        const added = this.store.addItem(type, this.store.snap(hitPt.x), this.store.snap(hitPt.z), 0);
        if (!added && CATALOG_MAP[type].isOpening) {
          this.onToast('Drop doors & windows closer to a wall!', 'warn');
        }
      }
    });
  }

  collidesWithWalls(nx, nz) {
    const radius = 0.28;
    for (const wall of this.store.plan.walls) {
      const dx = wall.x2 - wall.x1;
      const dz = wall.z2 - wall.z1;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 0.01) continue;
      const len = Math.sqrt(lenSq);
      const t = Math.max(0, Math.min(1, ((nx - wall.x1) * dx + (nz - wall.z1) * dz) / lenSq));
      const px = wall.x1 + t * dx;
      const pz = wall.z1 + t * dz;
      const dist = Math.hypot(nx - px, nz - pz);
      if (dist < radius + (wall.thickness || 0.18) / 2) {
        const posAlong = t * len;
        let insideDoor = false;
        for (const o of this.store.plan.openings) {
          if (o.wallId !== wall.id) continue;
          const def = CATALOG_MAP[o.type];
          if (def?.openingKind === 'window') continue;
          if (def?.openingKind === 'garage_door' && o.garageOpen === false) continue;
          const center = o.t * len;
          if (Math.abs(posAlong - center) < o.width * 0.52) {
            insideDoor = true;
            break;
          }
        }
        if (!insideDoor) return true;
      }
    }
    return false;
  }

  updateWalkTour(dt) {
    if (!this.walkMode) return;

    if (this.store.ui.autoTour) {
      const waypoints = [
        { x: 0.4, z: 6.4, lookX: 0.4, lookZ: 1.0 },      // Front Entry
        { x: 0.2, z: 2.0, lookX: -2.2, lookZ: -1.8 },    // Hallway into Living & Running TV
        { x: -3.5, z: -0.8, lookX: -1.8, lookZ: -1.8 },  // Living Room watching Live TV
        { x: -9.0, z: -0.6, lookX: -10.2, lookZ: 1.8 },  // Inside Kids Place
        { x: -4.2, z: 2.4, lookX: -3.2, lookZ: 0.9 },    // Master Bedroom & Wardrobe Clothes
        { x: 0.2, z: -1.8, lookX: 2.5, lookZ: -2.4 },    // Kitchen & Stove
        { x: 4.1, z: -1.8, lookX: 5.0, lookZ: -3.2 },    // Laundry Room
        { x: 8.6, z: 5.8, lookX: 8.5, lookZ: 1.2 },      // Garage (Car & Cycle)
        { x: 8.4, z: -4.2, lookX: 9.6, lookZ: -4.2 },    // Home Gym
        { x: -3.5, z: -6.2, lookX: -10.0, lookZ: -7.0 }, // Backyard Deck, Pool & Kids Playground
      ];
      this.autoTourTime += dt * 0.16;
      const total = waypoints.length;
      const idx = Math.floor(this.autoTourTime) % total;
      const next = (idx + 1) % total;
      const frac = this.autoTourTime - Math.floor(this.autoTourTime);
      const smooth = frac * frac * (3 - 2 * frac);

      const pA = waypoints[idx];
      const pB = waypoints[next];
      this.walkPos.x = THREE.MathUtils.lerp(pA.x, pB.x, smooth);
      this.walkPos.z = THREE.MathUtils.lerp(pA.z, pB.z, smooth);
      const lx = THREE.MathUtils.lerp(pA.lookX, pB.lookX, smooth);
      const lz = THREE.MathUtils.lerp(pA.lookZ, pB.lookZ, smooth);
      this.walkYaw = Math.atan2(-(lx - this.walkPos.x), -(lz - this.walkPos.z));
      this.walkPitch = -0.06;
      this.syncWalkCamera();
      return;
    }

    let forward = 0;
    let strafe = 0;
    let turn = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD')) strafe += 1;
    if (this.keys.has('KeyA')) strafe -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyE')) turn -= 1;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyQ')) turn += 1;

    if (turn !== 0) {
      this.walkYaw += turn * 1.8 * dt;
    }

    if (forward !== 0 || strafe !== 0) {
      const speed = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 5.8 : 3.3) * dt;
      const fwdX = -Math.sin(this.walkYaw);
      const fwdZ = -Math.cos(this.walkYaw);
      const rightX = Math.cos(this.walkYaw);
      const rightZ = -Math.sin(this.walkYaw);

      let mx = fwdX * forward + rightX * strafe;
      let mz = fwdZ * forward + rightZ * strafe;
      const mag = Math.hypot(mx, mz) || 1;
      mx = (mx / mag) * speed;
      mz = (mz / mag) * speed;

      const tryX = this.walkPos.x + mx;
      const tryZ = this.walkPos.z + mz;
      if (!this.collidesWithWalls(tryX, this.walkPos.z)) {
        this.walkPos.x = Math.max(-28, Math.min(28, tryX));
      }
      if (!this.collidesWithWalls(this.walkPos.x, tryZ)) {
        this.walkPos.z = Math.max(-28, Math.min(28, tryZ));
      }
    }

    if (forward !== 0 || strafe !== 0 || turn !== 0) {
      this.syncWalkCamera();
    }
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    this.camera.aspect = rect.width / rect.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(rect.width, rect.height, false);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    // Run all live 3D animations (Running TV, Spinning AC fan, Stove Flames, Swings, Breeze, Pool, Snow!)
    for (const fn of this.animRegistry) {
      fn(this.elapsed, dt);
    }
    this.updateSnow(dt);

    if (this.walkMode) {
      this.updateWalkTour(dt);
    } else {
      this.controls.update();
    }
    this.renderer.render(this.scene, this.camera);
  }
}
