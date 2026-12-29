import { CATALOG_MAP } from '../data/catalog.js';
import { getPreset } from '../data/presets.js';

const STORAGE_KEY = 'homecraft3d_plan_v3';
const SAVED_DESIGNS_KEY = 'homecraft3d_saved_designs_v1';

let idCounter = 1;
export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${(idCounter++).toString(36)}`;
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export class Store {
  constructor() {
    this.listeners = new Set();
    this.history = [];
    this.historyIndex = -1;

    this.ui = {
      viewMode: 'split', // '2d' | 'split' | '3d' | 'walk'
      tool: 'select', // 'select' | 'wall' | 'floor' | 'place'
      placeType: null,
      floorMaterial: 'wood',
      selection: null, // { kind: 'item'|'wall'|'opening'|'floor', id }
      snapToGrid: true,
      gridSize: 0.25,
      units: 'ft',
      timeOfDay: 'day', // 'day' | 'sunset' | 'night'
      weather: 'snow', // 'clear' | 'snow'
      autoTour: false,
      showRoof: false,
    };

    this.plan = this.loadFromStorage() || getPreset('modern');
    this.activeSavedId = null;
    this.pushHistory(true);
  }

  getSavedDesigns() {
    try {
      const raw = localStorage.getItem(SAVED_DESIGNS_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  _writeSavedDesigns(list) {
    try {
      localStorage.setItem(SAVED_DESIGNS_KEY, JSON.stringify(list));
    } catch {
      // Ignore quota errors
    }
  }

  saveDesignLocally(name, overwriteId = null) {
    const cleanName = (name || this.plan.name || 'My Home Design').trim();
    this.plan.name = cleanName;
    const m = this.getHouseMetrics();
    const list = this.getSavedDesigns();
    const now = new Date().toISOString();

    const entry = {
      id: overwriteId || uid('design'),
      name: cleanName,
      savedAt: now,
      summary: {
        lengthM: m.lengthM,
        widthM: m.widthM,
        indoorAreaM2: m.indoorAreaM2,
        roomsCount: m.rooms.length,
        itemsCount: this.plan.items.length,
        wallsCount: this.plan.walls.length,
      },
      plan: deepClone(this.plan),
    };

    const idx = list.findIndex((d) => d.id === entry.id);
    if (idx >= 0) {
      list.splice(idx, 1);
    }
    list.unshift(entry);
    this._writeSavedDesigns(list);
    this.activeSavedId = entry.id;
    this.saveToStorage();
    this.notify('ui');
    return entry;
  }

  loadSavedDesign(savedId) {
    const list = this.getSavedDesigns();
    const found = list.find((d) => d.id === savedId);
    if (!found || !found.plan) return null;
    this.plan = deepClone(found.plan);
    this.plan.name = found.name || this.plan.name;
    this.activeSavedId = found.id;
    this.ui.selection = null;
    this.pushHistory();
    this.notify('all');
    return found;
  }

  deleteSavedDesign(savedId) {
    const list = this.getSavedDesigns().filter((d) => d.id !== savedId);
    this._writeSavedDesigns(list);
    if (this.activeSavedId === savedId) {
      this.activeSavedId = null;
    }
    this.notify('ui');
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify(changeType = 'all') {
    for (const fn of this.listeners) {
      fn(changeType, this);
    }
  }

  saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.plan));
    } catch {
      // Ignore quota errors
    }
  }

  loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.walls) && Array.isArray(parsed.items)) {
        return parsed;
      }
    } catch {
      return null;
    }
    return null;
  }

  pushHistory(silent = false) {
    const snap = deepClone(this.plan);
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(snap);
    if (this.history.length > 60) {
      this.history.shift();
    } else {
      this.historyIndex++;
    }
    this.saveToStorage();
    if (!silent) this.notify('plan');
  }

  canUndo() {
    return this.historyIndex > 0;
  }

  canRedo() {
    return this.historyIndex < this.history.length - 1;
  }

  undo() {
    if (!this.canUndo()) return;
    this.historyIndex--;
    this.plan = deepClone(this.history[this.historyIndex]);
    this.ui.selection = null;
    this.saveToStorage();
    this.notify('all');
  }

  redo() {
    if (!this.canRedo()) return;
    this.historyIndex++;
    this.plan = deepClone(this.history[this.historyIndex]);
    this.ui.selection = null;
    this.saveToStorage();
    this.notify('all');
  }

  setUI(patch) {
    Object.assign(this.ui, patch);
    this.notify('ui');
  }

  setSelection(selection) {
    this.ui.selection = selection;
    this.notify('selection');
  }

  getSelectedObject() {
    const sel = this.ui.selection;
    if (!sel) return null;
    if (sel.kind === 'item') return this.plan.items.find((i) => i.id === sel.id) || null;
    if (sel.kind === 'wall') return this.plan.walls.find((w) => w.id === sel.id) || null;
    if (sel.kind === 'opening') return this.plan.openings.find((o) => o.id === sel.id) || null;
    if (sel.kind === 'floor') return this.plan.floors.find((f) => f.id === sel.id) || null;
    return null;
  }

  // --- PLAN MUTATIONS ---

  loadPreset(presetName) {
    this.plan = getPreset(presetName);
    this.activeSavedId = null;
    this.ui.selection = null;
    this.pushHistory();
    this.notify('all');
  }

  importPlan(data) {
    if (!data || !Array.isArray(data.walls) || !Array.isArray(data.items)) {
      throw new Error('Invalid floor plan JSON');
    }
    this.plan = {
      name: data.name || 'Imported Home',
      roofColor: data.roofColor || '#334155',
      walls: data.walls,
      openings: Array.isArray(data.openings) ? data.openings : [],
      floors: Array.isArray(data.floors) ? data.floors : [],
      items: data.items,
    };
    this.ui.selection = null;
    this.pushHistory();
    this.notify('all');
  }

  setAllWallsColor(color) {
    for (const w of this.plan.walls) {
      w.color = color;
    }
    this.pushHistory();
    this.notify('all');
  }

  setRoofColor(color) {
    this.plan.roofColor = color;
    this.pushHistory();
    this.notify('all');
  }

  addWall(x1, z1, x2, z2, opts = {}) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 0.25) return null;
    const wall = {
      id: uid('w'),
      x1,
      z1,
      x2,
      z2,
      height: opts.height ?? 2.95,
      thickness: opts.thickness ?? 0.18,
      color: opts.color ?? '#f4f1ea',
    };
    this.plan.walls.push(wall);
    this.ui.selection = { kind: 'wall', id: wall.id };
    this.pushHistory();
    this.notify('all');
    return wall;
  }

  addFloor(x, z, w, d, material = this.ui.floorMaterial, label = '') {
    if (Math.abs(w) < 0.4 || Math.abs(d) < 0.4) return null;
    const rx = w < 0 ? x + w : x;
    const rz = d < 0 ? z + d : z;
    const floor = {
      id: uid('f'),
      x: rx,
      z: rz,
      w: Math.abs(w),
      d: Math.abs(d),
      material,
      color: null, // optional custom tint color
      label: label || material.charAt(0).toUpperCase() + material.slice(1),
    };
    this.plan.floors.push(floor);
    this.ui.selection = { kind: 'floor', id: floor.id };
    this.pushHistory();
    this.notify('all');
    return floor;
  }

  addItem(type, x, z, rotation = 0) {
    const def = CATALOG_MAP[type];
    if (!def) return null;

    if (def.isOpening) {
      return this.addOpeningAtPoint(type, x, z);
    }

    const item = {
      id: uid('i'),
      type,
      x,
      z,
      rotation,
      scale: 1,
      color: def.color,
      accentColor: def.accent,
      ...(type === 'tv_console' ? { tvChannel: 'ocean' } : {}),
      ...(type === 'wardrobe' ? { wardrobeOpen: true } : {}),
    };
    this.plan.items.push(item);
    this.ui.selection = { kind: 'item', id: item.id };
    this.pushHistory();
    this.notify('all');
    return item;
  }

  findNearestWall(x, z, maxDist = 2.2) {
    let best = null;
    let bestDist = maxDist;

    for (const wall of this.plan.walls) {
      const dx = wall.x2 - wall.x1;
      const dz = wall.z2 - wall.z1;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 0.01) continue;
      let t = ((x - wall.x1) * dx + (z - wall.z1) * dz) / lenSq;
      t = Math.max(0.08, Math.min(0.92, t));
      const px = wall.x1 + t * dx;
      const pz = wall.z1 + t * dz;
      const dist = Math.hypot(x - px, z - pz);
      if (dist < bestDist) {
        bestDist = dist;
        best = { wall, t, dist, px, pz };
      }
    }
    return best;
  }

  addOpeningAtPoint(type, x, z) {
    const def = CATALOG_MAP[type];
    const hit = this.findNearestWall(x, z, 3.0);
    if (!hit) return null;
    const wallLen = Math.hypot(hit.wall.x2 - hit.wall.x1, hit.wall.z2 - hit.wall.z1);
    const width = Math.min(def.width, Math.max(0.6, wallLen - 0.3));
    const halfT = (width / 2) / wallLen;
    const t = Math.max(halfT + 0.02, Math.min(1 - halfT - 0.02, hit.t));
    const opening = {
      id: uid('o'),
      wallId: hit.wall.id,
      type,
      t,
      width,
      height: def.height,
      sillHeight: def.sillHeight ?? 0,
      color: def.color,
      ...(type === 'garage_door' ? { garageOpen: true } : {}),
    };
    this.plan.openings.push(opening);
    this.ui.selection = { kind: 'opening', id: opening.id };
    this.pushHistory();
    this.notify('all');
    return opening;
  }

  updateObject(kind, id, patch, commit = true) {
    let arr = null;
    if (kind === 'item') arr = this.plan.items;
    else if (kind === 'wall') arr = this.plan.walls;
    else if (kind === 'opening') arr = this.plan.openings;
    else if (kind === 'floor') arr = this.plan.floors;
    if (!arr) return;

    const target = arr.find((el) => el.id === id);
    if (!target) return;
    Object.assign(target, patch);

    if (commit) {
      this.pushHistory();
      this.notify('all');
    } else {
      this.notify('live');
    }
  }

  duplicateSelected() {
    const sel = this.ui.selection;
    if (!sel) return;
    if (sel.kind === 'item') {
      const orig = this.plan.items.find((i) => i.id === sel.id);
      if (!orig) return;
      const copy = { ...deepClone(orig), id: uid('i'), x: orig.x + 0.6, z: orig.z + 0.6 };
      this.plan.items.push(copy);
      this.ui.selection = { kind: 'item', id: copy.id };
      this.pushHistory();
      this.notify('all');
    } else if (sel.kind === 'floor') {
      const orig = this.plan.floors.find((f) => f.id === sel.id);
      if (!orig) return;
      const copy = { ...deepClone(orig), id: uid('f'), x: orig.x + 1, z: orig.z + 1 };
      this.plan.floors.push(copy);
      this.ui.selection = { kind: 'floor', id: copy.id };
      this.pushHistory();
      this.notify('all');
    }
  }

  deleteSelected() {
    const sel = this.ui.selection;
    if (!sel) return;
    if (sel.kind === 'item') {
      this.plan.items = this.plan.items.filter((i) => i.id !== sel.id);
    } else if (sel.kind === 'wall') {
      this.plan.walls = this.plan.walls.filter((w) => w.id !== sel.id);
      this.plan.openings = this.plan.openings.filter((o) => o.wallId !== sel.id);
    } else if (sel.kind === 'opening') {
      this.plan.openings = this.plan.openings.filter((o) => o.id !== sel.id);
    } else if (sel.kind === 'floor') {
      this.plan.floors = this.plan.floors.filter((f) => f.id !== sel.id);
    }
    this.ui.selection = null;
    this.pushHistory();
    this.notify('all');
  }

  rotateSelected(deltaRad = Math.PI / 4) {
    const sel = this.ui.selection;
    if (!sel || sel.kind !== 'item') return;
    const item = this.plan.items.find((i) => i.id === sel.id);
    if (!item) return;
    item.rotation = ((item.rotation || 0) + deltaRad) % (Math.PI * 2);
    this.pushHistory();
    this.notify('all');
  }

  snap(val) {
    if (!this.ui.snapToGrid) return Math.round(val * 100) / 100;
    const g = this.ui.gridSize;
    return Math.round(val / g) * g;
  }

  formatLength(meters) {
    if (this.ui.units === 'ft') {
      const ft = meters * 3.28084;
      return `${ft.toFixed(1)} ft`;
    }
    return `${meters.toFixed(2)} m`;
  }

  formatArea(sqMeters) {
    if (this.ui.units === 'ft') {
      const sqft = sqMeters * 10.7639;
      return `${Math.round(sqft).toLocaleString()} sq ft`;
    }
    return `${sqMeters.toFixed(1)} m²`;
  }

  getHouseMetrics() {
    const walls = this.plan.walls;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const w of walls) {
      minX = Math.min(minX, w.x1, w.x2);
      maxX = Math.max(maxX, w.x1, w.x2);
      minZ = Math.min(minZ, w.z1, w.z2);
      maxZ = Math.max(maxZ, w.z1, w.z2);
    }
    const hasWalls = Number.isFinite(minX);
    const lengthM = hasWalls ? maxX - minX : 0;
    const widthM = hasWalls ? maxZ - minZ : 0;

    // Classify indoor accommodation vs garage vs outdoor decks/driveways
    const outdoorMaterials = new Set(['deck', 'stone']);
    const outdoorLabelRe = /deck|patio|terrace|driveway|entry|path|porch|yard/i;
    const garageLabelRe = /garage/i;

    let indoorAreaM2 = 0;
    let garageAreaM2 = 0;
    let outdoorAreaM2 = 0;
    const rooms = [];

    // Avoid double-counting overlapping base floor if sub-rooms sit inside main living floor
    // Calculate bounding area per room zone cleanly
    for (const f of this.plan.floors) {
      const area = f.w * f.d;
      const lbl = f.label || f.material;
      const isOutdoor = outdoorMaterials.has(f.material) || outdoorLabelRe.test(lbl);
      const isGarage = garageLabelRe.test(lbl);

      if (isOutdoor) {
        outdoorAreaM2 += area;
      } else if (isGarage) {
        garageAreaM2 += area;
        rooms.push({ id: f.id, label: lbl, w: f.w, d: f.d, area, kind: 'garage' });
      } else {
        rooms.push({ id: f.id, label: lbl, w: f.w, d: f.d, area, kind: 'indoor' });
      }
    }

    // Compute accurate union indoor footprint (so overlapping base wood + tile rooms aren't double-counted!)
    const indoorFloors = this.plan.floors.filter((f) => {
      const lbl = f.label || f.material;
      return !outdoorMaterials.has(f.material) && !outdoorLabelRe.test(lbl) && !garageLabelRe.test(lbl);
    });
    if (indoorFloors.length > 0) {
      let fxMin = Infinity, fxMax = -Infinity, fzMin = Infinity, fzMax = -Infinity;
      for (const f of indoorFloors) {
        fxMin = Math.min(fxMin, f.x);
        fxMax = Math.max(fxMax, f.x + f.w);
        fzMin = Math.min(fzMin, f.z);
        fzMax = Math.max(fzMax, f.z + f.d);
      }
      const step = 0.25;
      let cells = 0;
      for (let x = fxMin + step / 2; x < fxMax; x += step) {
        for (let z = fzMin + step / 2; z < fzMax; z += step) {
          for (const f of indoorFloors) {
            if (x >= f.x && x <= f.x + f.w && z >= f.z && z <= f.z + f.d) {
              cells++;
              break;
            }
          }
        }
      }
      indoorAreaM2 = cells * step * step;
    }

    // Estimate accommodation capacity from beds/bunk beds/sofas
    let beds = 0;
    let sleepCapacity = 0;
    let baths = 0;
    for (const item of this.plan.items) {
      if (item.type === 'queen_bed') { beds += 1; sleepCapacity += 2; }
      else if (item.type === 'kids_bunk_bed') { beds += 1; sleepCapacity += 2; }
      else if (item.type === 'toilet') { baths += 1; }
    }

    return {
      hasWalls,
      minX, maxX, minZ, maxZ,
      lengthM,
      widthM,
      footprintM2: lengthM * widthM,
      indoorAreaM2,
      garageAreaM2,
      outdoorAreaM2,
      totalBuiltM2: indoorAreaM2 + garageAreaM2,
      beds,
      baths,
      sleepCapacity: Math.max(sleepCapacity, beds * 2),
      rooms,
    };
  }

  // Generate a custom-sized furnished house floor plan with exact bedroom/bathroom counts & sizes (meters)
  generateCustomHouse({
    lengthM = 14,
    widthM = 10,
    wallHeight = 2.95,
    numBedrooms = 2,
    bedW = 3.6,
    bedD = 3.4,
    numBathrooms = 2,
    bathW = 2.5,
    bathD = 2.4,
    includeGarage = true,
    includeGym = true,
    includeKids = true,
  }) {
    const nBeds = Math.max(1, Math.min(5, Math.round(numBedrooms)));
    const nBaths = Math.max(1, Math.min(4, Math.round(numBathrooms)));
    const bW = Math.max(2.6, Math.min(6.5, bedW));
    const bD = Math.max(2.6, Math.min(6.0, bedD));
    const baW = Math.max(1.8, Math.min(4.5, bathW));
    const baD = Math.max(1.8, Math.min(4.5, bathD));

    // Split bedrooms & bathrooms cleanly between South private row and (when >=3) North-West row
    const southBeds = nBeds >= 3 ? Math.ceil(nBeds / 2) : nBeds;
    const northBeds = nBeds - southBeds;
    const southBaths = nBaths >= 3 ? Math.ceil(nBaths / 2) : nBaths;
    const northBaths = nBaths - southBaths;

    const minHallW = 2.0;
    const southNeededL = southBeds * bW + minHallW + southBaths * baW;
    const northRoomsW = northBeds * bW + northBaths * baW;
    const minLivingKitchenW = 7.4;
    const northNeededL = northRoomsW > 0 ? northRoomsW + minLivingKitchenW : minLivingKitchenW;

    const southD = Math.max(bD, baD);
    const hasNorthRooms = northBeds > 0 || northBaths > 0;
    const northRowRoomD = hasNorthRooms ? Math.max(bD, baD) : 0;
    const minNorthD = hasNorthRooms ? northRowRoomD + 1.8 : 4.4;

    const L = Math.max(7, Math.min(34, Math.max(lengthM, southNeededL, northNeededL)));
    const W = Math.max(6, Math.min(24, Math.max(widthM, southD + minNorthD)));
    const hL = L / 2;
    const hW = W / 2;
    const splitZ = hW - southD; // South row sits at z: splitZ .. hW

    const walls = [
      { id: 'cw_n', x1: -hL, z1: -hW, x2: hL, z2: -hW, height: wallHeight, thickness: 0.2, color: '#f4f1ea' },
      { id: 'cw_e', x1: hL, z1: -hW, x2: hL, z2: hW, height: wallHeight, thickness: 0.2, color: '#f4f1ea' },
      { id: 'cw_s', x1: hL, z1: hW, x2: -hL, z2: hW, height: wallHeight, thickness: 0.2, color: '#f4f1ea' },
      { id: 'cw_w', x1: -hL, z1: hW, x2: -hL, z2: -hW, height: wallHeight, thickness: 0.2, color: '#f4f1ea' },
    ];

    const openings = [];
    const floors = [
      { id: 'cf_main', x: -hL, z: -hW, w: L, d: W, material: 'wood', label: 'Living & Hallway' },
      { id: 'cf_deck', x: -hL, z: -hW - 3.2, w: Math.min(L * 0.6, 9.5), d: 3.2, material: 'deck', label: 'Back Deck' },
    ];
    const items = [];

    let bedIdx = 0;
    let bathIdx = 0;

    // Helper to build a furnished Bedroom of exact bW x bD at (rx, rz)
    // doorSide: 'north' (opening at z=rz) or 'south' (opening at z=rz+bD)
    const placeBedroom = (rx, rz, doorSide) => {
      bedIdx++;
      const tag = `bed${bedIdx}`;
      const label = bedIdx === 1 ? 'Master Bedroom' : `Bedroom ${bedIdx}`;
      floors.push({ id: `cf_${tag}`, x: rx, z: rz, w: bW, d: bD, material: 'carpet', label });

      // Interior partition walls (only add walls not already on exterior shell)
      if (Math.abs(rx - (-hL)) > 0.05) {
        walls.push({ id: `cw_${tag}_w`, x1: rx, z1: rz, x2: rx, z2: rz + bD, height: wallHeight, thickness: 0.14, color: '#f7f5f0' });
      }
      if (Math.abs(rx + bW - hL) > 0.05) {
        walls.push({ id: `cw_${tag}_e`, x1: rx + bW, z1: rz, x2: rx + bW, z2: rz + bD, height: wallHeight, thickness: 0.14, color: '#f7f5f0' });
      }

      if (doorSide === 'north') {
        const wnId = `cw_${tag}_n`;
        walls.push({ id: wnId, x1: rx, z1: rz, x2: rx + bW, z2: rz, height: wallHeight, thickness: 0.14, color: '#f7f5f0' });
        openings.push({ id: `co_${tag}_d`, wallId: wnId, type: 'door_single', t: 0.5, width: 0.90, height: 2.10, sillHeight: 0, color: '#8b5e3c' });
        // Exterior window on south wall
        const tWin = 1 - ((rx + bW / 2) - (-hL)) / L; // cw_s goes +hL -> -hL
        openings.push({ id: `co_${tag}_win`, wallId: 'cw_s', type: 'window_std', t: Math.max(0.06, Math.min(0.94, tWin)), width: Math.min(1.45, bW - 0.6), height: 1.30, sillHeight: 0.88, color: '#334155' });
      } else {
        const wsId = `cw_${tag}_s`;
        walls.push({ id: wsId, x1: rx, z1: rz + bD, x2: rx + bW, z2: rz + bD, height: wallHeight, thickness: 0.14, color: '#f7f5f0' });
        openings.push({ id: `co_${tag}_d`, wallId: wsId, type: 'door_single', t: 0.5, width: 0.90, height: 2.10, sillHeight: 0, color: '#8b5e3c' });
        // Exterior window on north wall
        const tWin = ((rx + bW / 2) - (-hL)) / L; // cw_n goes -hL -> +hL
        openings.push({ id: `co_${tag}_win`, wallId: 'cw_n', type: 'window_std', t: Math.max(0.06, Math.min(0.94, tWin)), width: Math.min(1.45, bW - 0.6), height: 1.30, sillHeight: 0.88, color: '#334155' });
      }

      // Furnish bedroom: Queen Bed, Nightstand, Wardrobe with Clothes!
      const bedScale = bW < 3.0 || bD < 3.0 ? 0.84 : 1.0;
      const cx = rx + bW / 2;
      const cz = rz + bD / 2;
      if (doorSide === 'north') {
        items.push({ id: `ci_${tag}_bed`, type: 'queen_bed', x: rx + Math.min(1.25, bW * 0.36), z: cz + 0.1, rotation: Math.PI / 2, scale: bedScale });
        if (bW >= 3.1) {
          items.push({ id: `ci_${tag}_ward`, type: 'wardrobe', x: rx + bW - 0.45, z: cz, rotation: -Math.PI / 2, scale: Math.min(1, (bD - 0.6) / 1.7), wardrobeOpen: true });
        }
        if (bedIdx === 1) {
          items.push({ id: `ci_${tag}_ac`, type: 'ac_indoor', x: cx, z: rz + 0.22, rotation: 0, scale: 1 });
        }
      } else {
        items.push({ id: `ci_${tag}_bed`, type: 'queen_bed', x: rx + Math.min(1.25, bW * 0.36), z: cz - 0.1, rotation: Math.PI / 2, scale: bedScale });
        if (bW >= 3.1) {
          items.push({ id: `ci_${tag}_ward`, type: 'wardrobe', x: rx + bW - 0.45, z: cz, rotation: -Math.PI / 2, scale: Math.min(1, (bD - 0.6) / 1.7), wardrobeOpen: true });
        }
      }
    };

    // Helper to build a furnished Bathroom of exact baW x baD at (rx, rz)
    const placeBathroom = (rx, rz, doorSide) => {
      bathIdx++;
      const tag = `bath${bathIdx}`;
      const label = `Bathroom ${bathIdx}`;
      floors.push({ id: `cf_${tag}`, x: rx, z: rz, w: baW, d: baD, material: 'tile', label });

      if (Math.abs(rx - (-hL)) > 0.05) {
        walls.push({ id: `cw_${tag}_w`, x1: rx, z1: rz, x2: rx, z2: rz + baD, height: wallHeight, thickness: 0.14, color: '#f7f5f0' });
      }
      if (Math.abs(rx + baW - hL) > 0.05) {
        walls.push({ id: `cw_${tag}_e`, x1: rx + baW, z1: rz, x2: rx + baW, z2: rz + baD, height: wallHeight, thickness: 0.14, color: '#f7f5f0' });
      }

      if (doorSide === 'north') {
        const wnId = `cw_${tag}_n`;
        walls.push({ id: wnId, x1: rx, z1: rz, x2: rx + baW, z2: rz, height: wallHeight, thickness: 0.14, color: '#f7f5f0' });
        openings.push({ id: `co_${tag}_d`, wallId: wnId, type: 'door_single', t: 0.5, width: 0.84, height: 2.10, sillHeight: 0, color: '#8b5e3c' });
        const tWin = 1 - ((rx + baW / 2) - (-hL)) / L;
        openings.push({ id: `co_${tag}_win`, wallId: 'cw_s', type: 'window_std', t: Math.max(0.06, Math.min(0.94, tWin)), width: Math.min(1.0, baW - 0.5), height: 0.95, sillHeight: 1.25, color: '#334155' });
      } else {
        const wsId = `cw_${tag}_s`;
        walls.push({ id: wsId, x1: rx, z1: rz + baD, x2: rx + baW, z2: rz + baD, height: wallHeight, thickness: 0.14, color: '#f7f5f0' });
        openings.push({ id: `co_${tag}_d`, wallId: wsId, type: 'door_single', t: 0.5, width: 0.84, height: 2.10, sillHeight: 0, color: '#8b5e3c' });
        const tWin = ((rx + baW / 2) - (-hL)) / L;
        openings.push({ id: `co_${tag}_win`, wallId: 'cw_n', type: 'window_std', t: Math.max(0.06, Math.min(0.94, tWin)), width: Math.min(1.0, baW - 0.5), height: 0.95, sillHeight: 1.25, color: '#334155' });
      }

      // Furnish bathroom: Shower or Tub, Vanity, Toilet
      const backZ = doorSide === 'north' ? rz + baD - 0.50 : rz + 0.50;
      const rotBack = doorSide === 'north' ? Math.PI : 0;
      items.push({
        id: `ci_${tag}_tub`,
        type: baW >= 2.3 ? 'bathtub' : 'shower',
        x: rx + baW - (baW >= 2.3 ? 0.95 : 0.60),
        z: backZ,
        rotation: rotBack,
        scale: baW < 2.2 ? 0.82 : 0.92,
      });
      items.push({ id: `ci_${tag}_toi`, type: 'toilet', x: rx + 0.42, z: backZ, rotation: rotBack, scale: 0.95 });
      items.push({ id: `ci_${tag}_van`, type: 'vanity', x: rx + baW - 0.34, z: rz + baD / 2, rotation: -Math.PI / 2, scale: 0.82 });
    };

    // 1. Place South-Left Bedrooms (anchored at south wall z = hW - bD)
    let curX = -hL;
    for (let i = 0; i < southBeds; i++) {
      placeBedroom(curX, hW - bD, 'north');
      curX += bW;
    }

    // 2. Place South-Right Bathrooms (anchored at south-east corner going left)
    let rightX = hL;
    for (let i = 0; i < southBaths; i++) {
      rightX -= baW;
      placeBathroom(rightX, hW - baD, 'north');
    }

    // Front Entry Door centered in the hallway gap between South Bedrooms & South Bathrooms
    const hallCenterX = (curX + rightX) / 2;
    const frontT = 1 - (hallCenterX - (-hL)) / L;
    openings.push({
      id: 'co_front',
      wallId: 'cw_s',
      type: 'door_single',
      t: Math.max(0.08, Math.min(0.92, frontT)),
      width: 1.05,
      height: 2.18,
      sillHeight: 0,
      color: '#7c4d2b',
    });
    floors.push({ id: 'cf_entry', x: hallCenterX - 1.1, z: hW, w: 2.2, d: 3.4, material: 'stone', label: 'Entry Path' });

    // 3. Place overflow North-West Bedrooms & Bathrooms (when user chooses 3-5 bedrooms or 3-4 bathrooms!)
    let northCurX = -hL;
    for (let i = 0; i < northBeds; i++) {
      placeBedroom(northCurX, -hW, 'south');
      northCurX += bW;
    }
    for (let i = 0; i < northBaths; i++) {
      placeBathroom(northCurX, -hW, 'south');
      northCurX += baW;
    }

    // 4. Open-Concept Living, Dining, Kitchen & Laundry in the North-East core (x: northCurX .. hL, z: -hW .. splitZ)
    const coreW = hL - northCurX;
    const kitW = Math.min(3.8, coreW * 0.44);
    const kitX = hL - kitW;
    const coreD = splitZ - (-hW);

    floors.push({ id: 'cf_kit', x: kitX, z: -hW, w: kitW, d: coreD, material: 'tile', label: 'Kitchen & Laundry' });

    // Patio sliding door & Kitchen window on North wall
    const livMidX = northCurX + (kitX - northCurX) * 0.5;
    openings.push({
      id: 'co_patio',
      wallId: 'cw_n',
      type: 'door_double',
      t: Math.max(0.08, Math.min(0.92, (livMidX - (-hL)) / L)),
      width: Math.min(2.2, (kitX - northCurX) * 0.55),
      height: 2.18,
      sillHeight: 0,
      color: '#334155',
    });
    openings.push({
      id: 'co_kwin',
      wallId: 'cw_n',
      type: 'window_std',
      t: Math.max(0.08, Math.min(0.92, ((kitX + hL) / 2 - (-hL)) / L)),
      width: Math.min(1.5, kitW - 0.7),
      height: 1.28,
      sillHeight: 0.95,
      color: '#334155',
    });

    // Living Room furniture (Sectional, Live Running TV, AC, Indoor Plants)
    const livZ = -hW + coreD * 0.52;
    items.push(
      { id: 'ci_sec', type: 'sectional', x: northCurX + 1.55, z: livZ, rotation: Math.PI / 2, scale: 0.95 },
      { id: 'ci_tv', type: 'tv_console', x: kitX - 0.75, z: livZ, rotation: -Math.PI / 2, scale: 0.95, tvChannel: 'ocean' },
      { id: 'ci_ac_liv', type: 'ac_indoor', x: livMidX, z: -hW + 0.22, rotation: 0, scale: 1 },
      { id: 'ci_acout', type: 'ac_outdoor', x: -hL - 0.55, z: -hW + 1.0, rotation: -Math.PI / 2, scale: 1 },
      // Kitchen (Gas Stove with Flames, Sink, Fridge) & Laundry (Washer, Dryer)
      { id: 'ci_stove', type: 'stove', x: hL - 0.55, z: -hW + 1.55, rotation: -Math.PI / 2, scale: 1, stoveFlame: 'high' },
      { id: 'ci_sink', type: 'kitchen_sink', x: kitX + kitW * 0.52, z: -hW + 0.45, rotation: 0, scale: 0.95 },
      { id: 'ci_fridge', type: 'fridge', x: kitX + 0.55, z: -hW + 0.50, rotation: 0, scale: 0.95 },
      { id: 'ci_washer', type: 'washer', x: hL - 0.55, z: splitZ - 0.55, rotation: -Math.PI / 2, scale: 1 },
      { id: 'ci_dryer', type: 'dryer', x: hL - 0.55, z: splitZ - 1.30, rotation: -Math.PI / 2, scale: 1 },
      // Plants & Trees
      { id: 'ci_p1', type: 'monstera', x: northCurX + 0.60, z: splitZ - 0.55, rotation: 0.3, scale: 1 },
      { id: 'ci_p2', type: 'fiddle_fig', x: kitX - 0.55, z: -hW + 0.65, rotation: 0, scale: 1 },
      { id: 'ci_t1', type: 'oak_tree', x: -hL - 4.4, z: -hW - 2.6, rotation: 0, scale: 1 },
      { id: 'ci_t2', type: 'pine_tree', x: hL + 4.8, z: -hW - 3.2, rotation: 0, scale: 1 }
    );

    if (includeKids) {
      const kw = 3.6;
      const kd = Math.min(W * 0.72, 6.0);
      walls.push(
        { id: 'cw_kn', x1: -hL - kw, z1: -kd / 2, x2: -hL, z2: -kd / 2, height: wallHeight, thickness: 0.18, color: '#eef4ff' },
        { id: 'cw_kw', x1: -hL - kw, z1: -kd / 2, x2: -hL - kw, z2: kd / 2, height: wallHeight, thickness: 0.18, color: '#eef4ff' },
        { id: 'cw_ks', x1: -hL - kw, z1: kd / 2, x2: -hL, z2: kd / 2, height: wallHeight, thickness: 0.18, color: '#eef4ff' }
      );
      openings.push(
        { id: 'co_kdoor', wallId: 'cw_w', type: 'door_single', t: 0.52, width: 0.92, height: 2.1, sillHeight: 0, color: '#3b82f6' },
        { id: 'co_kwin2', wallId: 'cw_kw', type: 'window_wide', t: 0.5, width: 2.0, height: 1.35, sillHeight: 0.85, color: '#334155' }
      );
      floors.push({ id: 'cf_kids', x: -hL - kw, z: -kd / 2, w: kw, d: kd, material: 'playfloor', label: 'Kids Place' });
      items.push(
        { id: 'ci_kbunk', type: 'kids_bunk_bed', x: -hL - kw + 0.8, z: kd / 2 - 1.3, rotation: 0, scale: 1 },
        { id: 'ci_kmat', type: 'kids_playmat', x: -hL - kw / 2, z: -0.4, rotation: 0, scale: 1 },
        { id: 'ci_ktp', type: 'kids_teepee', x: -hL - kw + 0.95, z: -kd / 2 + 0.95, rotation: 0.6, scale: 1 }
      );
    }

    if (includeGarage) {
      const gw = 5.4;
      const gd = Math.min(W * 0.78, 6.8);
      const gz1 = hW - gd;
      walls.push(
        { id: 'cw_gn', x1: hL, z1: gz1, x2: hL + gw, z2: gz1, height: wallHeight + 0.1, thickness: 0.2, color: '#e8ecef' },
        { id: 'cw_ge', x1: hL + gw, z1: gz1, x2: hL + gw, z2: hW, height: wallHeight + 0.1, thickness: 0.2, color: '#e8ecef' },
        { id: 'cw_gs', x1: hL + gw, z1: hW, x2: hL, z2: hW, height: wallHeight + 0.1, thickness: 0.2, color: '#e8ecef' }
      );
      openings.push(
        { id: 'co_gdoor', wallId: 'cw_gs', type: 'garage_door', t: 0.5, width: 3.6, height: 2.35, sillHeight: 0, color: '#e2e8f0', garageOpen: true },
        { id: 'co_gin', wallId: 'cw_e', type: 'door_single', t: 0.42, width: 0.92, height: 2.1, sillHeight: 0, color: '#64748b' }
      );
      floors.push(
        { id: 'cf_gar', x: hL, z: gz1, w: gw, d: gd, material: 'concrete', label: 'Garage' },
        { id: 'cf_drv', x: hL + 0.3, z: hW, w: gw - 0.6, d: 4.8, material: 'concrete', label: 'Driveway' }
      );
      items.push(
        { id: 'ci_car', type: 'car', x: hL + 2.0, z: hW - 2.9, rotation: 0, scale: 1, color: '#dc2626' },
        { id: 'ci_cyc', type: 'bicycle', x: hL + 4.3, z: hW - 2.8, rotation: -0.15, scale: 1, color: '#10b981' }
      );

      if (includeGym) {
        const gymD = 3.2;
        walls.push(
          { id: 'cw_gymn', x1: hL, z1: gz1 - gymD, x2: hL + gw, z2: gz1 - gymD, height: wallHeight, thickness: 0.18, color: '#eef2f6' },
          { id: 'cw_gyme', x1: hL + gw, z1: gz1 - gymD, x2: hL + gw, z2: gz1, height: wallHeight, thickness: 0.18, color: '#eef2f6' }
        );
        if (gz1 - gymD < -hW) {
          walls.push({ id: 'cw_gymw', x1: hL, z1: gz1 - gymD, x2: hL, z2: -hW, height: wallHeight, thickness: 0.18, color: '#eef2f6' });
        }
        openings.push(
          { id: 'co_gymd', wallId: 'cw_gn', type: 'door_single', t: 0.22, width: 0.92, height: 2.1, sillHeight: 0, color: '#334155' },
          { id: 'co_gymw', wallId: 'cw_gymn', type: 'window_wide', t: 0.52, width: 2.2, height: 1.4, sillHeight: 0.78, color: '#334155' }
        );
        floors.push({ id: 'cf_gym', x: hL, z: gz1 - gymD, w: gw, d: gymD, material: 'gymfloor', label: 'Home Gym' });
        items.push(
          { id: 'ci_trd', type: 'treadmill', x: hL + 1.1, z: gz1 - gymD / 2, rotation: Math.PI, scale: 1 },
          { id: 'ci_bp', type: 'bench_press', x: hL + 3.4, z: gz1 - gymD / 2, rotation: 0, scale: 1 },
          { id: 'ci_dr', type: 'dumbbell_rack', x: hL + gw - 0.5, z: gz1 - gymD / 2, rotation: -Math.PI / 2, scale: 1 }
        );
      }
    }

    this.plan = {
      name: `${nBeds} Bed • ${nBaths} Bath Home (${this.formatLength(L)} × ${this.formatLength(W)})`,
      roofColor: '#334155',
      walls,
      openings,
      floors,
      items,
    };
    this.ui.selection = null;
    this.pushHistory();
    this.notify('all');
  }
}
