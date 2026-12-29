import * as THREE from 'three';
import { CATALOG_MAP } from '../data/catalog.js';

function mat(color, roughness = 0.62, metalness = 0.06, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function addBox(group, w, h, d, material, x = 0, y = 0, z = 0, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addCyl(group, rt, rb, h, material, x = 0, y = 0, z = 0, seg = 16, cast = true) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addSphere(group, r, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

// ==================== BOTANICAL PLANT HELPERS ====================

function shadeColor(hex, hShift = 0, sShift = 0, lShift = 0) {
  const c = new THREE.Color(hex);
  c.offsetHSL(hShift, sShift, lShift);
  return c;
}

function makeBotanicalLeafGeo(kind = 'broad') {
  const shape = new THREE.Shape();
  if (kind === 'monstera') {
    // Heart-shaped split-lobe tropical Monstera leaf
    shape.moveTo(0, 0);
    shape.bezierCurveTo(-0.14, 0.04, -0.22, 0.16, -0.18, 0.28);
    shape.lineTo(-0.08, 0.26); // split notch
    shape.lineTo(-0.16, 0.34);
    shape.bezierCurveTo(-0.15, 0.44, -0.06, 0.50, 0, 0.54);
    shape.bezierCurveTo(0.06, 0.50, 0.15, 0.44, 0.16, 0.34);
    shape.lineTo(0.08, 0.26); // split notch
    shape.lineTo(0.18, 0.28);
    shape.bezierCurveTo(0.22, 0.16, 0.14, 0.04, 0, 0);
  } else if (kind === 'fiddle') {
    // Violin-shaped Fiddle Leaf Fig blade
    shape.moveTo(0, 0);
    shape.bezierCurveTo(-0.09, 0.06, -0.13, 0.14, -0.09, 0.21);
    shape.bezierCurveTo(-0.16, 0.29, -0.15, 0.40, 0, 0.46);
    shape.bezierCurveTo(0.15, 0.40, 0.16, 0.29, 0.09, 0.21);
    shape.bezierCurveTo(0.13, 0.14, 0.09, 0.06, 0, 0);
  } else if (kind === 'sword') {
    // Tall tapered Snake Plant / Agave blade
    shape.moveTo(-0.045, 0);
    shape.quadraticCurveTo(-0.055, 0.32, 0, 0.68);
    shape.quadraticCurveTo(0.055, 0.32, 0.045, 0);
    shape.closePath();
  } else {
    // Tapered palm leaflet / garden leaf
    shape.moveTo(0, 0);
    shape.bezierCurveTo(-0.05, 0.12, -0.055, 0.28, 0, 0.42);
    shape.bezierCurveTo(0.055, 0.28, 0.05, 0.12, 0, 0);
  }
  const geo = new THREE.ShapeGeometry(shape, 7);
  // Gently bend the leaf vertices along Y for organic 3D arch & cup!
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const droop = -y * y * (kind === 'sword' ? 0.12 : 0.45);
    const cup = Math.abs(x) * 0.22;
    pos.setZ(i, droop + cup);
  }
  geo.computeVertexNormals();
  return geo;
}

const LEAF_GEO_MONSTERA = makeBotanicalLeafGeo('monstera');
const LEAF_GEO_FIDDLE = makeBotanicalLeafGeo('fiddle');
const LEAF_GEO_SWORD = makeBotanicalLeafGeo('sword');
const LEAF_GEO_BROAD = makeBotanicalLeafGeo('broad');

function addDesignerPot(group, rTop, rBot, h, potColor, withStand = true) {
  const potMat = mat(potColor, 0.42, 0.06);
  const rimMat = mat(shadeColor(potColor, 0, 0, 0.06), 0.38, 0.06);
  const soilMat = mat('#3a2618', 0.95, 0);
  const baseY = withStand ? 0.12 : 0;

  if (withStand) {
    const wood = mat('#8c5e3c', 0.62, 0.04);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addCyl(group, 0.015, 0.012, baseY + h * 0.45, wood, Math.cos(a) * (rBot * 0.95), (baseY + h * 0.45) / 2, Math.sin(a) * (rBot * 0.95), 8);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rBot * 0.96, 0.014, 8, 20), wood);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = baseY + 0.03;
    group.add(ring);
  }

  addCyl(group, rTop, rBot, h, potMat, 0, baseY + h / 2, 0, 20);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(rTop, 0.018, 10, 24), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = baseY + h - 0.01;
  group.add(rim);
  addCyl(group, rTop * 0.92, rTop * 0.92, 0.03, soilMat, 0, baseY + h - 0.02, 0, 16, false);

  // Decorative smooth river pebbles on soil surface
  const pebbleMat = mat('#d6d3d1', 0.55, 0.05);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const rad = rTop * (0.35 + (i % 2) * 0.3);
    addSphere(group, 0.022, pebbleMat, Math.cos(a) * rad, baseY + h, Math.sin(a) * rad, 1.3, 0.55, 1.0);
  }
  return baseY + h;
}

function add3DFlower(group, x, y, z, petalColor, scale = 1) {
  const fGroup = new THREE.Group();
  fGroup.position.set(x, y, z);
  const pMat = mat(petalColor, 0.52, 0.04);
  const centerMat = mat('#facc15', 0.5, 0);
  addSphere(fGroup, 0.026 * scale, centerMat, 0, 0.01 * scale, 0);
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    addSphere(fGroup, 0.032 * scale, pMat, Math.cos(a) * 0.036 * scale, 0, Math.sin(a) * 0.036 * scale, 1.15, 0.45, 1.15);
  }
  group.add(fGroup);
}

function addPalmFrond(parent, length, leafMat, archAngle = 0.5, droopStrength = 0.85, leafletPairs = 7) {
  const frond = new THREE.Group();
  const spineMat = mat('#3f6e33', 0.65, 0);
  const segs = leafletPairs;
  let py = 0;
  let pz = 0;
  let pitch = archAngle;
  const segLen = length / segs;

  for (let i = 0; i < segs; i++) {
    const ny = py + Math.cos(pitch) * segLen;
    const nz = pz + Math.sin(pitch) * segLen;
    const midY = (py + ny) / 2;
    const midZ = (pz + nz) / 2;

    const rachis = addCyl(frond, 0.012 * (1 - i / (segs + 2)), 0.015 * (1 - i / (segs + 2)), segLen * 1.05, spineMat, 0, midY, midZ, 6, false);
    rachis.rotation.x = pitch;

    // Pair of feathery leaflets fanning left & right
    const taper = Math.sin(((i + 0.6) / (segs + 0.5)) * Math.PI);
    const lScale = (0.55 + taper * 0.95) * (length * 0.45);
    for (const side of [-1, 1]) {
      const blade = new THREE.Mesh(LEAF_GEO_BROAD, leafMat);
      blade.position.set(0, midY, midZ);
      blade.scale.set(lScale * 0.72, lScale, lScale);
      blade.rotation.set(pitch + 0.25, side * 0.45, side * 1.18);
      blade.castShadow = true;
      frond.add(blade);
    }

    py = ny;
    pz = nz;
    pitch += droopStrength / segs;
  }
  parent.add(frond);
  return frond;
}

function addOrganicFoliageCluster(parent, x, y, z, radius, material, detail = 1) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  // Subtle organic bumpiness so foliage reads like rich leafy clusters, not smooth balls!
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n = 1 + 0.14 * Math.sin(vx * 7.1 + vy * 5.3) * Math.cos(vz * 6.7);
    pos.setXYZ(i, vx * n, vy * n * 0.86, vz * n);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// Live Animated Canvas Texture for Running 4K Smart TV
