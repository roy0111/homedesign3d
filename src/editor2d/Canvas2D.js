import { CATALOG_MAP, FLOOR_MATERIALS } from '../data/catalog.js';

const FLOOR_MAT_MAP = Object.fromEntries(FLOOR_MATERIALS.map((m) => [m.id, m]));

export class Canvas2D {
  constructor(container, store, onToast) {
    this.container = container;
    this.store = store;
    this.onToast = onToast || (() => {});

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'canvas-2d';
    this.container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    // Camera in meters: center (camX, camZ), zoom = pixels per meter
    this.camX = 0;
    this.camZ = -0.8;
    this.zoom = 38;
    this.minZoom = 12;
    this.maxZoom = 140;

    // Interaction state
    this.pointerWorld = { x: 0, z: 0 };
    this.isPanning = false;
    this.panStart = null;
    this.dragState = null; // { kind: 'item'|'wall'|'opening'|'floor'|'rotate'|'wall_draw'|'floor_draw', ... }
    this.dropPreview = null; // { type, x, z }
    this.walkCamera = null; // { x, z, yaw } shown as indicator in 2D!

    this.bindEvents();
    this.resize();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);

    this.store.subscribe(() => this.render());
    this.render();
  }

  setWalkCamera(cam) {
    this.walkCamera = cam;
    this.render();
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.render();
  }

  worldToScreen(wx, wz) {
    return {
      x: (wx - this.camX) * this.zoom + this.width / 2,
      y: (wz - this.camZ) * this.zoom + this.height / 2,
    };
  }

  screenToWorld(sx, sy) {
    return {
      x: (sx - this.width / 2) / this.zoom + this.camX,
      z: (sy - this.height / 2) / this.zoom + this.camZ,
    };
  }

  zoomBy(factor, cx = this.width / 2, cy = this.height / 2) {
    const before = this.screenToWorld(cx, cy);
    this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom * factor));
    const after = this.screenToWorld(cx, cy);
    this.camX += before.x - after.x;
    this.camZ += before.z - after.z;
    this.render();
  }

  resetView() {
    this.camX = 0;
    this.camZ = -0.6;
    this.zoom = Math.min(38, Math.max(18, Math.min(this.width, this.height) / 22));
    this.render();
  }

  exportPNG() {
    const link = document.createElement('a');
    link.download = `${(this.store.plan.name || 'floor-plan').toLowerCase().replace(/\s+/g, '-')}-2d.png`;
    link.href = this.canvas.toDataURL('image/png');
    link.click();
  }

  getEventScreenPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  snapEndpoint(wx, wz) {
    const snapDist = 0.35;
    for (const w of this.store.plan.walls) {
      if (Math.hypot(wx - w.x1, wz - w.z1) < snapDist) return { x: w.x1, z: w.z1, snapped: true };
      if (Math.hypot(wx - w.x2, wz - w.z2) < snapDist) return { x: w.x2, z: w.z2, snapped: true };
    }
    return { x: this.store.snap(wx), z: this.store.snap(wz), snapped: false };
  }

  hitTest(wx, wz) {
    // 1. Rotate handle of selected item
    const sel = this.store.ui.selection;
    if (sel && sel.kind === 'item') {
      const item = this.store.plan.items.find((i) => i.id === sel.id);
      if (item) {
        const def = CATALOG_MAP[item.type];
        const s = item.scale || 1;
        const handleDist = (def.depth * s) / 2 + 0.55;
        const hx = item.x + Math.sin(item.rotation || 0) * handleDist;
        const hz = item.z - Math.cos(item.rotation || 0) * handleDist;
        if (Math.hypot(wx - hx, wz - hz) < 0.35) {
          return { kind: 'rotate', id: item.id, item };
        }
      }
    }

    // 2. Items (topmost first, rugs last so furniture on top is easier to pick)
    const itemsSorted = [...this.store.plan.items].sort((a, b) => {
      if (a.type === 'rug' && b.type !== 'rug') return 1;
      if (b.type === 'rug' && a.type !== 'rug') return -1;
      return 0;
    });

    for (let i = itemsSorted.length - 1; i >= 0; i--) {
      const item = itemsSorted[i];
      const def = CATALOG_MAP[item.type];
      if (!def) continue;
      const s = item.scale || 1;
      const dx = wx - item.x;
      const dz = wz - item.z;
      const cos = Math.cos(-(item.rotation || 0));
      const sin = Math.sin(-(item.rotation || 0));
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      const hw = Math.max(0.28, (def.width * s) / 2);
      const hd = Math.max(0.28, (def.depth * s) / 2);
      if (Math.abs(lx) <= hw && Math.abs(lz) <= hd) {
        return { kind: 'item', id: item.id, item };
      }
    }

    // 3. Openings (doors & windows)
    for (const o of this.store.plan.openings) {
      const w = this.store.plan.walls.find((wall) => wall.id === o.wallId);
      if (!w) continue;
      const ox = w.x1 + (w.x2 - w.x1) * o.t;
      const oz = w.z1 + (w.z2 - w.z1) * o.t;
      if (Math.hypot(wx - ox, wz - oz) < Math.max(0.45, o.width / 2)) {
        return { kind: 'opening', id: o.id, opening: o, wall: w };
      }
    }

    // 4. Walls
    for (const w of this.store.plan.walls) {
      const dx = w.x2 - w.x1;
      const dz = w.z2 - w.z1;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 0.001) continue;
      const t = Math.max(0, Math.min(1, ((wx - w.x1) * dx + (wz - w.z1) * dz) / lenSq));
      const px = w.x1 + t * dx;
      const pz = w.z1 + t * dz;
      if (Math.hypot(wx - px, wz - pz) < Math.max(0.24, w.thickness)) {
        return { kind: 'wall', id: w.id, wall: w };
      }
    }

    // 5. Floors (topmost first)
    for (let i = this.store.plan.floors.length - 1; i >= 0; i--) {
      const f = this.store.plan.floors[i];
      if (wx >= f.x && wx <= f.x + f.w && wz >= f.z && wz <= f.z + f.d) {
        return { kind: 'floor', id: f.id, floor: f };
      }
    }

    return null;
  }

  bindEvents() {
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const pos = this.getEventScreenPos(e);
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      this.zoomBy(factor, pos.x, pos.y);
    }, { passive: false });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.setPointerCapture(e.pointerId);
      const pos = this.getEventScreenPos(e);
      const world = this.screenToWorld(pos.x, pos.y);
      this.pointerWorld = world;

      // Middle click, right click, or Alt+Left -> Pan
      if (e.button === 1 || e.button === 2 || e.altKey) {
        this.isPanning = true;
        this.panStart = { sx: pos.x, sy: pos.y, camX: this.camX, camZ: this.camZ };
        this.canvas.style.cursor = 'grabbing';
        return;
      }

      const tool = this.store.ui.tool;

      // Place tool (clicked item in catalog)
      if (tool === 'place' && this.store.ui.placeType) {
        const type = this.store.ui.placeType;
        const def = CATALOG_MAP[type];
        const px = this.store.snap(world.x);
        const pz = this.store.snap(world.z);
        const added = this.store.addItem(type, px, pz, 0);
        if (!added && def?.isOpening) {
          this.onToast('Place doors & windows near a wall so they can snap in!', 'warn');
        } else if (added) {
          if (!e.shiftKey) {
            this.store.setUI({ tool: 'select', placeType: null });
          }
        }
        return;
      }

      // Wall drawing tool
      if (tool === 'wall') {
        const start = this.snapEndpoint(world.x, world.z);
        this.dragState = { kind: 'wall_draw', x1: start.x, z1: start.z, x2: start.x, z2: start.z };
        this.render();
        return;
      }

      // Floor zone drawing tool
      if (tool === 'floor') {
        const sx = this.store.snap(world.x);
        const sz = this.store.snap(world.z);
        this.dragState = { kind: 'floor_draw', x1: sx, z1: sz, x2: sx, z2: sz };
        this.render();
        return;
      }

      // Select & drag tool
      const hit = this.hitTest(world.x, world.z);
      if (!hit) {
        this.store.setSelection(null);
        // Dragging on empty background pans smoothly!
        this.isPanning = true;
        this.panStart = { sx: pos.x, sy: pos.y, camX: this.camX, camZ: this.camZ };
        this.canvas.style.cursor = 'grabbing';
        return;
      }

      if (hit.kind === 'rotate') {
        this.dragState = { kind: 'rotate', id: hit.id, item: hit.item, moved: false };
        return;
      }

      this.store.setSelection({ kind: hit.kind, id: hit.id });

      if (hit.kind === 'item') {
        this.dragState = {
          kind: 'item',
          id: hit.id,
          offsetX: world.x - hit.item.x,
          offsetZ: world.z - hit.item.z,
          moved: false,
        };
      } else if (hit.kind === 'opening') {
        this.dragState = { kind: 'opening', id: hit.id, wall: hit.wall, moved: false };
      } else if (hit.kind === 'floor') {
        this.dragState = {
          kind: 'floor',
          id: hit.id,
          offsetX: world.x - hit.floor.x,
          offsetZ: world.z - hit.floor.z,
          moved: false,
        };
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const pos = this.getEventScreenPos(e);
      const world = this.screenToWorld(pos.x, pos.y);
      this.pointerWorld = world;

      if (this.isPanning && this.panStart) {
        this.camX = this.panStart.camX - (pos.x - this.panStart.sx) / this.zoom;
        this.camZ = this.panStart.camZ - (pos.y - this.panStart.sy) / this.zoom;
        this.render();
        return;
      }

      if (!this.dragState) {
        if (this.store.ui.tool === 'place') {
          this.render();
        }
        return;
      }

      if (this.dragState.kind === 'wall_draw') {
        const end = this.snapEndpoint(world.x, world.z);
        // Shift locks to horizontal/vertical/45deg
        if (e.shiftKey) {
          const dx = end.x - this.dragState.x1;
          const dz = end.z - this.dragState.z1;
          if (Math.abs(dx) > Math.abs(dz)) {
            this.dragState.x2 = end.x;
            this.dragState.z2 = this.dragState.z1;
          } else {
            this.dragState.x2 = this.dragState.x1;
            this.dragState.z2 = end.z;
          }
        } else {
          this.dragState.x2 = end.x;
          this.dragState.z2 = end.z;
        }
        this.render();
      } else if (this.dragState.kind === 'floor_draw') {
        this.dragState.x2 = this.store.snap(world.x);
        this.dragState.z2 = this.store.snap(world.z);
        this.render();
      } else if (this.dragState.kind === 'item') {
        const nx = this.store.snap(world.x - this.dragState.offsetX);
        const nz = this.store.snap(world.z - this.dragState.offsetZ);
        this.dragState.moved = true;
        this.store.updateObject('item', this.dragState.id, { x: nx, z: nz }, false);
      } else if (this.dragState.kind === 'rotate') {
        const item = this.store.plan.items.find((i) => i.id === this.dragState.id);
        if (item) {
          let angle = Math.atan2(world.x - item.x, -(world.z - item.z));
          if (!e.shiftKey) {
            const step = Math.PI / 12; // 15 deg snap
            angle = Math.round(angle / step) * step;
          }
          this.dragState.moved = true;
          this.store.updateObject('item', item.id, { rotation: angle }, false);
        }
      } else if (this.dragState.kind === 'opening') {
        const hit = this.store.findNearestWall(world.x, world.z, 2.5);
        if (hit) {
          this.dragState.moved = true;
          this.store.updateObject('opening', this.dragState.id, { wallId: hit.wall.id, t: hit.t }, false);
        }
      } else if (this.dragState.kind === 'floor') {
        const nx = this.store.snap(world.x - this.dragState.offsetX);
        const nz = this.store.snap(world.z - this.dragState.offsetZ);
        this.dragState.moved = true;
        this.store.updateObject('floor', this.dragState.id, { x: nx, z: nz }, false);
      }
    });

    const finishPointer = () => {
      if (this.isPanning) {
        this.isPanning = false;
        this.panStart = null;
        this.canvas.style.cursor = '';
      }

      if (this.dragState) {
        if (this.dragState.kind === 'wall_draw') {
          this.store.addWall(this.dragState.x1, this.dragState.z1, this.dragState.x2, this.dragState.z2);
        } else if (this.dragState.kind === 'floor_draw') {
          this.store.addFloor(
            this.dragState.x1,
            this.dragState.z1,
            this.dragState.x2 - this.dragState.x1,
            this.dragState.z2 - this.dragState.z1
          );
        } else if (this.dragState.moved) {
          this.store.pushHistory();
        }
        this.dragState = null;
        this.render();
      }
    };

    this.canvas.addEventListener('pointerup', finishPointer);
    this.canvas.addEventListener('pointercancel', finishPointer);

    // HTML5 Drag & Drop from Catalog Sidebar directly onto 2D Plan!
    this.canvas.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      const type = window.__dragCatalogType;
      if (!type) return;
      const pos = this.getEventScreenPos(e);
      const world = this.screenToWorld(pos.x, pos.y);
      this.dropPreview = { type, x: this.store.snap(world.x), z: this.store.snap(world.z) };
      this.render();
    });

    this.canvas.addEventListener('dragleave', () => {
      this.dropPreview = null;
      this.render();
    });

    this.canvas.addEventListener('drop', (e) => {
      e.preventDefault();
      const type = e.dataTransfer.getData('text/plain') || window.__dragCatalogType;
      this.dropPreview = null;
      if (!type || !CATALOG_MAP[type]) return;
      const pos = this.getEventScreenPos(e);
      const world = this.screenToWorld(pos.x, pos.y);
      const added = this.store.addItem(type, this.store.snap(world.x), this.store.snap(world.z), 0);
      if (!added && CATALOG_MAP[type].isOpening) {
        this.onToast('Drop doors & windows directly onto a wall!', 'warn');
      }
      this.render();
    });
  }

  // ==================== RENDERING ====================

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.width || !this.height) return;

    // 1. Yard grass background
    ctx.fillStyle = '#e9f0e4';
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Architectural Grid
    this.drawGrid(ctx);

    // 3. Floors / Zones
    for (const f of this.store.plan.floors) {
      this.drawFloor(ctx, f);
    }

    // 4. Items (rugs first, then indoor/outdoor furniture & plants, trees slightly transparent canopy so plan stays legible)
    const orderedItems = [...this.store.plan.items].sort((a, b) => {
      const weight = (t) => (t === 'rug' || t === 'pool' ? 0 : t.includes('tree') ? 2 : 1);
      return weight(a.type) - weight(b.type);
    });
    for (const item of orderedItems) {
      this.drawItem(ctx, item);
    }

    // 5. Walls
    for (const wall of this.store.plan.walls) {
      this.drawWall(ctx, wall);
    }

    // 6. Openings (Doors & Windows)
    for (const opening of this.store.plan.openings) {
      this.drawOpening(ctx, opening);
    }

    // 7. Wall / Floor draw live preview
    if (this.dragState?.kind === 'wall_draw') {
      this.drawWallPreview(ctx, this.dragState);
    } else if (this.dragState?.kind === 'floor_draw') {
      this.drawFloorPreview(ctx, this.dragState);
    }

    // 8. Drag-and-drop or Place-tool ghost preview
    const ghost = this.dropPreview || (this.store.ui.tool === 'place' && this.store.ui.placeType
      ? { type: this.store.ui.placeType, x: this.store.snap(this.pointerWorld.x), z: this.store.snap(this.pointerWorld.z) }
      : null);
    if (ghost) {
      this.drawGhost(ctx, ghost);
    }

    // 9. Overall House Exterior Dimension Lines (Length × Width)
    this.drawHouseDimensions(ctx);

    // 10. Walk-in tour camera indicator on 2D plan
    if (this.walkCamera) {
      this.drawWalkIndicator(ctx, this.walkCamera);
    }

    // 11. Scale bar
    this.drawScaleBar(ctx);
  }

  drawHouseDimensions(ctx) {
    const m = this.store.getHouseMetrics();
    if (!m.hasWalls || m.lengthM < 0.5) return;

    const topL = this.worldToScreen(m.minX, m.minZ);
    const topR = this.worldToScreen(m.maxX, m.minZ);
    const botL = this.worldToScreen(m.minX, m.maxZ);
    const offset = 28;

    ctx.save();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;

    // Top overall House Length line
    const ty = topL.y - offset;
    ctx.beginPath();
    ctx.moveTo(topL.x, topL.y - 6);
    ctx.lineTo(topL.x, ty - 5);
    ctx.moveTo(topR.x, topR.y - 6);
    ctx.lineTo(topR.x, ty - 5);
    ctx.moveTo(topL.x, ty);
    ctx.lineTo(topR.x, ty);
    ctx.stroke();
    this.drawPillLabel(ctx, (topL.x + topR.x) / 2, ty, `Length: ${this.store.formatLength(m.lengthM)}`, '#0f172a');

    // Left overall House Width line
    const lx = topL.x - offset;
    ctx.beginPath();
    ctx.moveTo(topL.x - 6, topL.y);
    ctx.lineTo(lx - 5, topL.y);
    ctx.moveTo(botL.x - 6, botL.y);
    ctx.lineTo(lx - 5, botL.y);
    ctx.moveTo(lx, topL.y);
    ctx.lineTo(lx, botL.y);
    ctx.stroke();

    ctx.save();
    ctx.translate(lx, (topL.y + botL.y) / 2);
    ctx.rotate(-Math.PI / 2);
    this.drawPillLabel(ctx, 0, 0, `Width: ${this.store.formatLength(m.widthM)}`, '#0f172a');
    ctx.restore();

    ctx.restore();
  }

  drawGrid(ctx) {
    const step = 1.0; // 1 meter major grid
    const subStep = 0.25;
    const tl = this.screenToWorld(0, 0);
    const br = this.screenToWorld(this.width, this.height);

    // Sub-grid when zoomed in
    if (this.zoom >= 28) {
      ctx.strokeStyle = 'rgba(71, 95, 76, 0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = Math.floor(tl.x / subStep) * subStep; x <= br.x; x += subStep) {
        const sx = this.worldToScreen(x, 0).x;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, this.height);
      }
      for (let z = Math.floor(tl.z / subStep) * subStep; z <= br.z; z += subStep) {
        const sy = this.worldToScreen(0, z).y;
        ctx.moveTo(0, sy);
        ctx.lineTo(this.width, sy);
      }
      ctx.stroke();
    }

    // Major 1m grid
    ctx.strokeStyle = 'rgba(54, 79, 60, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.floor(tl.x); x <= br.x; x += step) {
      const sx = this.worldToScreen(x, 0).x;
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, this.height);
    }
    for (let z = Math.floor(tl.z); z <= br.z; z += step) {
      const sy = this.worldToScreen(0, z).y;
      ctx.moveTo(0, sy);
      ctx.lineTo(this.width, sy);
    }
    ctx.stroke();
  }

  drawFloor(ctx, f) {
    const p1 = this.worldToScreen(f.x, f.z);
    const w = f.w * this.zoom;
    const h = f.d * this.zoom;
    const mat = FLOOR_MAT_MAP[f.material] || FLOOR_MATERIALS[0];
    const isSel = this.store.ui.selection?.kind === 'floor' && this.store.ui.selection.id === f.id;

    ctx.save();
    ctx.fillStyle = f.color || mat.planColor;
    ctx.fillRect(p1.x, p1.y, w, h);

    // Subtle material hatching
    ctx.beginPath();
    ctx.rect(p1.x, p1.y, w, h);
    ctx.clip();

    if (f.material === 'wood' || f.material === 'deck') {
      ctx.strokeStyle = 'rgba(110, 72, 40, 0.12)';
      ctx.lineWidth = 1;
      const plank = 0.25 * this.zoom;
      for (let y = p1.y; y < p1.y + h; y += plank) {
        ctx.beginPath();
        ctx.moveTo(p1.x, y);
        ctx.lineTo(p1.x + w, y);
        ctx.stroke();
      }
    } else if (f.material === 'tile' || f.material === 'stone') {
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.12)';
      ctx.lineWidth = 1;
      const tile = 0.5 * this.zoom;
      for (let x = p1.x; x < p1.x + w; x += tile) {
        ctx.beginPath();
        ctx.moveTo(x, p1.y);
        ctx.lineTo(x, p1.y + h);
        ctx.stroke();
      }
      for (let y = p1.y; y < p1.y + h; y += tile) {
        ctx.beginPath();
        ctx.moveTo(p1.x, y);
        ctx.lineTo(p1.x + w, y);
        ctx.stroke();
      }
    }
    ctx.restore();

    ctx.strokeStyle = isSel ? '#2563eb' : 'rgba(100, 116, 139, 0.35)';
    ctx.lineWidth = isSel ? 2.5 : 1;
    ctx.strokeRect(p1.x, p1.y, w, h);

    if (f.label && this.zoom > 18) {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.62)';
      ctx.font = `700 ${Math.min(12.5, Math.max(9, this.zoom * 0.28))}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.label.toUpperCase(), p1.x + w / 2, p1.y + h / 2 - 6);
      if (this.zoom > 22 && w > 64 && h > 42) {
        ctx.fillStyle = 'rgba(51, 65, 85, 0.52)';
        ctx.font = `600 ${Math.min(10, Math.max(8, this.zoom * 0.22))}px Inter, system-ui, sans-serif`;
        ctx.fillText(
          `${this.store.formatLength(f.w)} × ${this.store.formatLength(f.d)} • ${this.store.formatArea(f.w * f.d)}`,
          p1.x + w / 2,
          p1.y + h / 2 + 8
        );
      }
    }
  }

  drawWall(ctx, wall) {
    const p1 = this.worldToScreen(wall.x1, wall.z1);
    const p2 = this.worldToScreen(wall.x2, wall.z2);
    const isSel = this.store.ui.selection?.kind === 'wall' && this.store.ui.selection.id === wall.id;
    const thickPx = Math.max(4, (wall.thickness || 0.18) * this.zoom);

    ctx.save();
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = isSel ? '#2563eb' : '#1e293b';
    ctx.lineWidth = thickPx + 2;
    ctx.stroke();

    ctx.strokeStyle = isSel ? '#93c5fd' : '#475569';
    ctx.lineWidth = Math.max(2, thickPx - 2);
    ctx.stroke();

    // Dimension label on selected wall
    if (isSel) {
      const len = Math.hypot(wall.x2 - wall.x1, wall.z2 - wall.z1);
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      this.drawPillLabel(ctx, mx, my - 16, this.store.formatLength(len), '#2563eb');
    }
    ctx.restore();
  }

  drawOpening(ctx, opening) {
    const wall = this.store.plan.walls.find((w) => w.id === opening.wallId);
    if (!wall) return;
    const def = CATALOG_MAP[opening.type];
    const angle = Math.atan2(wall.z2 - wall.z1, wall.x2 - wall.x1);
    const cx = wall.x1 + (wall.x2 - wall.x1) * opening.t;
    const cz = wall.z1 + (wall.z2 - wall.z1) * opening.t;
    const center = this.worldToScreen(cx, cz);
    const wPx = opening.width * this.zoom;
    const tPx = Math.max(6, (wall.thickness || 0.18) * this.zoom + 3);
    const isSel = this.store.ui.selection?.kind === 'opening' && this.store.ui.selection.id === opening.id;

    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.rotate(angle);

    // Clear wall gap
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-wPx / 2, -tPx / 2, wPx, tPx);

    if (def?.openingKind === 'window') {
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(-wPx / 2, -tPx / 2 + 1, wPx, tPx - 2);
      ctx.strokeStyle = isSel ? '#2563eb' : '#0284c7';
      ctx.lineWidth = isSel ? 2.5 : 1.5;
      ctx.strokeRect(-wPx / 2, -tPx / 2 + 1, wPx, tPx - 2);
      ctx.beginPath();
      ctx.moveTo(-wPx / 2, 0);
      ctx.lineTo(wPx / 2, 0);
      ctx.stroke();
    } else if (def?.openingKind === 'garage_door') {
      ctx.fillStyle = opening.garageOpen === false ? (opening.color || '#cbd5e1') : '#f1f5f9';
      ctx.fillRect(-wPx / 2, -tPx / 2, wPx, tPx);
      ctx.strokeStyle = isSel ? '#2563eb' : '#334155';
      ctx.lineWidth = 2;
      ctx.setLineDash(opening.garageOpen === false ? [] : [5, 4]);
      ctx.strokeRect(-wPx / 2, -tPx / 2, wPx, tPx);
      ctx.setLineDash([]);
    } else if (def?.openingKind === 'sliding_door') {
      ctx.strokeStyle = isSel ? '#2563eb' : '#0ea5e9';
      ctx.lineWidth = 2;
      ctx.strokeRect(-wPx / 2, -tPx / 2, wPx, tPx);
      ctx.beginPath();
      ctx.moveTo(-wPx / 2 + 2, -2);
      ctx.lineTo(wPx * 0.08, -2);
      ctx.moveTo(-wPx * 0.08, 2);
      ctx.lineTo(wPx / 2 - 2, 2);
      ctx.stroke();
    } else {
      // Architectural swing door arc
      ctx.strokeStyle = isSel ? '#2563eb' : '#92400e';
      ctx.lineWidth = isSel ? 2.5 : 2;
      ctx.beginPath();
      ctx.moveTo(-wPx / 2, 0);
      ctx.lineTo(-wPx / 2, wPx);
      ctx.stroke();

      ctx.strokeStyle = isSel ? 'rgba(37, 99, 235, 0.55)' : 'rgba(146, 64, 14, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(-wPx / 2, 0, wPx, 0, Math.PI / 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  drawItem(ctx, item, alpha = 1) {
    const def = CATALOG_MAP[item.type];
    if (!def) return;
    const s = item.scale || 1;
    const pos = this.worldToScreen(item.x, item.z);
    const w = def.width * s * this.zoom;
    const d = def.depth * s * this.zoom;
    const isSel = alpha === 1 && this.store.ui.selection?.kind === 'item' && this.store.ui.selection.id === item.id;
    const baseColor = item.color || def.color;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pos.x, pos.y);
    ctx.rotate(item.rotation || 0);

    // Custom architectural 2D symbols per item type
    if (item.type === 'stove') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 3, baseColor, '#334155');
      // 4 stove burners with lit flame glow!
      const isLit = item.stoveFlame !== 'off';
      const bx = w * 0.23;
      const bz = d * 0.22;
      const r = Math.min(w, d) * 0.14;
      for (const [cx, cy] of [[-bx, -bz], [bx, -bz], [-bx, bz], [bx, bz]]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = '#1e293b';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
        ctx.strokeStyle = isLit ? '#38bdf8' : '#64748b';
        ctx.lineWidth = isLit ? 1.8 : 1;
        ctx.stroke();
        if (isLit) {
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.32, 0, Math.PI * 2);
          ctx.fillStyle = '#fb923c';
          ctx.fill();
        }
      }
      // Front oven handle
      ctx.fillStyle = '#475569';
      ctx.fillRect(-w * 0.36, d / 2 - 3, w * 0.72, 2.5);
    } else if (item.type === 'washer' || item.type === 'dryer' || item.type === 'laundry_tower') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 4, baseColor, '#475569');
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w, d) * 0.32, 0, Math.PI * 2);
      ctx.fillStyle = item.type === 'dryer' ? '#fde68a' : '#bfdbfe';
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Control panel strip at back
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-w * 0.42, -d / 2 + 2, w * 0.84, Math.max(3, d * 0.12));
    } else if (item.type === 'kitchen_sink' || item.type === 'laundry_sink' || item.type === 'vanity') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 3, baseColor, '#475569');
      this.roundRect(ctx, -w * 0.34, -d * 0.3, w * 0.68, d * 0.6, 4, '#cbd5e1', '#64748b');
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, w * 0.05), 0, Math.PI * 2);
      ctx.fillStyle = '#334155';
      ctx.fill();
    } else if (item.type === 'fridge') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 3, baseColor, '#334155');
      ctx.beginPath();
      ctx.moveTo(0, -d / 2);
      ctx.lineTo(0, d / 2);
      ctx.strokeStyle = '#64748b';
      ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.fillRect(-w * 0.14, d / 2 - 2.5, w * 0.08, 3);
      ctx.fillRect(w * 0.06, d / 2 - 2.5, w * 0.08, 3);
    } else if (item.type === 'queen_bed') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 4, '#f8fafc', '#475569');
      // Duvet
      this.roundRect(ctx, -w / 2 + 2, -d * 0.05, w - 4, d * 0.52, 3, baseColor, 'rgba(0,0,0,0.15)');
      // Two pillows
      this.roundRect(ctx, -w * 0.42, -d * 0.42, w * 0.38, d * 0.22, 4, '#ffffff', '#94a3b8');
      this.roundRect(ctx, w * 0.04, -d * 0.42, w * 0.38, d * 0.22, 4, '#ffffff', '#94a3b8');
    } else if (item.type === 'sofa' || item.type === 'armchair') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 6, baseColor, '#1e293b');
      // Backrest
      this.roundRect(ctx, -w / 2 + 2, -d / 2 + 2, w - 4, d * 0.26, 4, 'rgba(0,0,0,0.18)', 'transparent');
    } else if (item.type === 'sectional') {
      ctx.fillStyle = baseColor;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-w / 2, -d / 2);
      ctx.lineTo(w / 2, -d / 2);
      ctx.lineTo(w / 2, d / 2);
      ctx.lineTo(w * 0.05, d / 2);
      ctx.lineTo(w * 0.05, -d * 0.02);
      ctx.lineTo(-w / 2, -d * 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (item.type === 'bathtub') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 6, '#f8fafc', '#475569');
      this.roundRect(ctx, -w * 0.42, -d * 0.38, w * 0.84, d * 0.76, 12, '#e0f2fe', '#94a3b8');
    } else if (item.type === 'toilet') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d * 0.35, 3, '#f8fafc', '#475569');
      ctx.beginPath();
      ctx.ellipse(0, d * 0.14, w * 0.44, d * 0.34, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (item.type === 'pool') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 8, '#e2e8f0', '#64748b');
      this.roundRect(ctx, -w * 0.44, -d * 0.42, w * 0.88, d * 0.84, 6, '#38bdf8', '#0284c7');
      // Water ripple lines
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.2;
      for (let ry = -d * 0.2; ry <= d * 0.25; ry += d * 0.2) {
        ctx.beginPath();
        ctx.moveTo(-w * 0.32, ry);
        ctx.quadraticCurveTo(0, ry - 4, w * 0.32, ry);
        ctx.stroke();
      }
    } else if (
      item.type.includes('tree') ||
      item.type === 'monstera' ||
      item.type === 'fiddle_fig' ||
      item.type === 'snake_plant' ||
      item.type === 'indoor_palm' ||
      item.type === 'outdoor_bush' ||
      item.type === 'outdoor_agave'
    ) {
      const r = Math.min(w, d) / 2;
      const isTree = item.type.includes('tree');
      ctx.fillStyle = isTree ? `${baseColor}bb` : baseColor;
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 1.3;
      // Scalloped botanical foliage canopy
      const lobes = item.type.includes('palm') || item.type === 'outdoor_agave' ? 7 : 9;
      ctx.beginPath();
      for (let i = 0; i <= lobes * 2; i++) {
        const a = (i / (lobes * 2)) * Math.PI * 2;
        const rad = i % 2 === 0 ? r : r * (item.type.includes('palm') ? 0.55 : 0.82);
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Trunk / pot center dot
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2.5, r * 0.22), 0, Math.PI * 2);
      ctx.fillStyle = def.accent;
      ctx.fill();
    } else if (item.type === 'patio_set') {
      const r = Math.min(w, d) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fillStyle = `${baseColor}cc`;
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Umbrella spokes
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.stroke();
      }
    } else if (item.type === 'treadmill') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 4, baseColor, '#0f172a');
      this.roundRect(ctx, -w * 0.36, -d * 0.32, w * 0.72, d * 0.76, 2, '#111827', item.accentColor || def.accent);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-w * 0.32, -d * 0.44, w * 0.64, d * 0.10);
    } else if (item.type === 'bench_press') {
      this.roundRect(ctx, -w * 0.16, -d * 0.35, w * 0.32, d * 0.78, 3, '#111827', '#475569');
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-w * 0.48, -d * 0.25, w * 0.96, 3);
      ctx.fillStyle = item.accentColor || def.accent;
      ctx.fillRect(-w * 0.48, -d * 0.36, w * 0.10, d * 0.24);
      ctx.fillRect(w * 0.38, -d * 0.36, w * 0.10, d * 0.24);
    } else if (item.type === 'yoga_mat') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 4, baseColor, '#334155');
      ctx.beginPath();
      ctx.arc(0, d * 0.2, Math.min(w, d) * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = item.accentColor || def.accent;
      ctx.fill();
    } else if (item.type === 'car' || item.type === 'suv') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 8, baseColor, '#0f172a');
      // Windshield & rear window
      this.roundRect(ctx, -w * 0.38, -d * 0.28, w * 0.76, d * 0.50, 4, '#1e293b', '#475569');
      // Headlights at +Z
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-w * 0.40, d / 2 - 4, w * 0.22, 3);
      ctx.fillRect(w * 0.18, d / 2 - 4, w * 0.22, 3);
    } else if (item.type === 'bicycle') {
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -d * 0.44);
      ctx.lineTo(0, d * 0.44);
      ctx.moveTo(-w * 0.45, d * 0.24);
      ctx.lineTo(w * 0.45, d * 0.24);
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-3, -d * 0.48, 6, d * 0.28);
      ctx.fillRect(-3, d * 0.20, 6, d * 0.28);
    } else if (item.type === 'ac_indoor' || item.type === 'ac_outdoor') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 3, baseColor, '#0284c7');
      if (item.type === 'ac_outdoor') {
        ctx.beginPath();
        ctx.arc(-w * 0.12, 0, Math.min(w, d) * 0.34, 0, Math.PI * 2);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-w * 0.38, d * 0.15, w * 0.76, Math.max(2, d * 0.2));
      }
    } else if (item.type === 'wardrobe' || item.type === 'clothes_rack') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 3, baseColor, '#334155');
      const cols = ['#ef4444', '#3b82f6', '#f59e0b', '#10b981', '#ec4899'];
      const stripeW = (w * 0.76) / cols.length;
      cols.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.fillRect(-w * 0.38 + idx * stripeW, -d * 0.28, stripeW - 1.5, d * 0.56);
      });
    } else if (item.type === 'kids_playmat') {
      const cols = [baseColor, item.accentColor || def.accent, '#f472b6', '#4ade80'];
      ctx.fillStyle = cols[0]; ctx.fillRect(-w / 2, -d / 2, w / 2, d / 2);
      ctx.fillStyle = cols[1]; ctx.fillRect(0, -d / 2, w / 2, d / 2);
      ctx.fillStyle = cols[2]; ctx.fillRect(-w / 2, 0, w / 2, d / 2);
      ctx.fillStyle = cols[3]; ctx.fillRect(0, 0, w / 2, d / 2);
      ctx.strokeStyle = '#334155';
      ctx.strokeRect(-w / 2, -d / 2, w, d);
    } else if (item.type === 'rug') {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 2, `${baseColor}cc`, def.accent);
      ctx.strokeStyle = `${def.accent}66`;
      ctx.strokeRect(-w / 2 + 5, -d / 2 + 5, w - 10, d - 10);
    } else {
      this.roundRect(ctx, -w / 2, -d / 2, w, d, 4, baseColor, '#334155');
      // Subtle front indicator
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.fillRect(-w * 0.25, d / 2 - 2.5, w * 0.5, 2);
    }

    // Label when zoomed in enough
    if (this.zoom >= 30 && Math.max(w, d) > 26 && item.type !== 'rug') {
      ctx.rotate(-(item.rotation || 0));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.font = '600 9px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const shortName = def.name.length > 14 ? def.name.split(' ')[0] : def.name;
      ctx.fillText(shortName, 0, 0);
      ctx.rotate(item.rotation || 0);
    }

    // Selection bounding box & Rotate Handle
    if (isSel) {
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(-w / 2 - 4, -d / 2 - 4, w + 8, d + 8);
      ctx.setLineDash([]);

      // Rotate handle stem + knob
      const handleY = -d / 2 - 0.55 * this.zoom;
      ctx.beginPath();
      ctx.moveTo(0, -d / 2 - 4);
      ctx.lineTo(0, handleY);
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, handleY, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#2563eb';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }

  drawWallPreview(ctx, state) {
    const p1 = this.worldToScreen(state.x1, state.z1);
    const p2 = this.worldToScreen(state.x2, state.z2);
    const len = Math.hypot(state.x2 - state.x1, state.z2 - state.z1);
    ctx.save();
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = Math.max(5, 0.18 * this.zoom);
    ctx.lineCap = 'square';
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.setLineDash([]);

    this.drawPillLabel(ctx, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 18, this.store.formatLength(len), '#2563eb');
    ctx.restore();
  }

  drawFloorPreview(ctx, state) {
    const p1 = this.worldToScreen(state.x1, state.z1);
    const p2 = this.worldToScreen(state.x2, state.z2);
    const w = Math.abs(state.x2 - state.x1);
    const d = Math.abs(state.z2 - state.z1);
    ctx.save();
    ctx.fillStyle = 'rgba(37, 99, 235, 0.15)';
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.fillRect(Math.min(p1.x, p2.x), Math.min(p1.y, p2.y), Math.abs(p2.x - p1.x), Math.abs(p2.y - p1.y));
    ctx.strokeRect(Math.min(p1.x, p2.x), Math.min(p1.y, p2.y), Math.abs(p2.x - p1.x), Math.abs(p2.y - p1.y));
    ctx.setLineDash([]);
    this.drawPillLabel(
      ctx,
      (p1.x + p2.x) / 2,
      (p1.y + p2.y) / 2,
      `${this.store.formatLength(w)} × ${this.store.formatLength(d)}`,
      '#2563eb'
    );
    ctx.restore();
  }

  drawGhost(ctx, ghost) {
    const def = CATALOG_MAP[ghost.type];
    if (!def) return;
    if (def.isOpening) {
      const hit = this.store.findNearestWall(ghost.x, ghost.z, 3.0);
      const pos = hit ? this.worldToScreen(hit.px, hit.pz) : this.worldToScreen(ghost.x, ghost.z);
      ctx.save();
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 12, 0, Math.PI * 2);
      ctx.fillStyle = hit ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)';
      ctx.fill();
      ctx.strokeStyle = hit ? '#059669' : '#dc2626';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      return;
    }
    this.drawItem(ctx, { id: '__ghost', type: ghost.type, x: ghost.x, z: ghost.z, rotation: 0, scale: 1 }, 0.55);
  }

  drawWalkIndicator(ctx, cam) {
    const pos = this.worldToScreen(cam.x, cam.z);
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(-cam.yaw);
    // Vision cone
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 28, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55);
    ctx.closePath();
    ctx.fillStyle = 'rgba(249, 115, 22, 0.28)';
    ctx.fill();

    // Person dot
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#f97316';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  drawScaleBar(ctx) {
    const meters = this.zoom > 55 ? 1 : this.zoom > 25 ? 2 : 5;
    const px = meters * this.zoom;
    const x = 16;
    const y = this.height - 18;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(x - 6, y - 20, px + 12, 26);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x, y);
    ctx.lineTo(x + px, y);
    ctx.lineTo(x + px, y - 4);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.store.formatLength(meters), x + px / 2, y - 8);
    ctx.restore();
  }

  drawPillLabel(ctx, x, y, text, bg) {
    ctx.save();
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 10, w, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  roundRect(ctx, x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    if (fill && fill !== 'transparent') {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke && stroke !== 'transparent') {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
}

