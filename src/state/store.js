import { CATALOG_MAP } from '../data/catalog.js';
import { getPreset } from '../data/presets.js';

const STORAGE_KEY = 'homecraft3d_plan_v3';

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
      autoTour: false,
      showRoof: false,
    };

    this.plan = this.loadFromStorage() || getPreset('modern');
    this.pushHistory(true);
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
}