function createLiveTVScreen(channel = 'ocean') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const drawFrame = (t) => {
    if (channel === 'off') {
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, 256, 144);
      // Subtle glossy reflection band
      const g = ctx.createLinearGradient(0, 0, 256, 144);
      g.addColorStop(0, 'rgba(255,255,255,0.06)');
      g.addColorStop(0.5, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(255,255,255,0.03)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 144);
      texture.needsUpdate = true;
      return;
    }

    if (channel === 'sports') {
      // Live Soccer Match
      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, 0, 256, 144);
      // Mowed grass stripes
      ctx.fillStyle = '#16a34a';
      for (let x = 0; x < 256; x += 32) {
        ctx.fillRect(x, 0, 16, 144);
      }
      // Pitch markings
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 24, 228, 108);
      ctx.beginPath();
      ctx.moveTo(128, 24);
      ctx.lineTo(128, 132);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(128, 78, 20, 0, Math.PI * 2);
      ctx.stroke();

      // Animated players
      for (let i = 0; i < 6; i++) {
        const px = 40 + ((i * 34 + Math.sin(t * 1.4 + i) * 26) % 180);
        const py = 46 + (i % 3) * 28 + Math.cos(t * 1.8 + i * 2) * 10;
        ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#3b82f6';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Moving soccer ball
      const bx = 128 + Math.sin(t * 2.2) * 78;
      const by = 78 + Math.cos(t * 3.1) * 34;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Scoreboard HUD
      ctx.fillStyle = 'rgba(15,23,42,0.88)';
      ctx.fillRect(10, 6, 126, 18);
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText('LIVE  RED 2 - 1 BLU', 16, 18);
    } else if (channel === 'city') {
      // Sunset / Neon City Skyline
      const sky = ctx.createLinearGradient(0, 0, 0, 110);
      sky.addColorStop(0, '#1e1b4b');
      sky.addColorStop(0.55, '#db2777');
      sky.addColorStop(1, '#fb923c');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 256, 144);
      // Glowing Sun
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(128, 72 + Math.sin(t * 0.4) * 5, 24, 0, Math.PI * 2);
      ctx.fill();
      // Skyline buildings
      const heights = [48, 76, 62, 92, 54, 84, 68, 52, 72, 44];
      heights.forEach((bh, i) => {
        const bx = i * 26;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(bx, 122 - bh, 23, bh);
        // Blinking lit windows
        for (let wy = 126 - bh; wy < 114; wy += 9) {
          for (let wx = bx + 4; wx < bx + 19; wx += 7) {
            if (((i * 7 + wy + Math.floor(t * 0.5)) % 3) !== 0) {
              ctx.fillStyle = '#fef08a';
              ctx.fillRect(wx, wy, 4, 5);
            }
          }
        }
      });
      // Moving cars on bridge
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 122, 256, 22);
      for (let c = 0; c < 4; c++) {
        const cx = ((t * 48 + c * 68) % 280) - 12;
        ctx.fillStyle = c % 2 === 0 ? '#38bdf8' : '#f43f5e';
        ctx.fillRect(cx, 129, 14, 5);
      }
    } else if (channel === 'news') {
      // News & Weather Studio
      const bg = ctx.createLinearGradient(0, 0, 256, 144);
      bg.addColorStop(0, '#0c4a6e');
      bg.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 256, 144);
      // Studio globe rings
      ctx.strokeStyle = 'rgba(56,189,248,0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(190, 62, 34 + Math.sin(t * 2) * 3, 0, Math.PI * 2);
      ctx.stroke();
      // Anchor silhouette
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(82, 56, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(60, 72, 44, 40);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(14, 102, 228, 12);
      // Weather box
      ctx.fillStyle = 'rgba(15,23,42,0.75)';
      ctx.fillRect(148, 26, 92, 62);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('72°F', 168, 56);
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '10px sans-serif';
      ctx.fillText('SUNNY & CLEAR', 156, 74);
      // Breaking News Ticker
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 120, 256, 24);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      const ticker = 'BREAKING: HOMECRAFT 3D SMART HOME LIVE • SUNNY WEATHER AHEAD •   ';
      const offset = (t * 45) % 340;
      ctx.fillText(ticker + ticker, 10 - offset, 136);
    } else {
      // 'ocean' — Nature Documentary: Tropical Ocean Waves & Moving Clouds
      const sky = ctx.createLinearGradient(0, 0, 0, 86);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(1, '#7dd3fc');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 256, 86);

      // Sun
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(208, 30, 15, 0, Math.PI * 2);
      ctx.fill();

      // Drifting clouds
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      for (let i = 0; i < 3; i++) {
        const cx = ((t * 14 + i * 95) % 300) - 24;
        const cy = 24 + (i % 2) * 18;
        ctx.beginPath();
        ctx.arc(cx, cy, 11, 0, Math.PI * 2);
        ctx.arc(cx + 12, cy - 3, 13, 0, Math.PI * 2);
        ctx.arc(cx + 24, cy, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant tropical island
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(76, 88, 32, Math.PI, 0);
      ctx.fill();

      // Animated Ocean Waves
      const sea = ctx.createLinearGradient(0, 82, 0, 144);
      sea.addColorStop(0, '#0369a1');
      sea.addColorStop(1, '#06b6d4');
      ctx.fillStyle = sea;
      ctx.fillRect(0, 82, 256, 62);

      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      for (let row = 0; row < 4; row++) {
        ctx.beginPath();
        const yBase = 92 + row * 13;
        for (let x = 0; x <= 256; x += 12) {
          const y = yBase + Math.sin(x * 0.06 + t * 2.4 + row) * 3;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // Channel badge
      ctx.fillStyle = 'rgba(15,23,42,0.55)';
      ctx.fillRect(10, 10, 82, 16);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText('● 4K NATURE', 16, 21);
    }

    texture.needsUpdate = true;
  };

  drawFrame(0);
  return { texture, drawFrame };
}

function addHangingClothes(group, startX, endX, railY, depthZ = 0) {
  const palette = ['#ef4444', '#3b82f6', '#f59e0b', '#10b981', '#f8fafc', '#8b5cf6', '#ec4899', '#1e3a8a', '#f97316', '#14b8a6'];
  const count = Math.max(4, Math.floor((endX - startX) / 0.11));
  const step = (endX - startX) / count;
  const hangerMat = mat('#cbd5e1', 0.25, 0.85);

  for (let i = 0; i < count; i++) {
    const cx = startX + step * (i + 0.5);
    const col = palette[i % palette.length];
    const len = 0.52 + (i % 3) * 0.16; // shirts, jackets, long dresses
    // Wire hanger hook
    addCyl(group, 0.005, 0.005, 0.08, hangerMat, cx, railY - 0.04, depthZ, 6, false);
    // Garment body
    addBox(group, 0.065, len, 0.34, mat(col, 0.82, 0.02), cx, railY - 0.08 - len / 2, depthZ);
    // Collar detail
    addBox(group, 0.07, 0.05, 0.16, mat('#ffffff', 0.85, 0), cx, railY - 0.10, depthZ, false);
  }
}

export function createItemMesh(item, animRegistry = null) {
  const def = CATALOG_MAP[item.type];
  if (!def) return new THREE.Group();

  const group = new THREE.Group();
  const baseColor = item.color || def.color;
  const accent = item.accentColor || def.accent;
  const w = def.width;
  const d = def.depth;
  const h = def.height;

  switch (item.type) {
    // ==================== LAUNDRY, KITCHEN & AC ====================
    case 'washer':
    case 'dryer': {
      const bodyMat = mat(baseColor, 0.22, 0.25);
      const darkMat = mat('#1e293b', 0.3, 0.5);
      const glassMat = mat(accent, 0.08, 0.35, { transparent: true, opacity: 0.72 });
      const chromeMat = mat('#e2e8f0', 0.12, 0.9);
      addBox(group, w, h, d, bodyMat, 0, h / 2, 0);
      addBox(group, w * 0.96, 0.14, 0.05, mat('#f8fafc', 0.25, 0.1), 0, h - 0.10, d / 2 - 0.01);
      const dial = addCyl(group, 0.035, 0.035, 0.03, chromeMat, 0, h - 0.10, d / 2 + 0.015, 16, false);
      dial.rotation.x = Math.PI / 2;
      addBox(group, 0.14, 0.05, 0.015, mat('#0f172a', 0.2, 0.1, { emissive: accent, emissiveIntensity: 0.6 }), w * 0.22, h - 0.10, d / 2 + 0.015, false);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(w * 0.28, 0.032, 12, 24), chromeMat);
      ring.position.set(0, h * 0.46, d / 2 + 0.01);
      group.add(ring);
      const drum = addCyl(group, w * 0.26, w * 0.26, 0.04, glassMat, 0, h * 0.46, d / 2 - 0.005, 20, false);
      drum.rotation.x = Math.PI / 2;
      const inner = addCyl(group, w * 0.20, w * 0.20, 0.02, darkMat, 0, h * 0.46, d / 2 - 0.03, 18, false);
      inner.rotation.x = Math.PI / 2;
      break;
    }

    case 'laundry_tower': {
      const bodyMat = mat(baseColor, 0.22, 0.25);
      const chromeMat = mat('#e2e8f0', 0.12, 0.9);
      const glassMat = mat(accent, 0.1, 0.4, { transparent: true, opacity: 0.72 });
      addBox(group, w, h, d, bodyMat, 0, h / 2, 0);
      addBox(group, w + 0.01, 0.14, d + 0.01, mat('#334155', 0.35, 0.4), 0, h * 0.5, 0);
      for (const cy of [h * 0.25, h * 0.75]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(w * 0.27, 0.028, 10, 22), chromeMat);
        ring.position.set(0, cy, d / 2 + 0.01);
        group.add(ring);
        const glass = addCyl(group, w * 0.25, w * 0.25, 0.03, glassMat, 0, cy, d / 2, 18, false);
        glass.rotation.x = Math.PI / 2;
      }
      break;
    }

    case 'laundry_sink': {
      const cabMat = mat(baseColor, 0.4, 0.05);
      const steelMat = mat('#cbd5e1', 0.18, 0.85);
      addBox(group, w, h - 0.04, d, cabMat, 0, (h - 0.04) / 2, 0);
      addBox(group, w + 0.02, 0.05, d + 0.02, mat('#f8fafc', 0.25, 0.1), 0, h - 0.025, 0);
      addBox(group, w * 0.72, 0.06, d * 0.62, mat(accent, 0.2, 0.75), 0, h - 0.01, 0.02);
      addCyl(group, 0.018, 0.022, 0.24, steelMat, 0, h + 0.11, -d * 0.34, 10);
      addBox(group, 0.03, 0.03, 0.16, steelMat, 0, h + 0.22, -d * 0.26);
      break;
    }

    case 'stove': {
      const steelMat = mat(baseColor, 0.18, 0.82);
      const darkMat = mat(accent, 0.35, 0.45);
      const chromeMat = mat('#e2e8f0', 0.12, 0.92);
      const grateMat = mat('#111827', 0.72, 0.55);
      const flameMode = item.stoveFlame || 'high'; // 'high' | 'simmer' | 'off'

      addBox(group, w, h - 0.04, d, steelMat, 0, (h - 0.04) / 2, 0);
      addBox(group, w, 0.24, 0.08, steelMat, 0, h + 0.08, -d / 2 + 0.04);
      addBox(group, w * 0.94, 0.03, d * 0.86, darkMat, 0, h - 0.02, 0.02);

      const bx = w * 0.24;
      const bz = d * 0.20;
      const burners = [[-bx, -bz], [bx, -bz], [-bx, bz], [bx, bz]];
      const blueFlameMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.92,
      });
      const orangeFlameMat = new THREE.MeshBasicMaterial({
        color: '#fb923c',
        transparent: true,
        opacity: 0.88,
      });
      const yellowTipMat = new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.92,
      });

      const flameGroups = [];

      for (const [bIdx, [cx, cz]] of burners.entries()) {
        // Burner cap & cast-iron cross grate
        addCyl(group, 0.082, 0.095, 0.022, grateMat, cx, h, cz, 16);
        addBox(group, 0.21, 0.014, 0.016, grateMat, cx, h + 0.016, cz, false);
        addBox(group, 0.016, 0.014, 0.21, grateMat, cx, h + 0.016, cz, false);

        if (flameMode !== 'off') {
          const fScale = flameMode === 'simmer' ? 0.58 : 1.0;
          const fGroup = new THREE.Group();
          fGroup.position.set(cx, h + 0.016, cz);

          // Glowing blue gas ring around the burner
          const blueRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.013 * fScale, 8, 20), blueFlameMat);
          blueRing.rotation.x = Math.PI / 2;
          fGroup.add(blueRing);

          // 8 Dancing blue & orange/yellow gas flame tongues around each burner!
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            const r = 0.068;
            const fx = Math.cos(a) * r;
            const fz = Math.sin(a) * r;

            const blueJet = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.055 * fScale, 6), blueFlameMat);
            blueJet.position.set(fx, 0.026 * fScale, fz);
            fGroup.add(blueJet);

            // Bright orange/yellow flame tip dancing above the blue gas base
            const tip = new THREE.Mesh(
              new THREE.ConeGeometry(0.011, 0.065 * fScale, 6),
              k % 2 === 0 ? orangeFlameMat : yellowTipMat
            );
            tip.position.set(fx * 0.92, 0.055 * fScale, fz * 0.92);
            fGroup.add(tip);
          }

          // Central warm flame core
          const centerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.085 * fScale, 7), orangeFlameMat);
          centerFlame.position.y = 0.045 * fScale;
          fGroup.add(centerFlame);

          group.add(fGroup);
          flameGroups.push({ fGroup, phase: bIdx * 1.7, baseScale: fScale });
        }
      }

      // Warm flickering firelight illuminating cooktop & kitchen
      if (flameMode !== 'off') {
        const stoveLight = new THREE.PointLight('#fb923c', flameMode === 'simmer' ? 0.55 : 1.15, 3.6, 1.8);
        stoveLight.position.set(0, h + 0.25, 0);
        group.add(stoveLight);

        if (animRegistry) {
          animRegistry.push((t) => {
            const pulse = 0.88 + Math.sin(t * 15.0) * 0.14 + Math.cos(t * 23.0) * 0.08;
            stoveLight.intensity = (flameMode === 'simmer' ? 0.55 : 1.15) * pulse;
            for (const fg of flameGroups) {
              const sy = 0.82 + Math.sin(t * 16.0 + fg.phase) * 0.22 + Math.cos(t * 27.0 + fg.phase) * 0.12;
              const sx = 0.94 + Math.sin(t * 12.0 + fg.phase) * 0.08;
              fg.fGroup.scale.set(sx, sy, sx);
              fg.fGroup.rotation.y = Math.sin(t * 6.0 + fg.phase) * 0.12;
            }
          });
        }
      }

      for (let i = -2; i <= 2; i++) {
        const knob = addCyl(group, 0.024, 0.024, 0.03, chromeMat, i * 0.13, h - 0.09, d / 2 + 0.015, 12, false);
        knob.rotation.x = Math.PI / 2;
      }
      addBox(group, w * 0.84, h * 0.56, 0.03, mat('#0f172a', 0.12, 0.55), 0, h * 0.44, d / 2 + 0.005);
      addBox(
        group,
        w * 0.62,
        h * 0.32,
        0.035,
        mat('#1e293b', 0.06, 0.65, flameMode !== 'off' ? { emissive: '#9a3412', emissiveIntensity: 0.35 } : {}),
        0,
        h * 0.44,
        d / 2 + 0.01
      );
      addBox(group, w * 0.72, 0.028, 0.05, chromeMat, 0, h * 0.72, d / 2 + 0.035);
      break;
    }

    case 'fridge': {
      const steelMat = mat(baseColor, 0.18, 0.78);
      const handleMat = mat(accent, 0.18, 0.88);
      addBox(group, w, h, d, steelMat, 0, h / 2, 0);
      addBox(group, 0.012, h * 0.62, 0.02, mat('#334155', 0.5, 0.3), 0, h * 0.67, d / 2);
      addBox(group, w * 0.98, 0.014, 0.02, mat('#334155', 0.5, 0.3), 0, h * 0.35, d / 2);
      addBox(group, 0.025, 0.55, 0.045, handleMat, -0.055, h * 0.68, d / 2 + 0.025);
      addBox(group, 0.025, 0.55, 0.045, handleMat, 0.055, h * 0.68, d / 2 + 0.025);
      addBox(group, 0.55, 0.025, 0.045, handleMat, 0, h * 0.30, d / 2 + 0.025);
      addBox(group, 0.16, 0.26, 0.03, mat('#1e293b', 0.3, 0.4), -w * 0.25, h * 0.68, d / 2 + 0.004);
      break;
    }

    case 'kitchen_sink':
    case 'cabinet_counter': {
      const cabMat = mat(baseColor, 0.42, 0.05);
      const topMat = mat(accent, 0.22, 0.12);
      addBox(group, w, h - 0.05, d - 0.03, cabMat, 0, (h - 0.05) / 2, -0.01);
      addBox(group, w + 0.02, 0.05, d + 0.02, topMat, 0, h - 0.025, 0);
      const doors = Math.max(2, Math.round(w / 0.5));
      const dw = (w - 0.08) / doors;
      for (let i = 0; i < doors; i++) {
        const cx = -w / 2 + 0.04 + dw * (i + 0.5);
        addBox(group, dw - 0.03, h * 0.72, 0.018, mat(baseColor, 0.35, 0.08), cx, h * 0.44, d / 2 - 0.01);
        addBox(group, 0.016, 0.12, 0.025, mat('#94a3b8', 0.18, 0.85), cx + dw * 0.32, h * 0.66, d / 2 + 0.005);
      }
      if (item.type === 'kitchen_sink') {
        const steelMat = mat('#94a3b8', 0.15, 0.88);
        addBox(group, 0.68, 0.02, 0.44, steelMat, 0, h + 0.002, 0.02);
        addCyl(group, 0.018, 0.022, 0.26, mat('#e2e8f0', 0.12, 0.92), 0, h + 0.12, -d * 0.32, 10);
        addBox(group, 0.028, 0.028, 0.16, mat('#e2e8f0', 0.12, 0.92), 0, h + 0.24, -d * 0.24);
      }
      break;
    }

    case 'kitchen_island': {
      const baseMat = mat(baseColor, 0.45, 0.1);
      const marbleMat = mat(accent, 0.18, 0.08);
      addBox(group, w * 0.92, h - 0.06, d * 0.78, baseMat, 0, (h - 0.06) / 2, -0.04);
      addBox(group, w, 0.06, d, marbleMat, 0, h - 0.03, 0);
      const stoolWood = mat('#a37147', 0.5, 0.05);
      const legMat = mat('#1e293b', 0.3, 0.75);
      for (const sx of [-w * 0.3, 0, w * 0.3]) {
        const sz = d * 0.45;
        addCyl(group, 0.17, 0.16, 0.045, stoolWood, sx, 0.66, sz, 14);
        addCyl(group, 0.022, 0.028, 0.64, legMat, sx, 0.32, sz, 10);
      }
      break;
    }

    case 'ac_indoor': {
      const y = def.mountY || 2.18;
      const bodyMat = mat(baseColor, 0.25, 0.12);
      const darkVent = mat('#1e293b', 0.5, 0.2);
      const ledMat = mat(accent, 0.2, 0.1, { emissive: accent, emissiveIntensity: 0.9 });
      // Main curved-style split AC indoor unit mounted high on wall
      addBox(group, w, h, d, bodyMat, 0, y, 0);
      // Front bevel panel
      addBox(group, w - 0.04, h * 0.68, 0.03, mat(baseColor, 0.2, 0.15), 0, y + 0.04, d / 2 + 0.01);
      // Dark air-intake/exhaust slot at bottom
      addBox(group, w * 0.88, 0.07, 0.04, darkVent, 0, y - h * 0.34, d / 2 + 0.005);
      // Animated oscillating louver flap
      const flap = addBox(group, w * 0.84, 0.016, 0.06, bodyMat, 0, y - h * 0.36, d / 2 + 0.03, false);
      // Digital LED temperature display strip
      addBox(group, 0.16, 0.055, 0.015, mat('#0f172a', 0.2, 0.1), w * 0.28, y + 0.04, d / 2 + 0.026, false);
      addBox(group, 0.09, 0.024, 0.018, ledMat, w * 0.28, y + 0.04, d / 2 + 0.029, false);
      // Status dot
      addSphere(group, 0.012, mat('#22c55e', 0.2, 0, { emissive: '#22c55e', emissiveIntensity: 1.0 }), w * 0.40, y + 0.04, d / 2 + 0.028);

      if (animRegistry) {
        animRegistry.push((t) => {
          flap.rotation.x = 0.35 + Math.sin(t * 1.4) * 0.28;
        });
      }
      break;
    }

    case 'ac_outdoor': {
      const boxMat = mat(baseColor, 0.4, 0.45);
      const grilleMat = mat(accent, 0.45, 0.65);
      const bladeMat = mat('#1e293b', 0.35, 0.5);
      // Concrete mounting pad
      addBox(group, w + 0.12, 0.06, d + 0.12, mat('#94a3b8', 0.85, 0), 0, 0.03, 0);
      // Outer metal AC condenser box
      addBox(group, w, h, d, boxMat, 0, 0.06 + h / 2, 0);
      // Dark recessed fan chamber on front
      const fanY = 0.06 + h * 0.52;
      const fanX = -w * 0.14;
      const recess = addCyl(group, 0.27, 0.27, 0.06, mat('#0f172a', 0.8, 0.2), fanX, fanY, d / 2 - 0.01, 22, false);
      recess.rotation.x = Math.PI / 2;

      // Spinning 3-blade condenser fan
      const rotor = new THREE.Group();
      rotor.position.set(fanX, fanY, d / 2 + 0.005);
      addCyl(rotor, 0.055, 0.055, 0.04, grilleMat, 0, 0, 0, 12, false).rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.23, 0.015), bladeMat);
        const a = (i / 3) * Math.PI * 2;
        blade.position.set(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0);
        blade.rotation.z = a + 0.3;
        rotor.add(blade);
      }
      group.add(rotor);

      // Protective circular fan grille rings
      for (const r of [0.27, 0.18, 0.10]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 24), grilleMat);
        ring.position.set(fanX, fanY, d / 2 + 0.025);
        group.add(ring);
      }
      // Side panel louvers & refrigerant pipe box
      addBox(group, 0.22, h * 0.72, 0.03, grilleMat, w * 0.30, fanY, d / 2 + 0.005);
      addCyl(group, 0.02, 0.02, 0.45, mat('#b45309', 0.3, 0.85), w / 2 + 0.02, 0.35, -0.05, 8);

      if (animRegistry) {
        animRegistry.push((t) => {
          rotor.rotation.z = -t * 9.5;
        });
      }
      break;
    }

    // ==================== HOME GYM EQUIPMENT ====================
    case 'treadmill': {
      const frame = mat(baseColor, 0.32, 0.65);
      const accentMat = mat(accent, 0.3, 0.45);
      const chrome = mat('#cbd5e1', 0.15, 0.9);
      const beltMat = mat('#111827', 0.85, 0.05);
      // Deck base & side footrails
      addBox(group, w, 0.14, d * 0.86, frame, 0, 0.10, 0.10);
      addBox(group, 0.08, 0.16, d * 0.84, accentMat, -w / 2 + 0.04, 0.12, 0.10);
      addBox(group, 0.08, 0.16, d * 0.84, accentMat, w / 2 - 0.04, 0.12, 0.10);
      // Running belt + animated moving stripe markers!
      addBox(group, w - 0.20, 0.03, d * 0.78, beltMat, 0, 0.18, 0.12, false);
      const stripes = [];
      for (let i = 0; i < 6; i++) {
        const st = addBox(group, w - 0.24, 0.034, 0.025, mat('#334155', 0.7, 0.1), 0, 0.182, -0.5 + i * 0.25, false);
        stripes.push(st);
      }
      // Front motor hood
      addBox(group, w - 0.04, 0.24, 0.38, frame, 0, 0.20, -d * 0.38);
      // Twin upright console columns + handrails
      for (const sx of [-w * 0.42, w * 0.42]) {
        const post = addBox(group, 0.07, 1.18, 0.09, frame, sx, 0.74, -d * 0.34);
        post.rotation.x = 0.16;
        addBox(group, 0.05, 0.05, 0.62, frame, sx, 1.04, -d * 0.14);
        addCyl(group, 0.024, 0.024, 0.26, chrome, sx, 1.04, -d * 0.10, 8).rotation.x = Math.PI / 2;
      }
      // Digital workout display console
      const consoleBox = addBox(group, w * 0.94, 0.34, 0.14, frame, 0, 1.28, -d * 0.28);
      consoleBox.rotation.x = -0.45;
      const screen = addBox(group, w * 0.56, 0.18, 0.02, mat('#0f172a', 0.15, 0.2, { emissive: '#38bdf8', emissiveIntensity: 0.75 }), 0, 1.32, -d * 0.24, false);
      screen.rotation.x = -0.45;
      // Red safety key
      addBox(group, 0.06, 0.04, 0.02, accentMat, 0, 1.20, -d * 0.20, false);

      if (animRegistry) {
        animRegistry.push((t) => {
          for (let i = 0; i < stripes.length; i++) {
            const z = ((t * 1.1 + i * 0.25) % 1.48) - 0.62;
            stripes[i].position.z = z;
          }
        });
      }
      break;
    }

    case 'bench_press': {
      const steel = mat(baseColor, 0.3, 0.75);
      const pad = mat('#111827', 0.75, 0.05);
      const plateMat = mat(accent, 0.35, 0.45);
      const chrome = mat('#e2e8f0', 0.12, 0.95);
      // Weight bench frame & padded leather seat/back
      addBox(group, 0.36, 0.10, 1.24, pad, 0, 0.48, 0.14);
      addBox(group, 0.10, 0.42, 0.10, steel, 0, 0.24, 0.62);
      addBox(group, 0.10, 0.42, 0.10, steel, 0, 0.24, -0.34);
      addBox(group, 0.58, 0.06, 0.10, steel, 0, 0.05, 0.62);
      // Upright barbell rack columns
      for (const sx of [-0.46, 0.46]) {
        addBox(group, 0.07, 1.34, 0.07, steel, sx, 0.67, -0.42);
        addBox(group, 0.07, 0.07, 0.75, steel, sx, 0.05, -0.25);
        // J-cups holding the barbell
        addBox(group, 0.09, 0.08, 0.12, chrome, sx, 1.12, -0.36);
      }
      addBox(group, 0.96, 0.06, 0.06, steel, 0, 0.22, -0.42);
      // Chrome Olympic Barbell + Weight Plates on both ends!
      addCyl(group, 0.018, 0.018, 1.56, chrome, 0, 1.18, -0.36, 12).rotation.z = Math.PI / 2;
      for (const side of [-1, 1]) {
        for (const [offset, radius, thick] of [[0.56, 0.22, 0.045], [0.62, 0.18, 0.04], [0.67, 0.14, 0.035]]) {
          const plate = addCyl(group, radius, radius, thick, plateMat, side * offset, 1.18, -0.36, 20);
          plate.rotation.z = Math.PI / 2;
        }
      }
      break;
    }

    case 'dumbbell_rack': {
      const steel = mat(baseColor, 0.35, 0.72);
      const weightCol = mat('#111827', 0.65, 0.2);
      const trim = mat(accent, 0.3, 0.5);
      const chrome = mat('#e2e8f0', 0.12, 0.95);
      // Side A-frame legs
      for (const sx of [-w / 2 + 0.06, w / 2 - 0.06]) {
        addBox(group, 0.06, h, 0.08, steel, sx, h / 2, -0.10);
        addBox(group, 0.06, 0.07, d, steel, sx, 0.05, 0);
      }
      // 2 Angled storage trays with accent lip
      for (const [ty, tz, count] of [[0.38, 0.05, 5], [0.78, -0.05, 6]]) {
        addBox(group, w, 0.04, 0.28, steel, 0, ty, tz);
        addBox(group, w, 0.04, 0.025, trim, 0, ty + 0.02, tz + 0.14);
        const step = (w - 0.24) / count;
        for (let i = 0; i < count; i++) {
          const dx = -w / 2 + 0.12 + step * (i + 0.5);
          const r = 0.05 + (1 - i / count) * 0.035;
          addCyl(group, 0.014, 0.014, 0.20, chrome, dx, ty + r + 0.02, tz, 8, false).rotation.x = Math.PI / 2;
          addCyl(group, r, r, 0.05, weightCol, dx, ty + r + 0.02, tz - 0.09, 6).rotation.x = Math.PI / 2;
          addCyl(group, r, r, 0.05, weightCol, dx, ty + r + 0.02, tz + 0.09, 6).rotation.x = Math.PI / 2;
        }
      }
      break;
    }

    case 'exercise_bike': {
      const frame = mat(baseColor, 0.25, 0.72);
      const accentMat = mat(accent, 0.28, 0.55);
      const chrome = mat('#e2e8f0', 0.14, 0.92);
      // Stabilizer feet
      addBox(group, w, 0.05, 0.08, frame, 0, 0.03, -0.44);
      addBox(group, w, 0.05, 0.08, frame, 0, 0.03, 0.44);
      addBox(group, 0.10, 0.08, 0.92, frame, 0, 0.07, 0);
      // Spinning heavy Flywheel in front
      const flywheel = new THREE.Group();
      flywheel.position.set(0, 0.44, -0.34);
      addCyl(flywheel, 0.24, 0.24, 0.07, chrome, 0, 0, 0, 22).rotation.z = Math.PI / 2;
      addCyl(flywheel, 0.18, 0.18, 0.075, accentMat, 0, 0, 0, 18, false).rotation.z = Math.PI / 2;
      addBox(flywheel, 0.085, 0.36, 0.03, frame, 0, 0, 0, false);
      group.add(flywheel);
      // Frame tubes + Seat post + Handlebar post
      const mainTube = addBox(group, 0.07, 0.62, 0.08, frame, 0, 0.42, 0.02);
      mainTube.rotation.x = 0.62;
      addCyl(group, 0.025, 0.028, 0.72, chrome, 0, 0.54, 0.34, 10);
      addBox(group, 0.18, 0.07, 0.28, mat('#111827', 0.7, 0.05), 0, 0.92, 0.34);
      addCyl(group, 0.028, 0.03, 0.86, chrome, 0, 0.64, -0.32, 10);
      addBox(group, 0.48, 0.04, 0.04, accentMat, 0, 1.08, -0.28);
      addBox(group, 0.22, 0.14, 0.03, mat('#0f172a', 0.15, 0.2, { emissive: accent, emissiveIntensity: 0.65 }), 0, 1.14, -0.32, false);

      if (animRegistry) {
        animRegistry.push((t) => {
          flywheel.rotation.x = -t * 5.2;
        });
      }
      break;
    }

    case 'yoga_mat': {
      const matCol = mat(baseColor, 0.88, 0);
      const ballCol = mat(accent, 0.22, 0.15);
      // Unrolled Yoga Mat + rolled top edge
      addBox(group, w, 0.016, d, matCol, 0, 0.008, 0, false);
      addCyl(group, 0.045, 0.045, w, mat(shadeColor(baseColor, 0, 0, -0.06), 0.85, 0), 0, 0.045, -d / 2 + 0.04, 12).rotation.z = Math.PI / 2;
      // Large glossy Stability / Exercise Ball
      addSphere(group, 0.31, ballCol, 0, 0.31, 0.36);
      // Cast-iron Kettlebell next to mat
      const kb = mat('#111827', 0.45, 0.55);
      addSphere(group, 0.11, kb, -0.24, 0.11, -0.45);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 8, 16), kb);
      handle.position.set(-0.24, 0.22, -0.45);
      group.add(handle);
      break;
    }

    case 'pullup_station': {
      const steel = mat(baseColor, 0.32, 0.72);
      const pad = mat(accent, 0.7, 0.05);
      // Heavy H-base
      addBox(group, w, 0.07, 0.08, steel, 0, 0.04, -d * 0.42);
      addBox(group, 0.08, 0.07, d, steel, -w * 0.42, 0.04, 0);
      addBox(group, 0.08, 0.07, d, steel, w * 0.42, 0.04, 0);
      // Twin tall vertical columns
      for (const sx of [-w * 0.36, w * 0.36]) {
        addBox(group, 0.07, h - 0.12, 0.07, steel, sx, (h - 0.12) / 2, -0.18);
        // Dip & knee-raise armrests
        addBox(group, 0.12, 0.06, 0.52, pad, sx, 1.32, 0.10);
      }
      // Backrest cushion
      addBox(group, 0.34, 0.48, 0.08, pad, 0, 1.48, -0.14);
      // Wide top pull-up bar with angled grips
      addCyl(group, 0.022, 0.022, w + 0.14, steel, 0, h - 0.06, 0.06, 10).rotation.z = Math.PI / 2;
      addBox(group, 0.06, 0.06, 0.30, steel, -w * 0.36, h - 0.06, -0.06);
      addBox(group, 0.06, 0.06, 0.30, steel, w * 0.36, h - 0.06, -0.06);
      break;
    }

    // ==================== GARAGE & VEHICLES ====================
    case 'car':
    case 'suv': {
      const isSUV = item.type === 'suv';
      const paintMat = mat(baseColor, 0.16, 0.68);
      const glassMat = mat('#1e293b', 0.06, 0.85, { transparent: true, opacity: 0.86 });
      const trimMat = mat(accent, 0.55, 0.25);
      const tireMat = mat('#111827', 0.88, 0.05);
      const rimMat = mat('#e2e8f0', 0.15, 0.92);
      const headMat = mat('#fef9c3', 0.1, 0.2, { emissive: '#fef08a', emissiveIntensity: 0.9 });
      const tailMat = mat('#ef4444', 0.2, 0.2, { emissive: '#dc2626', emissiveIntensity: 0.85 });

      const bodyH = isSUV ? 0.62 : 0.52;
      const cabH = isSUV ? 0.62 : 0.48;
      const cabLen = isSUV ? d * 0.56 : d * 0.44;
      const cabZ = isSUV ? -0.18 : -0.08;

      // Chassis lower body
      addBox(group, w * 0.96, bodyH, d * 0.96, paintMat, 0, 0.34 + bodyH / 2, 0);
      // Bumpers & dark lower skirt
      addBox(group, w * 0.98, 0.16, d * 0.99, trimMat, 0, 0.34, 0);
      // Upper cabin
      addBox(group, w * 0.84, cabH, cabLen, paintMat, 0, 0.34 + bodyH + cabH / 2 - 0.03, cabZ);
      // Windshields & side windows
      addBox(group, w * 0.80, cabH * 0.78, cabLen + 0.06, glassMat, 0, 0.34 + bodyH + cabH * 0.46, cabZ);
      addBox(group, w * 0.86, cabH * 0.74, cabLen * 0.86, glassMat, 0, 0.34 + bodyH + cabH * 0.46, cabZ);
      // Side mirrors
      addBox(group, 0.16, 0.10, 0.12, paintMat, -w * 0.52, 0.34 + bodyH + 0.06, cabZ + cabLen * 0.32);
      addBox(group, 0.16, 0.10, 0.12, paintMat, w * 0.52, 0.34 + bodyH + 0.06, cabZ + cabLen * 0.32);
      // Front grille & Headlights (+Z is front)
      addBox(group, w * 0.46, 0.20, 0.05, trimMat, 0, 0.50, d * 0.48 + 0.01);
      addBox(group, 0.30, 0.13, 0.06, headMat, -w * 0.32, 0.56, d * 0.48 + 0.01, false);
      addBox(group, 0.30, 0.13, 0.06, headMat, w * 0.32, 0.56, d * 0.48 + 0.01, false);
      // Taillights (-Z is rear)
      addBox(group, 0.34, 0.13, 0.06, tailMat, -w * 0.31, 0.62, -d * 0.48 - 0.01, false);
      addBox(group, 0.34, 0.13, 0.06, tailMat, w * 0.31, 0.62, -d * 0.48 - 0.01, false);
      // 4 Wheels with alloy rims
      const wheelR = isSUV ? 0.38 : 0.34;
      for (const wx of [-w * 0.46, w * 0.46]) {
        for (const wz of [-d * 0.30, d * 0.31]) {
          const tire = addCyl(group, wheelR, wheelR, 0.24, tireMat, wx, wheelR, wz, 20);
          tire.rotation.z = Math.PI / 2;
          const rim = addCyl(group, wheelR * 0.58, wheelR * 0.58, 0.26, rimMat, wx, wheelR, wz, 14, false);
          rim.rotation.z = Math.PI / 2;
        }
      }
      break;
    }

    case 'bicycle': {
      const frameMat = mat(baseColor, 0.25, 0.72);
      const tireMat = mat('#111827', 0.85, 0.05);
      const metalMat = mat('#cbd5e1', 0.2, 0.88);
      const seatMat = mat(accent, 0.75, 0.05);
      const wr = 0.34;

      // Front & rear tires + hub + spokes
      for (const wz of [-0.52, 0.52]) {
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(wr, 0.032, 10, 24), tireMat);
        wheel.rotation.y = Math.PI / 2;
        wheel.position.set(0, wr, wz);
        wheel.castShadow = true;
        group.add(wheel);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(wr - 0.03, 0.012, 8, 22), metalMat);
        rim.rotation.y = Math.PI / 2;
        rim.position.set(0, wr, wz);
        group.add(rim);
        addCyl(group, 0.025, 0.025, 0.08, metalMat, 0, wr, wz, 8, false).rotation.z = Math.PI / 2;
        // 4 Spokes
        for (let s = 0; s < 4; s++) {
          const sp = addBox(group, 0.006, wr * 1.85, 0.006, metalMat, 0, wr, wz, false);
          sp.rotation.x = (s / 4) * Math.PI;
        }
      }
      // Diamond tubular frame
      const topTube = addCyl(group, 0.018, 0.018, 0.62, frameMat, 0, 0.76, 0.03, 8);
      topTube.rotation.x = Math.PI / 2;
      const downTube = addCyl(group, 0.02, 0.02, 0.68, frameMat, 0, 0.56, 0.14, 8);
      downTube.rotation.x = -0.82;
      const seatTube = addCyl(group, 0.018, 0.018, 0.54, frameMat, 0, 0.60, -0.18, 8);
      seatTube.rotation.x = -0.22;
      const chainStay = addCyl(group, 0.014, 0.014, 0.46, frameMat, 0, 0.36, -0.32, 8);
      chainStay.rotation.x = Math.PI / 2;
      const seatStay = addCyl(group, 0.013, 0.013, 0.52, frameMat, 0, 0.55, -0.36, 8);
      seatStay.rotation.x = 0.68;
      // Front fork + stem + handlebars
      const fork = addCyl(group, 0.018, 0.016, 0.62, frameMat, 0, 0.60, 0.42, 8);
      fork.rotation.x = -0.28;
      addCyl(group, 0.016, 0.016, 0.54, metalMat, 0, 0.92, 0.34, 8).rotation.z = Math.PI / 2;
      addCyl(group, 0.022, 0.022, 0.11, seatMat, -0.23, 0.92, 0.34, 8).rotation.z = Math.PI / 2;
      addCyl(group, 0.022, 0.022, 0.11, seatMat, 0.23, 0.92, 0.34, 8).rotation.z = Math.PI / 2;
      // Seat & crankset
      addBox(group, 0.13, 0.055, 0.24, seatMat, 0, 0.89, -0.24);
      const crank = addCyl(group, 0.09, 0.09, 0.02, metalMat, 0.03, 0.35, -0.10, 12, false);
      crank.rotation.z = Math.PI / 2;
      break;
    }

    case 'garage_workbench': {
      const chestMat = mat(baseColor, 0.35, 0.65);
      const woodTop = mat(accent, 0.55, 0.05);
      const pegMat = mat('#334155', 0.65, 0.35);
      // Lower tool cabinet + drawers
      addBox(group, w, 0.86, d, chestMat, 0, 0.43, 0);
      for (let i = 0; i < 3; i++) {
        addBox(group, w * 0.42, 0.18, 0.02, mat('#0f172a', 0.3, 0.5), -w * 0.24, 0.20 + i * 0.24, d / 2 + 0.008);
        addBox(group, w * 0.28, 0.02, 0.03, mat('#e2e8f0', 0.2, 0.9), -w * 0.24, 0.24 + i * 0.24, d / 2 + 0.02);
      }
      // Butcher block top
      addBox(group, w + 0.06, 0.06, d + 0.04, woodTop, 0, 0.89, 0);
      // Pegboard backing + hanging tools
      addBox(group, w, 0.72, 0.04, pegMat, 0, 1.28, -d / 2 + 0.02);
      const toolColors = ['#facc15', '#38bdf8', '#f97316', '#cbd5e1', '#ef4444'];
      for (let t = 0; t < 5; t++) {
        addBox(group, 0.06, 0.28, 0.03, mat(toolColors[t], 0.35, 0.6), -w * 0.36 + t * (w * 0.18), 1.30, -d / 2 + 0.05);
      }
      break;
    }

    case 'garage_shelf': {
      const frame = mat(baseColor, 0.45, 0.75);
      const binColors = [accent, '#3b82f6', '#10b981', '#eab308'];
      for (const lx of [-w / 2 + 0.03, w / 2 - 0.03]) {
        for (const lz of [-d / 2 + 0.03, d / 2 - 0.03]) {
          addBox(group, 0.04, h, 0.04, frame, lx, h / 2, lz);
        }
      }
      for (let s = 0; s < 4; s++) {
        const sy = 0.20 + s * 0.52;
        addBox(group, w, 0.035, d, frame, 0, sy, 0);
        if (s < 3) {
          addBox(group, w * 0.38, 0.32, d * 0.82, mat(binColors[s % binColors.length], 0.6, 0.05), -w * 0.24, sy + 0.18, 0);
          addBox(group, w * 0.38, 0.28, d * 0.78, mat('#c69c6d', 0.85, 0), w * 0.24, sy + 0.16, 0);
        }
      }
      break;
    }

    // ==================== KIDS PLACE ====================
    case 'kids_playground': {
      const wood = mat('#a37147', 0.75, 0.05);
      const slideMat = mat(baseColor, 0.3, 0.1);
      const roofMat = mat(accent, 0.65, 0.05);
      const ropeMat = mat('#cbd5e1', 0.7, 0.2);

      // Fort tower on left (-X)
      const fx = -w * 0.28;
      for (const px of [-0.55, 0.55]) {
        for (const pz of [-0.55, 0.55]) {
          addBox(group, 0.10, 2.15, 0.10, wood, fx + px, 1.075, pz);
        }
      }
      // Elevated platform
      addBox(group, 1.24, 0.08, 1.24, wood, fx, 1.15, 0);
      // Colorful pitched canopy roof
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.65, 4), roofMat);
      canopy.position.set(fx, 2.38, 0);
      canopy.rotation.y = Math.PI / 4;
      canopy.castShadow = true;
      group.add(canopy);
      // Bright curved-angle Slide going forward (+Z)
      const slide = addBox(group, 0.52, 0.08, 1.75, slideMat, fx, 0.60, 1.10);
      slide.rotation.x = 0.64;
      // Swing beam extending right (+X)
      addBox(group, 2.35, 0.12, 0.12, wood, 0.45, 2.12, 0);
      // A-frame right support legs
      const leg1 = addBox(group, 0.10, 2.25, 0.10, wood, 1.55, 1.06, -0.52);
      leg1.rotation.x = 0.24;
      const leg2 = addBox(group, 0.10, 2.25, 0.10, wood, 1.55, 1.06, 0.52);
      leg2.rotation.x = -0.24;

      // 2 Swings with gentle animated sway!
      const swings = [];
      for (const [idx, sx] of [0.32, 1.02].entries()) {
        const pivot = new THREE.Group();
        pivot.position.set(sx, 2.08, 0);
        addCyl(pivot, 0.012, 0.012, 1.48, ropeMat, -0.20, -0.74, 0, 6, false);
        addCyl(pivot, 0.012, 0.012, 1.48, ropeMat, 0.20, -0.74, 0, 6, false);
        addBox(pivot, 0.46, 0.05, 0.22, mat(idx === 0 ? '#3b82f6' : '#10b981', 0.4, 0.05), 0, -1.48, 0);
        group.add(pivot);
        swings.push(pivot);
      }
      if (animRegistry) {
        animRegistry.push((t) => {
          swings[0].rotation.x = Math.sin(t * 1.8) * 0.22;
          swings[1].rotation.x = Math.sin(t * 1.8 + 1.5) * 0.18;
        });
      }
      break;
    }

    case 'kids_bunk_bed': {
      const frame = mat(baseColor, 0.45, 0.05);
      const sheet = mat(accent, 0.85, 0);
      const quilt1 = mat('#f43f5e', 0.85, 0);
      const quilt2 = mat('#10b981', 0.85, 0);
      // 4 Corner posts
      for (const lx of [-w / 2 + 0.04, w / 2 - 0.04]) {
        for (const lz of [-d / 2 + 0.04, d / 2 - 0.04]) {
          addBox(group, 0.08, h, 0.08, frame, lx, h / 2, lz);
        }
      }
      // Bottom & Top beds
      for (const [by, quilt] of [[0.32, quilt1], [1.22, quilt2]]) {
        addBox(group, w - 0.04, 0.12, d - 0.04, frame, 0, by, 0);
        addBox(group, w - 0.12, 0.16, d - 0.14, sheet, 0, by + 0.14, 0);
        addBox(group, w - 0.10, 0.17, d * 0.62, quilt, 0, by + 0.15, d * 0.15);
        addBox(group, w * 0.62, 0.10, 0.34, mat('#ffffff', 0.9, 0), 0, by + 0.26, -d * 0.32);
      }
      // Top safety rail + ladder
      addBox(group, 0.05, 0.26, d - 0.5, frame, w / 2 - 0.04, 1.54, -0.15);
      addBox(group, 0.05, 0.26, d - 0.1, frame, -w / 2 + 0.04, 1.54, 0);
      for (let r = 0; r < 5; r++) {
        addBox(group, 0.04, 0.04, 0.38, frame, w / 2 + 0.02, 0.26 + r * 0.30, d * 0.32);
      }
      break;
    }

    case 'kids_teepee': {
      const cloth = mat(baseColor, 0.85, 0, { side: THREE.DoubleSide });
      const trim = mat(accent, 0.75, 0);
      const pole = mat('#a37147', 0.7, 0);
      // 5 Wooden teepee poles crossing at top
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const p = addCyl(group, 0.022, 0.026, 1.82, pole, Math.cos(a) * 0.28, 0.84, Math.sin(a) * 0.28, 8);
        p.rotation.z = Math.cos(a) * 0.34;
        p.rotation.x = -Math.sin(a) * 0.34;
      }
      // Fabric cone canopy
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.48, 5, 1, true), cloth);
      cone.position.y = 0.74;
      cone.castShadow = true;
      group.add(cone);
      // Colorful bunting band & floor cushion
      addCyl(group, 0.56, 0.60, 0.12, trim, 0, 0.28, 0, 5);
      addCyl(group, 0.54, 0.56, 0.08, mat(accent, 0.9, 0), 0, 0.04, 0, 16);
      // Soft pillow inside
      addSphere(group, 0.18, mat('#38bdf8', 0.9, 0), 0, 0.16, 0.10, 1.2, 0.65, 1.1);
      break;
    }

    case 'kids_playmat': {
      // 4-quadrant colorful foam play mat
      const qColors = [baseColor, accent, '#f472b6', '#4ade80'];
      const qw = w / 2;
      const qd = d / 2;
      qColors.forEach((c, idx) => {
        const qx = idx % 2 === 0 ? -qw / 2 : qw / 2;
        const qz = idx < 2 ? -qd / 2 : qd / 2;
        addBox(group, qw - 0.02, 0.03, qd - 0.02, mat(c, 0.82, 0), qx, 0.015, qz, false);
      });
      // Toy box on corner
      addBox(group, 0.62, 0.38, 0.40, mat('#f97316', 0.5, 0.05), -w * 0.28, 0.22, -d * 0.28);
      // Stacked colorful building blocks
      const bCols = ['#ef4444', '#facc15', '#3b82f6', '#22c55e'];
      for (let i = 0; i < 4; i++) {
        addBox(group, 0.14, 0.14, 0.14, mat(bCols[i], 0.45, 0.05), 0.35 + (i % 2) * 0.16, 0.10 + Math.floor(i / 2) * 0.14, 0.20);
      }
      // Cute Teddy Bear sitting on mat
      const bearMat = mat('#b47b4e', 0.92, 0);
      addSphere(group, 0.14, bearMat, -0.20, 0.18, 0.25, 1, 1.15, 0.9);
      addSphere(group, 0.10, bearMat, -0.20, 0.36, 0.25);
      addSphere(group, 0.04, bearMat, -0.28, 0.44, 0.25);
      addSphere(group, 0.04, bearMat, -0.12, 0.44, 0.25);
      break;
    }

    case 'kids_table': {
      const top = mat(baseColor, 0.45, 0.05);
      const chair = mat(accent, 0.5, 0.05);
      const leg = mat('#e2e8f0', 0.4, 0.1);
      addBox(group, w * 0.82, 0.04, d * 0.72, top, 0, h, 0);
      for (const lx of [-w * 0.34, w * 0.34]) {
        for (const lz of [-d * 0.28, d * 0.28]) {
          addCyl(group, 0.022, 0.022, h, leg, lx, h / 2, lz, 8);
        }
      }
      // Drawing paper & crayon cup
      addBox(group, 0.36, 0.008, 0.26, mat('#ffffff', 0.9, 0), -0.10, h + 0.025, 0, false);
      addCyl(group, 0.045, 0.04, 0.10, mat('#facc15', 0.4, 0.05), 0.26, h + 0.07, -0.10, 10);
      // 2 Mini kids chairs
      for (const side of [-1, 1]) {
        const cz = side * (d * 0.42);
        addBox(group, 0.30, 0.04, 0.28, chair, 0, 0.30, cz);
        addBox(group, 0.30, 0.26, 0.04, chair, 0, 0.44, cz + side * 0.12);
        for (const clx of [-0.11, 0.11]) {
          for (const clz of [-0.10, 0.10]) {
            addCyl(group, 0.015, 0.015, 0.30, leg, clx, 0.15, cz + clz, 6);
          }
        }
      }
      break;
    }

    // ==================== UPGRADED BOTANICAL INDOOR PLANTS ====================
    case 'monstera': {
      const soilY = addDesignerPot(group, 0.21, 0.16, 0.32, accent, true);
      const leafMain = mat(baseColor, 0.35, 0.06, { side: THREE.DoubleSide });
      const leafYoung = mat(shadeColor(baseColor, 0.03, 0.08, 0.09), 0.32, 0.06, { side: THREE.DoubleSide });
      const stemMat = mat('#225c33', 0.55, 0.02);

      const foliage = new THREE.Group();
      foliage.position.y = soilY;
      // 12 sculpted heart-shaped split Monstera leaves in inner & outer tiers
      for (let i = 0; i < 12; i++) {
        const inner = i >= 7;
        const a = (i / (inner ? 5 : 7)) * Math.PI * 2 + (inner ? 0.5 : 0);
        const stalkH = inner ? 0.42 + (i % 3) * 0.08 : 0.28 + (i % 3) * 0.07;
        const tilt = inner ? 0.28 : 0.62;
        const pivot = new THREE.Group();
        pivot.rotation.y = a;

        const stalk = addCyl(pivot, 0.008, 0.013, stalkH, stemMat, 0, stalkH * 0.48, Math.sin(tilt) * stalkH * 0.36, 6, false);
        stalk.rotation.x = tilt;

        const leaf = new THREE.Mesh(LEAF_GEO_MONSTERA, i % 3 === 0 ? leafYoung : leafMain);
        leaf.position.set(0, Math.cos(tilt) * stalkH * 0.92, Math.sin(tilt) * stalkH * 0.85);
        leaf.rotation.x = tilt + 0.55;
        const s = inner ? 0.72 : 0.92;
        leaf.scale.set(s, s, s);
        leaf.castShadow = true;
        pivot.add(leaf);
        foliage.add(pivot);
      }
      group.add(foliage);
      break;
    }

    case 'fiddle_fig': {
      const soilY = addDesignerPot(group, 0.22, 0.17, 0.36, accent, true);
      const trunkMat = mat('#6e4e34', 0.85, 0);
      const leafDark = mat(baseColor, 0.32, 0.08, { side: THREE.DoubleSide });
      const leafBright = mat(shadeColor(baseColor, 0.02, 0.06, 0.08), 0.3, 0.08, { side: THREE.DoubleSide });

      // Main woody trunk + 3 natural forked upper branches
      addCyl(group, 0.024, 0.044, 1.02, trunkMat, 0, soilY + 0.50, 0, 10);
      const branches = [
        { x: 0, y: soilY + 0.96, z: 0, rx: 0.08, rz: 0.04, len: 0.42 },
        { x: 0.08, y: soilY + 0.78, z: 0.06, rx: 0.42, rz: -0.38, len: 0.36 },
        { x: -0.09, y: soilY + 0.84, z: -0.05, rx: -0.38, rz: 0.42, len: 0.34 },
      ];
      for (const b of branches) {
        const br = addCyl(group, 0.012, 0.020, b.len, trunkMat, b.x, b.y, b.z, 8);
        br.rotation.set(b.rx, 0, b.rz);
      }
      // 26 sculpted violin-shaped glossy Fiddle Leaf blades spiraling up the branches!
      for (let i = 0; i < 26; i++) {
        const t = i / 25;
        const a = i * 2.39996; // Golden angle phyllotaxis!
        const ly = soilY + 0.56 + t * 0.82;
        const rad = 0.05 + (1 - t * 0.55) * 0.14;
        const leaf = new THREE.Mesh(LEAF_GEO_FIDDLE, i % 3 === 0 ? leafBright : leafDark);
        leaf.position.set(Math.cos(a) * rad, ly, Math.sin(a) * rad);
        leaf.rotation.order = 'YXZ';
        leaf.rotation.y = -a + Math.PI / 2;
        leaf.rotation.x = 0.65 + (1 - t) * 0.45;
        const ls = 0.58 + (1 - t * 0.35) * 0.32;
        leaf.scale.set(ls, ls, ls);
        leaf.castShadow = true;
        group.add(leaf);
      }
      break;
    }

    case 'snake_plant': {
      const soilY = addDesignerPot(group, 0.17, 0.13, 0.30, accent, false);
      const bladeDark = mat(baseColor, 0.35, 0.08, { side: THREE.DoubleSide });
      const bladeVariegated = mat(shadeColor(baseColor, 0.06, 0.12, 0.15), 0.32, 0.08, { side: THREE.DoubleSide });
      for (let i = 0; i < 15; i++) {
        const a = i * 2.39996;
        const r = 0.025 + (i / 15) * 0.105;
        const bh = 0.72 + ((i * 7) % 5) * 0.14;
        const blade = new THREE.Mesh(LEAF_GEO_SWORD, i % 3 === 0 ? bladeVariegated : bladeDark);
        blade.position.set(Math.cos(a) * r, soilY - 0.02, Math.sin(a) * r);
        blade.rotation.y = a + 0.5;
        blade.rotation.x = (0.04 + r * 0.8) * (i % 2 === 0 ? 1 : -1);
        blade.scale.set(1.1, bh, 1.0);
        blade.castShadow = true;
        group.add(blade);
      }
      break;
    }

    case 'indoor_palm': {
      const soilY = addDesignerPot(group, 0.22, 0.16, 0.34, accent, true);
      const frondDark = mat(baseColor, 0.42, 0.05, { side: THREE.DoubleSide });
      const frondLight = mat(shadeColor(baseColor, 0.03, 0.06, 0.08), 0.4, 0.05, { side: THREE.DoubleSide });
      const crown = new THREE.Group();
      crown.position.y = soilY;
      for (let i = 0; i < 10; i++) {
        const inner = i >= 6;
        const a = (i / (inner ? 4 : 6)) * Math.PI * 2 + (inner ? 0.6 : 0);
        const pivot = new THREE.Group();
        pivot.rotation.y = a;
        addPalmFrond(pivot, inner ? 0.88 : 0.78, i % 2 === 0 ? frondDark : frondLight, inner ? 0.28 : 0.56, 0.78, 6);
        crown.add(pivot);
      }
      group.add(crown);
      if (animRegistry) {
        animRegistry.push((t) => {
          crown.rotation.z = Math.sin(t * 1.1) * 0.02;
        });
      }
      break;
    }

    case 'planter_bench': {
      const woodMat = mat(accent, 0.6, 0.05);
      const legMat = mat('#1e293b', 0.35, 0.72);
      const leaf1 = mat(baseColor, 0.45, 0.04, { side: THREE.DoubleSide });
      const leaf2 = mat(shadeColor(baseColor, 0.04, 0.1, 0.1), 0.42, 0.04, { side: THREE.DoubleSide });
      // Slatted oak planter trough on sleek black legs
      addBox(group, w, 0.38, d, woodMat, 0, 0.36, 0);
      addBox(group, w - 0.08, 0.04, d - 0.08, mat('#3b2718', 0.95, 0), 0, 0.54, 0, false);
      for (const lx of [-w * 0.42, w * 0.42]) {
        for (const lz of [-d * 0.38, d * 0.38]) {
          addBox(group, 0.04, 0.18, 0.04, legMat, lx, 0.09, lz);
        }
      }
      // Lush mixed herbs & cascading trailing leaves
      for (let i = 0; i < 24; i++) {
        const px = -w * 0.40 + (i / 23) * (w * 0.80);
        const pz = Math.sin(i * 1.9) * (d * 0.28);
        const leaf = new THREE.Mesh(i % 2 === 0 ? LEAF_GEO_BROAD : LEAF_GEO_FIDDLE, i % 3 === 0 ? leaf2 : leaf1);
        leaf.position.set(px, 0.54, pz);
        leaf.rotation.set(0.35 + (i % 3) * 0.25, i * 1.7, 0);
        const ls = 0.55 + (i % 3) * 0.16;
        leaf.scale.set(ls, ls, ls);
        leaf.castShadow = true;
        group.add(leaf);
      }
      break;
    }

    // ==================== UPGRADED BOTANICAL TREES & OUTDOOR PLANTS ====================
    case 'oak_tree':
    case 'cherry_tree': {
      const isCherry = item.type === 'cherry_tree';
      const trunkMat = mat(accent, 0.88, 0);
      const leafMid = mat(baseColor, 0.68, 0.02);
      const leafLight = mat(shadeColor(baseColor, 0.02, 0.06, 0.10), 0.65, 0.02);
      const leafDeep = mat(shadeColor(baseColor, -0.02, 0.04, -0.08), 0.72, 0.02);

      // Sculpted tapering bark trunk + flared base roots
      addCyl(group, 0.20, 0.38, 2.35, trunkMat, 0, 1.18, 0, 12);
      for (let r = 0; r < 5; r++) {
        const a = (r / 5) * Math.PI * 2;
        const root = addCyl(group, 0.06, 0.14, 0.55, trunkMat, Math.cos(a) * 0.30, 0.18, Math.sin(a) * 0.30, 7);
        root.rotation.z = -Math.cos(a) * 0.75;
        root.rotation.x = Math.sin(a) * 0.75;
      }
      // 5 Major gnarled limbs + secondary twigs
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const br = addCyl(group, 0.07, 0.14, 1.45, trunkMat, Math.cos(a) * 0.44, 2.35, Math.sin(a) * 0.44, 8);
        br.rotation.z = -Math.cos(a) * 0.62;
        br.rotation.x = Math.sin(a) * 0.62;
      }
      // Rich 16-cluster layered multi-tone organic foliage canopy!
      const canopyGroup = new THREE.Group();
      const clusters = [
        [0, 3.85, 0, 1.05, leafLight],
        [0.45, 4.30, -0.25, 0.82, leafLight],
        [-0.45, 4.18, 0.30, 0.78, leafMid],
        [-1.05, 3.30, 0.55, 0.86, leafDeep],
        [1.08, 3.40, -0.45, 0.88, leafMid],
        [0.20, 3.35, 1.05, 0.84, leafLight],
        [-0.55, 3.45, -1.02, 0.84, leafDeep],
        [0.92, 3.15, 0.78, 0.76, leafMid],
        [-0.98, 3.15, -0.62, 0.74, leafDeep],
        [0.05, 3.00, -0.95, 0.72, leafDeep],
        [-0.75, 3.78, 0.72, 0.72, leafLight],
        [0.78, 3.85, 0.42, 0.74, leafLight],
        [0.65, 3.72, -0.82, 0.70, leafMid],
        [-0.82, 3.72, -0.20, 0.72, leafMid],
      ];
      for (const [cx, cy, cz, r, m] of clusters) {
        addOrganicFoliageCluster(canopyGroup, cx, cy, cz, r, m, 1);
      }
      if (isCherry) {
        // Scattered fallen pink blossom petals on grass around tree base!
        for (let p = 0; p < 12; p++) {
          const a = (p / 12) * Math.PI * 2 + 0.2;
          const dist = 0.65 + (p % 3) * 0.42;
          addSphere(group, 0.06, leafLight, Math.cos(a) * dist, 0.02, Math.sin(a) * dist, 1.3, 0.25, 1.3);
        }
      }
      group.add(canopyGroup);
      if (animRegistry) {
        const phase = (item.x || 0) * 0.5 + (item.z || 0) * 0.3;
        animRegistry.push((t) => {
          canopyGroup.rotation.z = Math.sin(t * 0.85 + phase) * 0.02;
        });
      }
      break;
    }

    case 'pine_tree': {
      const trunkMat = mat(accent, 0.88, 0);
      const pineMid = mat(baseColor, 0.72, 0.02);
      const pineDark = mat(shadeColor(baseColor, 0, 0.05, -0.07), 0.76, 0.02);
      const pineTip = mat(shadeColor(baseColor, 0.02, 0.05, 0.07), 0.68, 0.02);
      addCyl(group, 0.10, 0.26, 2.2, trunkMat, 0, 1.1, 0, 10);

      // 6 lush overlapping scalloped evergreen bough tiers!
      const tiers = [
        [1.25, 1.35, 1.55, pineDark, 9],
        [1.08, 1.30, 2.25, pineMid, 9],
        [0.90, 1.25, 2.95, pineDark, 8],
        [0.72, 1.18, 3.60, pineMid, 8],
        [0.52, 1.12, 4.22, pineTip, 7],
        [0.32, 0.95, 4.82, pineTip, 7],
      ];
      for (const [r, th, ty, m, seg] of tiers) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, th, seg), m);
        cone.position.y = ty;
        cone.rotation.y = ty * 0.8;
        cone.castShadow = true;
        cone.receiveShadow = true;
        group.add(cone);
        // Add fluffy pine bough tips around the rim of each tier
        for (let b = 0; b < 5; b++) {
          const a = (b / 5) * Math.PI * 2 + ty;
          addOrganicFoliageCluster(group, Math.cos(a) * r * 0.62, ty - th * 0.34, Math.sin(a) * r * 0.62, r * 0.28, m, 0);
        }
      }
      break;
    }

    case 'palm_tree': {
      const trunkMat = mat(accent, 0.85, 0);
      const ringMat = mat(shadeColor(accent, 0, 0, -0.08), 0.88, 0);
      const frondDark = mat(baseColor, 0.52, 0.04, { side: THREE.DoubleSide });
      const frondLight = mat(shadeColor(baseColor, 0.03, 0.08, 0.09), 0.48, 0.04, { side: THREE.DoubleSide });

      // Gracefully curved ringed palm trunk
      let tx = 0;
      for (let i = 0; i < 9; i++) {
        tx = Math.sin(i * 0.18) * 0.32;
        const r = 0.21 - i * 0.011;
        const seg = addCyl(group, r * 0.92, r, 0.52, i % 2 === 0 ? trunkMat : ringMat, tx, 0.26 + i * 0.46, 0, 10);
        seg.rotation.z = -0.05;
      }
      const topY = 4.25;
      // Coconuts tucked under the crown
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        addSphere(group, 0.11, mat('#5c3d24', 0.78, 0), tx + Math.cos(a) * 0.18, topY - 0.12, Math.sin(a) * 0.18);
      }
      // 11 Arching multi-leaflet tropical palm fronds!
      const crown = new THREE.Group();
      crown.position.set(tx, topY, 0);
      for (let i = 0; i < 11; i++) {
        const upper = i >= 7;
        const a = (i / (upper ? 4 : 7)) * Math.PI * 2 + (upper ? 0.5 : 0);
        const pivot = new THREE.Group();
        pivot.rotation.y = a;
        addPalmFrond(pivot, upper ? 1.75 : 2.15, i % 2 === 0 ? frondDark : frondLight, upper ? 0.42 : 0.78, 1.15, 7);
        crown.add(pivot);
      }
      group.add(crown);
      if (animRegistry) {
        animRegistry.push((t) => {
          crown.rotation.z = Math.sin(t * 1.05) * 0.035;
        });
      }
      break;
    }

    case 'outdoor_bush': {
      const bushMid = mat(baseColor, 0.72, 0.02);
      const bushLight = mat(shadeColor(baseColor, 0.03, 0.06, 0.09), 0.7, 0.02);
      const bushDark = mat(shadeColor(baseColor, -0.02, 0.04, -0.08), 0.76, 0.02);
      addOrganicFoliageCluster(group, 0, 0.40, 0, 0.44, bushMid, 1);
      addOrganicFoliageCluster(group, -0.30, 0.32, 0.24, 0.34, bushDark, 1);
      addOrganicFoliageCluster(group, 0.32, 0.34, -0.20, 0.34, bushLight, 1);
      addOrganicFoliageCluster(group, 0.14, 0.52, 0.22, 0.28, bushLight, 1);
      addOrganicFoliageCluster(group, -0.18, 0.48, -0.24, 0.26, bushMid, 1);
      // 9 Multi-petal 3D blossoms across the shrub!
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const r = 0.28 + (i % 2) * 0.18;
        const fy = 0.48 + (i % 3) * 0.12;
        add3DFlower(group, Math.cos(a) * r, fy, Math.sin(a) * r, i % 3 === 0 ? '#fef08a' : accent, 1.15);
      }
      break;
    }

    case 'hedge_row': {
      const hedgeDark = mat(baseColor, 0.78, 0);
      const hedgeLight = mat(shadeColor(baseColor, 0.02, 0.06, 0.09), 0.75, 0);
      const hedgeDeep = mat(accent, 0.82, 0);
      addBox(group, w * 0.94, h * 0.88, d * 0.84, hedgeDeep, 0, h * 0.44, 0);
      // Sculpted organic hedge tufts along the whole length & top
      for (let i = -3; i <= 3; i++) {
        const hx = i * (w * 0.135);
        addOrganicFoliageCluster(group, hx, h * 0.72, 0.05, 0.34, i % 2 === 0 ? hedgeDark : hedgeLight, 1);
        addOrganicFoliageCluster(group, hx, h * 0.38, (i % 2 === 0 ? 1 : -1) * 0.12, 0.30, hedgeDark, 1);
      }
      break;
    }

    case 'flower_bed': {
      const timberMat = mat('#8c5e3c', 0.72, 0.04);
      const trimTimber = mat('#6e472b', 0.75, 0.04);
      const soilMat = mat('#3b2618', 0.95, 0);
      const leafMat = mat(baseColor, 0.62, 0.02);
      const leafBright = mat(shadeColor(baseColor, 0.03, 0.08, 0.10), 0.6, 0.02);
      const flowerColors = [accent, '#ec4899', '#a855f7', '#fbbf24', '#f43f5e'];
      // Raised cedar timber planter with corner trim
      addBox(group, w, 0.32, d, timberMat, 0, 0.16, 0);
      addBox(group, w + 0.05, 0.045, d + 0.05, trimTimber, 0, 0.33, 0);
      addBox(group, w - 0.10, 0.06, d - 0.10, soilMat, 0, 0.32, 0, false);

      for (let ix = -2; ix <= 2; ix++) {
        for (let iz = -1; iz <= 1; iz += 2) {
          const fx = ix * (w * 0.17);
          const fz = iz * (d * 0.21);
          addOrganicFoliageCluster(group, fx, 0.44, fz, 0.18, (ix + iz) % 2 === 0 ? leafMat : leafBright, 0);
          addCyl(group, 0.008, 0.01, 0.18, leafMat, fx, 0.54, fz, 6, false);
          add3DFlower(group, fx, 0.64, fz, flowerColors[(ix + iz + 10) % flowerColors.length], 1.25);
        }
      }
      break;
    }

    case 'outdoor_agave': {
      const soilY = addDesignerPot(group, 0.27, 0.20, 0.32, accent, false);
      const leafOuter = mat(baseColor, 0.45, 0.08, { side: THREE.DoubleSide });
      const leafInner = mat(shadeColor(baseColor, 0.02, 0.08, 0.12), 0.42, 0.08, { side: THREE.DoubleSide });
      // 3-tier spiral rosette of sculpted succulent agave swords!
      for (let i = 0; i < 21; i++) {
        const tier = i < 7 ? 0 : i < 14 ? 1 : 2;
        const a = i * 2.39996;
        const blade = new THREE.Mesh(LEAF_GEO_SWORD, tier === 2 ? leafInner : leafOuter);
        blade.position.set(0, soilY - 0.02, 0);
        blade.rotation.order = 'YXZ';
        blade.rotation.y = a;
        blade.rotation.x = 0.28 + (2 - tier) * 0.36;
        const s = 0.68 + (2 - tier) * 0.18;
        blade.scale.set(1.5, s, 1.2);
        blade.castShadow = true;
        group.add(blade);
      }
      break;
    }

    // ==================== LIVING & DINING ====================
    case 'sofa':
    case 'armchair': {
      const fabric = mat(baseColor, 0.82, 0);
      const cushion = mat(accent, 0.88, 0);
      const legMat = mat('#4a3423', 0.55, 0);
      addBox(group, w - 0.12, 0.26, d - 0.06, fabric, 0, 0.24, 0.03);
      addBox(group, w, h * 0.72, 0.22, fabric, 0, h * 0.48, -d / 2 + 0.11);
      addBox(group, 0.18, 0.46, d, fabric, -w / 2 + 0.09, 0.35, 0);
      addBox(group, 0.18, 0.46, d, fabric, w / 2 - 0.09, 0.35, 0);
      addBox(group, 0.34, 0.30, 0.14, cushion, -w / 2 + 0.34, 0.54, -d / 2 + 0.30);
      if (item.type === 'sofa') {
        addBox(group, 0.34, 0.30, 0.14, cushion, w / 2 - 0.34, 0.54, -d / 2 + 0.30);
      }
      for (const lx of [-w / 2 + 0.12, w / 2 - 0.12]) {
        for (const lz of [-d / 2 + 0.12, d / 2 - 0.12]) {
          addCyl(group, 0.025, 0.02, 0.12, legMat, lx, 0.06, lz, 8);
        }
      }
      break;
    }

    case 'sectional': {
      const fabric = mat(baseColor, 0.82, 0);
      const pillow = mat(accent, 0.88, 0);
      addBox(group, w, 0.34, 0.90, fabric, 0, 0.24, -d / 2 + 0.45);
      addBox(group, w, 0.65, 0.22, fabric, 0, 0.48, -d / 2 + 0.11);
      addBox(group, 0.98, 0.34, d - 0.85, fabric, w / 2 - 0.49, 0.24, 0.42);
      addBox(group, 0.20, 0.56, d, fabric, w / 2 - 0.10, 0.42, 0);
      addBox(group, 0.20, 0.48, 0.90, fabric, -w / 2 + 0.10, 0.36, -d / 2 + 0.45);
      addBox(group, 0.38, 0.32, 0.14, pillow, -w * 0.28, 0.55, -d / 2 + 0.32);
      addBox(group, 0.38, 0.32, 0.14, pillow, w * 0.25, 0.55, -d / 2 + 0.32);
      break;
    }

    case 'coffee_table': {
      const topMat = mat(baseColor, 0.42, 0.05);
      const legMat = mat(accent, 0.35, 0.72);
      addBox(group, w, 0.055, d, topMat, 0, h - 0.03, 0);
      addBox(group, w * 0.85, 0.03, d * 0.75, topMat, 0, 0.15, 0);
      for (const lx of [-w * 0.42, w * 0.42]) {
        for (const lz of [-d * 0.4, d * 0.4]) {
          addBox(group, 0.04, h - 0.05, 0.04, legMat, lx, (h - 0.05) / 2, lz);
        }
      }
      break;
    }

    case 'tv_console': {
      const woodMat = mat(baseColor, 0.45, 0.08);
      const bezelMat = mat(accent, 0.2, 0.55);
      const channel = item.tvChannel || 'ocean';
      const { texture, drawFrame } = createLiveTVScreen(channel);

      // Media console cabinet
      addBox(group, w, 0.48, d, woodMat, 0, 0.28, 0);
      addBox(group, w * 0.44, 0.34, 0.02, mat('#0f172a', 0.35, 0.2), -w * 0.24, 0.28, d / 2 + 0.005);
      addBox(group, w * 0.44, 0.34, 0.02, mat('#0f172a', 0.35, 0.2), w * 0.24, 0.28, d / 2 + 0.005);
      // Soundbar on console
      addBox(group, w * 0.52, 0.06, 0.09, mat('#111827', 0.4, 0.4), 0, 0.55, 0.12);
      // Sleek 4K TV Bezel + Stand
      addBox(group, 0.32, 0.08, 0.18, mat('#334155', 0.25, 0.75), 0, 0.55, -0.04);
      addBox(group, w * 0.84, 0.80, 0.045, bezelMat, 0, 0.99, -0.04);
      // Running Live Animated Screen!
      const screenMat = new THREE.MeshStandardMaterial({
        map: texture,
        emissiveMap: texture,
        emissive: new THREE.Color(channel === 'off' ? 0x000000 : 0xffffff),
        emissiveIntensity: channel === 'off' ? 0 : 0.95,
        roughness: 0.12,
        metalness: 0.1,
      });
      const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.80, 0.74), screenMat);
      screenMesh.position.set(0, 0.99, -0.015);
      group.add(screenMesh);

      // Power status LED + subtle ambient TV screen light glow
      const isOn = channel !== 'off';
      addSphere(group, 0.01, mat(isOn ? '#22c55e' : '#ef4444', 0.2, 0, { emissive: isOn ? '#22c55e' : '#ef4444', emissiveIntensity: 1 }), w * 0.36, 0.61, -0.01);
      if (isOn) {
        const tvGlow = new THREE.PointLight(0x93c5fd, 0.75, 4.2, 1.8);
        tvGlow.position.set(0, 1.0, 0.45);
        group.add(tvGlow);
      }

      if (animRegistry && isOn) {
        let accum = 0;
        animRegistry.push((t, dt) => {
          accum += dt;
          if (accum >= 0.05) { // smooth ~20 FPS animated video
            accum = 0;
            drawFrame(t);
          }
        });
      }
      break;
    }

    case 'dining_set': {
      const woodMat = mat(baseColor, 0.48, 0.05);
      const chairMat = mat(accent, 0.68, 0.05);
      const tw = w * 0.82;
      const td = d * 0.65;
      addBox(group, tw, 0.055, td, woodMat, 0, h - 0.03, 0);
      for (const lx of [-tw * 0.42, tw * 0.42]) {
        for (const lz of [-td * 0.4, td * 0.4]) {
          addBox(group, 0.06, h - 0.04, 0.06, woodMat, lx, (h - 0.04) / 2, lz);
        }
      }
      for (const cx of [-tw * 0.26, tw * 0.26]) {
        for (const side of [-1, 1]) {
          const cz = side * (td * 0.52);
          addBox(group, 0.44, 0.05, 0.42, chairMat, cx, 0.45, cz);
          addBox(group, 0.44, 0.42, 0.05, chairMat, cx, 0.68, cz + side * 0.19);
          addCyl(group, 0.02, 0.02, 0.44, woodMat, cx - 0.17, 0.22, cz - 0.16, 6);
          addCyl(group, 0.02, 0.02, 0.44, woodMat, cx + 0.17, 0.22, cz - 0.16, 6);
          addCyl(group, 0.02, 0.02, 0.44, woodMat, cx - 0.17, 0.22, cz + 0.16, 6);
          addCyl(group, 0.02, 0.02, 0.44, woodMat, cx + 0.17, 0.22, cz + 0.16, 6);
        }
      }
      break;
    }

    case 'rug': {
      addBox(group, w, 0.02, d, mat(baseColor, 0.96, 0), 0, 0.012, 0, false);
      addBox(group, w - 0.22, 0.022, d - 0.22, mat(accent, 0.96, 0), 0, 0.013, 0, false);
      addBox(group, w - 0.34, 0.024, d - 0.34, mat(baseColor, 0.96, 0), 0, 0.014, 0, false);
      break;
    }

    case 'bookshelf': {
      const woodMat = mat(baseColor, 0.55, 0.05);
      addBox(group, w, h, d, woodMat, 0, h / 2, 0);
      const bookColors = [accent, '#ef4444', '#10b981', '#f59e0b', '#6366f1', '#ec4899'];
      for (let s = 0; s < 4; s++) {
        const sy = 0.32 + s * 0.44;
        addBox(group, w - 0.08, 0.34, d - 0.06, mat('#292524', 0.8, 0), 0, sy, 0.03);
        for (let b = 0; b < 6; b++) {
          const bh = 0.20 + ((s + b) % 3) * 0.04;
          addBox(group, 0.08, bh, 0.22, mat(bookColors[(s * 3 + b) % bookColors.length], 0.7, 0), -w * 0.36 + b * 0.14, sy - 0.16 + bh / 2, 0.05);
        }
      }
      break;
    }

    case 'floor_lamp': {
      const metal = mat(accent, 0.25, 0.85);
      const shade = mat(baseColor, 0.65, 0, { emissive: '#fde68a', emissiveIntensity: 0.55 });
      addCyl(group, 0.18, 0.20, 0.04, metal, 0, 0.02, 0, 16);
      addCyl(group, 0.018, 0.022, 1.38, metal, 0, 0.71, 0, 10);
      addCyl(group, 0.16, 0.23, 0.32, shade, 0, 1.48, 0, 18);
      break;
    }

    // ==================== BEDROOM & WARDROBE WITH CLOTHES ====================
    case 'queen_bed': {
      const frame = mat('#7c5638', 0.55, 0.05);
      const sheet = mat(accent, 0.85, 0);
      const duvet = mat(baseColor, 0.88, 0);
      addBox(group, w, 0.28, d, frame, 0, 0.16, 0);
      addBox(group, w + 0.04, h, 0.10, frame, 0, h / 2, -d / 2 + 0.05);
      addBox(group, w - 0.08, 0.26, d - 0.14, sheet, 0, 0.41, 0.03);
      addBox(group, w - 0.04, 0.28, d * 0.62, duvet, 0, 0.43, d * 0.16);
      addBox(group, w * 0.38, 0.14, 0.40, mat('#ffffff', 0.9, 0), -w * 0.23, 0.59, -d * 0.30);
      addBox(group, w * 0.38, 0.14, 0.40, mat('#ffffff', 0.9, 0), w * 0.23, 0.59, -d * 0.30);
      break;
    }

    case 'nightstand': {
      const wood = mat(baseColor, 0.5, 0.05);
      addBox(group, w, 0.54, d, wood, 0, 0.27, 0);
      addBox(group, w - 0.06, 0.20, 0.02, mat('#a87950', 0.5, 0.05), 0, 0.38, d / 2 + 0.005);
      addCyl(group, 0.07, 0.09, 0.14, mat('#cbd5e1', 0.25, 0.45), 0, 0.61, 0, 12);
      addCyl(group, 0.10, 0.14, 0.18, mat(accent, 0.65, 0, { emissive: '#fde68a', emissiveIntensity: 0.45 }), 0, 0.76, 0, 14);
      break;
    }

    case 'wardrobe': {
      // Detailed Wardrobe Closet packed with Hanging Clothes, Folded Sweaters & Shoes!
      const cabinetMat = mat(baseColor, 0.48, 0.06);
      const interiorMat = mat('#ece6dc', 0.75, 0.02);
      const trimMat = mat(accent, 0.45, 0.15);
      const chromeMat = mat('#e2e8f0', 0.12, 0.92);
      const isOpen = item.wardrobeOpen !== false;

      // Outer carcass (back, top, bottom, left, right)
      addBox(group, w, h, 0.05, interiorMat, 0, h / 2, -d / 2 + 0.025);
      addBox(group, w, 0.06, d, cabinetMat, 0, h - 0.03, 0);
      addBox(group, w, 0.08, d, cabinetMat, 0, 0.04, 0);
      addBox(group, 0.05, h, d, cabinetMat, -w / 2 + 0.025, h / 2, 0);
      addBox(group, 0.05, h, d, cabinetMat, w / 2 - 0.025, h / 2, 0);
      // Center vertical divider separating hanging section (left) & folded shelf section (right)
      const divX = w * 0.16;
      addBox(group, 0.04, h - 0.14, d - 0.08, interiorMat, divX, h / 2, -0.02);
      // Top hat/luggage shelf
      addBox(group, w - 0.10, 0.035, d - 0.08, interiorMat, 0, h - 0.36, -0.02);

      // Left Section: Chrome Hanging Rail + Colorful Hanging Clothes!
      const railW = divX - (-w / 2 + 0.06);
      const railCenterX = (-w / 2 + 0.06 + divX) / 2;
      const rail = addCyl(group, 0.015, 0.015, railW, chromeMat, railCenterX, h - 0.46, 0, 10, false);
      rail.rotation.z = Math.PI / 2;
      addHangingClothes(group, -w / 2 + 0.10, divX - 0.05, h - 0.46, 0);

      // Shoes on bottom shelf (left)
      const shoeCols = ['#1e293b', '#dc2626', '#f8fafc', '#92400e'];
      for (let sh = 0; sh < 4; sh++) {
        const sx = -w / 2 + 0.18 + sh * 0.22;
        addBox(group, 0.08, 0.07, 0.22, mat(shoeCols[sh], 0.65, 0.05), sx, 0.12, 0.05);
        addBox(group, 0.08, 0.07, 0.22, mat(shoeCols[sh], 0.65, 0.05), sx + 0.09, 0.12, 0.05);
      }

      // Right Section: 4 Shelves with Neatly Folded Clothes Stacks!
      const rightStart = divX + 0.04;
      const rightEnd = w / 2 - 0.06;
      const rightW = rightEnd - rightStart;
      const rightCX = (rightStart + rightEnd) / 2;
      const foldedColors = [
        ['#3b82f6', '#93c5fd', '#1d4ed8'],
        ['#f59e0b', '#fef08a', '#ea580c'],
        ['#ec4899', '#f9a8d4', '#be185d'],
        ['#10b981', '#a7f3d0', '#047857'],
      ];
      for (let s = 0; s < 4; s++) {
        const sy = 0.44 + s * 0.36;
        addBox(group, rightW, 0.03, d - 0.10, interiorMat, rightCX, sy, -0.02);
        // 3 stacked folded sweaters/shirts on each shelf
        for (let f = 0; f < 3; f++) {
          addBox(group, rightW * 0.72, 0.075, d * 0.62, mat(foldedColors[s][f], 0.85, 0), rightCX, sy + 0.055 + f * 0.078, 0);
        }
      }
      // Storage box on top shelf
      addBox(group, 0.42, 0.22, 0.38, mat('#c69c6d', 0.8, 0), -0.35, h - 0.22, 0);
      addBox(group, 0.42, 0.22, 0.38, mat(accent, 0.7, 0.05), 0.32, h - 0.22, 0);

      // Hinged Doors (Swung open 110° when open so all clothes are visible!)
      const doorW = w / 2 - 0.02;
      const leftDoorPivot = new THREE.Group();
      leftDoorPivot.position.set(-w / 2 + 0.02, 0.04, d / 2);
      leftDoorPivot.rotation.y = isOpen ? -1.85 : 0;
      addBox(leftDoorPivot, doorW, h - 0.08, 0.035, cabinetMat, doorW / 2, (h - 0.08) / 2, 0);
      addBox(leftDoorPivot, 0.025, 0.36, 0.05, trimMat, doorW - 0.08, h * 0.5, 0.02);

      const rightDoorPivot = new THREE.Group();
      rightDoorPivot.position.set(w / 2 - 0.02, 0.04, d / 2);
      rightDoorPivot.rotation.y = isOpen ? 1.85 : 0;
      addBox(rightDoorPivot, doorW, h - 0.08, 0.035, cabinetMat, -doorW / 2, (h - 0.08) / 2, 0);
      addBox(rightDoorPivot, 0.025, 0.36, 0.05, trimMat, -doorW + 0.08, h * 0.5, 0.02);

      group.add(leftDoorPivot, rightDoorPivot);
      break;
    }

    case 'clothes_rack': {
      const frame = mat(baseColor, 0.3, 0.75);
      const wood = mat(accent, 0.6, 0.05);
      // Side A-frame poles
      for (const sx of [-w / 2 + 0.04, w / 2 - 0.04]) {
        const l1 = addCyl(group, 0.018, 0.018, h, frame, sx, h / 2, -0.10, 8);
        l1.rotation.x = 0.14;
        const l2 = addCyl(group, 0.018, 0.018, h, frame, sx, h / 2, 0.10, 8);
        l2.rotation.x = -0.14;
      }
      // Top clothes hanging bar
      addCyl(group, 0.018, 0.018, w + 0.08, frame, 0, h - 0.08, 0, 10).rotation.z = Math.PI / 2;
      addHangingClothes(group, -w / 2 + 0.12, w / 2 - 0.12, h - 0.08, 0);
      // Bottom wooden shoe shelf + shoes
      addBox(group, w - 0.06, 0.04, d * 0.85, wood, 0, 0.18, 0);
      for (let i = -1; i <= 1; i++) {
        addBox(group, 0.10, 0.08, 0.24, mat(i === 0 ? '#ef4444' : '#1e293b', 0.65, 0), i * 0.32 - 0.06, 0.24, 0);
        addBox(group, 0.10, 0.08, 0.24, mat(i === 0 ? '#ef4444' : '#1e293b', 0.65, 0), i * 0.32 + 0.06, 0.24, 0);
      }
      break;
    }

    case 'desk_chair': {
      const wood = mat(baseColor, 0.48, 0.05);
      const dark = mat(accent, 0.35, 0.65);
      addBox(group, w, 0.05, d * 0.78, wood, 0, h - 0.025, -d * 0.1);
      addBox(group, 0.05, h - 0.03, d * 0.72, dark, -w / 2 + 0.06, (h - 0.03) / 2, -d * 0.1);
      addBox(group, 0.05, h - 0.03, d * 0.72, dark, w / 2 - 0.06, (h - 0.03) / 2, -d * 0.1);
      addBox(group, 0.56, 0.34, 0.03, mat('#0f172a', 0.15, 0.45), 0, h + 0.26, -d * 0.24);
      addBox(group, 0.52, 0.30, 0.035, mat('#1e3a8a', 0.1, 0.2, { emissive: '#3b82f6', emissiveIntensity: 0.35 }), 0, h + 0.26, -d * 0.235, false);
      addBox(group, 0.08, 0.14, 0.06, dark, 0, h + 0.06, -d * 0.24);
      addBox(group, 0.48, 0.07, 0.46, dark, 0, 0.46, d * 0.36);
      addBox(group, 0.46, 0.44, 0.06, dark, 0, 0.70, d * 0.56);
      addCyl(group, 0.03, 0.03, 0.44, mat('#64748b', 0.2, 0.85), 0, 0.22, d * 0.36, 10);
      break;
    }

    // ==================== BATHROOM ====================
    case 'bathtub': {
      const ceramic = mat(baseColor, 0.14, 0.08);
      const water = mat('#7dd3fc', 0.08, 0.25, { transparent: true, opacity: 0.76 });
      addBox(group, w, h, d, ceramic, 0, h / 2, 0);
      addBox(group, w - 0.16, 0.04, d - 0.16, water, 0, h - 0.08, 0, false);
      addCyl(group, 0.02, 0.025, 0.18, mat(accent, 0.15, 0.9), -w * 0.42, h + 0.08, 0, 10);
      break;
    }

    case 'shower': {
      const tile = mat(baseColor, 0.3, 0.05);
      const glass = mat(accent, 0.06, 0.25, { transparent: true, opacity: 0.36 });
      const chrome = mat('#cbd5e1', 0.12, 0.92);
      addBox(group, w, 0.10, d, tile, 0, 0.05, 0);
      addBox(group, w, h, 0.04, glass, 0, h / 2, d / 2 - 0.02, false);
      addBox(group, 0.04, h, d, glass, -w / 2 + 0.02, h / 2, 0, false);
      addCyl(group, 0.12, 0.12, 0.025, chrome, 0, h - 0.18, 0, 16);
      addCyl(group, 0.015, 0.015, 0.42, chrome, 0, h - 0.18, -d * 0.25, 8);
      break;
    }

    case 'vanity': {
      const cab = mat(baseColor, 0.38, 0.05);
      const mirror = mat('#dbeafe', 0.05, 0.95);
      addBox(group, w, h, d, cab, 0, h / 2, 0);
      addCyl(group, 0.20, 0.16, 0.06, mat('#e2e8f0', 0.18, 0.1), 0, h + 0.01, 0.03, 16);
      addBox(group, w * 0.85, 0.78, 0.04, mat(accent, 0.35, 0.45), 0, h + 0.62, -d / 2 + 0.03);
      addBox(group, w * 0.80, 0.72, 0.045, mirror, 0, h + 0.62, -d / 2 + 0.035);
      break;
    }

    case 'toilet': {
      const ceramic = mat(baseColor, 0.14, 0.05);
      addBox(group, w, 0.42, d * 0.30, ceramic, 0, 0.56, -d * 0.32);
      addCyl(group, w * 0.44, w * 0.32, 0.38, ceramic, 0, 0.20, d * 0.08, 16);
      addCyl(group, w * 0.46, w * 0.46, 0.05, ceramic, 0, 0.41, d * 0.08, 16);
      break;
    }

    // ==================== YARD & PATIO ====================
    case 'patio_set': {
      const wood = mat(accent, 0.65, 0.05);
      const canopy = mat(baseColor, 0.72, 0, { side: THREE.DoubleSide });
      addCyl(group, 0.62, 0.62, 0.05, wood, 0, 0.74, 0, 20);
      addCyl(group, 0.04, 0.04, 2.35, mat('#334155', 0.35, 0.75), 0, 1.18, 0, 10);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.46, 8), canopy);
      umb.position.y = 2.28;
      umb.castShadow = true;
      group.add(umb);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const cx = Math.cos(a) * 0.85;
        const cz = Math.sin(a) * 0.85;
        addBox(group, 0.44, 0.06, 0.44, wood, cx, 0.44, cz);
        addCyl(group, 0.03, 0.03, 0.42, mat('#334155', 0.35, 0.75), cx, 0.21, cz, 8);
      }
      break;
    }

    case 'bbq_grill': {
      const dark = mat(baseColor, 0.32, 0.68);
      const steel = mat(accent, 0.18, 0.88);
      addBox(group, w * 0.62, 0.82, d * 0.82, dark, 0, 0.44, 0);
      addBox(group, w, 0.04, d * 0.78, steel, 0, 0.86, 0);
      addCyl(group, d * 0.36, d * 0.36, w * 0.58, steel, 0, 1.02, -0.02, 14).rotation.z = Math.PI / 2;
      break;
    }

    case 'pool': {
      const coping = mat(accent, 0.65, 0.05);
      const waterMat = mat(baseColor, 0.08, 0.22, { transparent: true, opacity: 0.84, emissive: '#0284c7', emissiveIntensity: 0.16 });
      const basin = mat('#0369a1', 0.45, 0.1);
      addBox(group, w, 0.14, 0.28, coping, 0, 0.07, -d / 2 + 0.14);
      addBox(group, w, 0.14, 0.28, coping, 0, 0.07, d / 2 - 0.14);
      addBox(group, 0.28, 0.14, d - 0.56, coping, -w / 2 + 0.14, 0.07, 0);
      addBox(group, 0.28, 0.14, d - 0.56, coping, w / 2 - 0.14, 0.07, 0);
      addBox(group, w - 0.52, 0.04, d - 0.52, basin, 0, 0.03, 0, false);
      const waterMesh = addBox(group, w - 0.54, 0.02, d - 0.54, waterMat, 0, 0.10, 0, false);
      const rail = mat('#e2e8f0', 0.12, 0.92);
      addCyl(group, 0.02, 0.02, 0.55, rail, -w / 2 + 0.38, 0.32, -0.22, 8);
      addCyl(group, 0.02, 0.02, 0.55, rail, -w / 2 + 0.38, 0.32, 0.22, 8);
      if (animRegistry) {
        animRegistry.push((t) => {
          waterMesh.position.y = 0.10 + Math.sin(t * 2.2) * 0.008;
        });
      }
      break;
    }

    case 'outdoor_bench': {
      const wood = mat(baseColor, 0.65, 0.05);
      const iron = mat(accent, 0.35, 0.78);
      addBox(group, w, 0.06, d * 0.72, wood, 0, 0.44, 0.04);
      addBox(group, w, 0.36, 0.06, wood, 0, 0.70, -d * 0.28);
      addBox(group, 0.06, 0.44, d * 0.76, iron, -w * 0.42, 0.22, 0);
      addBox(group, 0.06, 0.44, d * 0.76, iron, w * 0.42, 0.22, 0);
      break;
    }

    case 'fence_section': {
      const wood = mat(baseColor, 0.78, 0);
      const post = mat(accent, 0.82, 0);
      addBox(group, 0.12, h + 0.08, 0.12, post, -w / 2 + 0.06, (h + 0.08) / 2, 0);
      addBox(group, 0.12, h + 0.08, 0.12, post, w / 2 - 0.06, (h + 0.08) / 2, 0);
      const planks = 10;
      const pw = (w - 0.24) / planks;
      for (let i = 0; i < planks; i++) {
        addBox(group, pw - 0.02, h - 0.06, 0.04, wood, -w / 2 + 0.12 + pw * (i + 0.5), h / 2, 0);
      }
      break;
    }

    default: {
      addBox(group, w, h, d, mat(baseColor, 0.55, 0.1), 0, h / 2, 0);
    }
  }

  return group;
}
