import { CATALOG, CATALOG_MAP, CATEGORIES, COLOR_SWATCHES, FLOOR_MATERIALS } from '../data/catalog.js';

function renderSwatchGrid(idPrefix, activeColor) {
  return `
    <div class="swatch-grid" data-swatch-group="${idPrefix}">
      ${COLOR_SWATCHES.map(
        (hex) =>
          `<button class="swatch-btn ${activeColor?.toLowerCase() === hex.toLowerCase() ? 'active' : ''}" data-color="${hex}" style="background:${hex}" title="${hex}"></button>`
      ).join('')}
    </div>
  `;
}

export class AppUI {
  constructor(store, canvas2D, scene3D) {
    this.store = store;
    this.canvas2D = canvas2D;
    this.scene3D = scene3D;

    this.activeCategory = 'all';
    this.searchQuery = '';

    this.cacheEls();
    this.populateStaticControls();
    this.bindEvents();
    this.renderCategories();
    this.renderCatalog();
    this.syncUI();

    this.store.subscribe((changeType) => this.syncUI(changeType));
  }

  cacheEls() {
    this.viewModeGroup = document.getElementById('viewModeGroup');
    this.toolGroup = document.getElementById('toolGroup');
    this.floorMaterialSelect = document.getElementById('floorMaterialSelect');
    this.timeOfDaySelect = document.getElementById('timeOfDaySelect');
    this.btnSnow = document.getElementById('btnSnow');
    this.btnHouseSize = document.getElementById('btnHouseSize');
    this.houseSizeModal = document.getElementById('houseSizeModal');
    this.houseSizeModalBody = document.getElementById('houseSizeModalBody');
    this.btnCloseHouseModal = document.getElementById('btnCloseHouseModal');
    this.btnMyDesigns = document.getElementById('btnMyDesigns');
    this.designsModal = document.getElementById('designsModal');
    this.designsModalBody = document.getElementById('designsModalBody');
    this.btnCloseDesignsModal = document.getElementById('btnCloseDesignsModal');
    this.presetSelect = document.getElementById('presetSelect');
    this.btnUndo = document.getElementById('btnUndo');
    this.btnRedo = document.getElementById('btnRedo');
    this.btnSnap = document.getElementById('btnSnap');
    this.btnUnits = document.getElementById('btnUnits');
    this.btnRoof = document.getElementById('btnRoof');
    this.btnExportPNG = document.getElementById('btnExportPNG');
    this.btnSaveJSON = document.getElementById('btnSaveJSON');
    this.btnLoadJSON = document.getElementById('btnLoadJSON');
    this.fileImportInput = document.getElementById('fileImportInput');

    this.catalogSidebar = document.getElementById('catalogSidebar');
    this.inspectorSidebar = document.getElementById('inspectorSidebar');
    this.catalogSearch = document.getElementById('catalogSearch');
    this.categoryPills = document.getElementById('categoryPills');
    this.catalogGrid = document.getElementById('catalogGrid');

    this.viewportArea = document.getElementById('viewportArea');
    this.pane3DTag = document.getElementById('pane3DTag');
    this.orbitPresets = document.getElementById('orbitPresets');
    this.toolBanner = document.getElementById('toolBanner');
    this.btnZoomIn = document.getElementById('btnZoomIn');
    this.btnZoomOut = document.getElementById('btnZoomOut');
    this.btnReset2D = document.getElementById('btnReset2D');

    this.walkHud = document.getElementById('walkHud');
    this.walkRoomJumps = document.getElementById('walkRoomJumps');
    this.btnAutoTour = document.getElementById('btnAutoTour');
    this.btnExitWalk = document.getElementById('btnExitWalk');

    this.inspectorBody = document.getElementById('inspectorBody');
    this.inspectorKindBadge = document.getElementById('inspectorKindBadge');
    this.toastContainer = document.getElementById('toastContainer');
  }

  populateStaticControls() {
    this.floorMaterialSelect.innerHTML = FLOOR_MATERIALS.map(
      (m) => `<option value="${m.id}">${m.name}</option>`
    ).join('');
  }

  showToast(message, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    this.toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2600);
  }

  bindEvents() {
    this.viewModeGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-view]');
      if (!btn) return;
      const mode = btn.dataset.view;
      this.store.setUI({ viewMode: mode, autoTour: false });
      if (mode === 'walk') {
        this.showToast('3D Walk-in Tour — Use WASD/Arrows to walk, drag to look around!');
      }
    });

    this.orbitPresets?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cam]');
      if (!btn) return;
      this.scene3D.setOrbitPreset(btn.dataset.cam);
    });

    this.toolGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tool]');
      if (!btn) return;
      this.store.setUI({ tool: btn.dataset.tool, placeType: null });
    });

    this.floorMaterialSelect.addEventListener('change', () => {
      this.store.setUI({ floorMaterial: this.floorMaterialSelect.value });
    });

    this.btnUndo.addEventListener('click', () => this.store.undo());
    this.btnRedo.addEventListener('click', () => this.store.redo());
    this.btnSnap.addEventListener('click', () => {
      this.store.setUI({ snapToGrid: !this.store.ui.snapToGrid });
    });
    this.btnUnits.addEventListener('click', () => {
      this.store.setUI({ units: this.store.ui.units === 'ft' ? 'm' : 'ft' });
      this.renderCatalog();
    });
    this.timeOfDaySelect.addEventListener('change', () => {
      this.store.setUI({ timeOfDay: this.timeOfDaySelect.value });
    });
    this.btnSnow.addEventListener('click', () => {
      const next = this.store.ui.weather === 'snow' ? 'clear' : 'snow';
      this.store.setUI({ weather: next });
      this.showToast(next === 'snow' ? '❄️ Snowfall enabled!' : '☀️ Clear skies enabled!');
    });
    this.btnHouseSize.addEventListener('click', () => this.openHouseSizeModal());
    this.btnCloseHouseModal.addEventListener('click', () => this.houseSizeModal.classList.add('hidden'));
    this.houseSizeModal.addEventListener('click', (e) => {
      if (e.target === this.houseSizeModal) this.houseSizeModal.classList.add('hidden');
    });
    this.btnMyDesigns.addEventListener('click', () => this.openDesignsModal());
    this.btnCloseDesignsModal.addEventListener('click', () => this.designsModal.classList.add('hidden'));
    this.designsModal.addEventListener('click', (e) => {
      if (e.target === this.designsModal) this.designsModal.classList.add('hidden');
    });
    this.btnRoof.addEventListener('click', () => {
      this.store.setUI({ showRoof: !this.store.ui.showRoof });
    });
    this.presetSelect.addEventListener('change', () => {
      this.store.loadPreset(this.presetSelect.value);
      this.canvas2D.resetView();
      this.showToast(`Loaded "${this.store.plan.name}"`);
    });

    this.btnExportPNG.addEventListener('click', () => {
      this.canvas2D.exportPNG();
      this.showToast('Exported 2D Floor Plan PNG');
    });

    this.btnSaveJSON.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(this.store.plan, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(this.store.plan.name || 'home-design').toLowerCase().replace(/\s+/g, '-')}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this.showToast('Saved Home Design JSON');
    });

    this.btnLoadJSON.addEventListener('click', () => this.fileImportInput.click());
    this.fileImportInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        this.store.importPlan(JSON.parse(text));
        this.canvas2D.resetView();
        this.showToast('Imported Home Design successfully!');
      } catch {
        this.showToast('Could not read floor plan JSON file.', 'warn');
      }
      this.fileImportInput.value = '';
    });

    this.btnZoomIn.addEventListener('click', () => this.canvas2D.zoomBy(1.25));
    this.btnZoomOut.addEventListener('click', () => this.canvas2D.zoomBy(0.8));
    this.btnReset2D.addEventListener('click', () => this.canvas2D.resetView());

    this.walkRoomJumps.addEventListener('click', (e) => {
      const btn = e.target.closest('.jump-btn');
      if (!btn) return;
      this.store.setUI({ autoTour: false });
      this.scene3D.teleportWalk(Number(btn.dataset.x), Number(btn.dataset.z), Number(btn.dataset.yaw));
    });

    this.btnAutoTour.addEventListener('click', () => {
      this.store.setUI({ autoTour: !this.store.ui.autoTour });
    });

    this.btnExitWalk.addEventListener('click', () => {
      this.store.setUI({ viewMode: 'split', autoTour: false });
    });

    this.catalogSearch.addEventListener('input', () => {
      this.searchQuery = this.catalogSearch.value.trim().toLowerCase();
      this.renderCatalog();
    });

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;

      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) this.store.redo();
        else this.store.undo();
        return;
      }
      if (meta && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        this.store.duplicateSelected();
        return;
      }

      if (this.store.ui.viewMode === 'walk') {
        if (e.key === 'Escape') {
          this.store.setUI({ viewMode: 'split', autoTour: false });
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (this.store.ui.selection) {
          e.preventDefault();
          this.store.deleteSelected();
        }
      } else if (e.key.toLowerCase() === 'r') {
        this.store.rotateSelected(Math.PI / 4);
      } else if (e.key === 'Escape') {
        this.store.setUI({ tool: 'select', placeType: null });
        this.store.setSelection(null);
      } else if (e.key.toLowerCase() === 'v') {
        this.store.setUI({ tool: 'select', placeType: null });
      } else if (e.key.toLowerCase() === 'w') {
        this.store.setUI({ tool: 'wall', placeType: null });
      } else if (e.key.toLowerCase() === 'f') {
        this.store.setUI({ tool: 'floor', placeType: null });
      }
    });
  }

  renderCategories() {
    this.categoryPills.innerHTML = '';
    for (const cat of CATEGORIES) {
      const btn = document.createElement('button');
      btn.className = `cat-pill ${this.activeCategory === cat.id ? 'active' : ''}`;
      btn.textContent = `${cat.icon} ${cat.label}`;
      btn.addEventListener('click', () => {
        this.activeCategory = cat.id;
        this.renderCategories();
        this.renderCatalog();
      });
      this.categoryPills.appendChild(btn);
    }
  }

  renderCatalog() {
    const q = this.searchQuery;
    const filtered = CATALOG.filter((item) => {
      if (this.activeCategory !== 'all' && item.category !== this.activeCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.tags.some((t) => t.includes(q)) ||
        item.category.includes(q)
      );
    });

    this.catalogGrid.innerHTML = '';
    if (filtered.length === 0) {
      this.catalogGrid.innerHTML = `<div style="grid-column:1/-1;color:var(--text-muted);text-align:center;padding:24px 8px;">No matching items found.</div>`;
      return;
    }

    for (const item of filtered) {
      const card = document.createElement('div');
      card.className = `catalog-card ${
        this.store.ui.tool === 'place' && this.store.ui.placeType === item.type ? 'placing' : ''
      }`;
      card.draggable = true;
      card.innerHTML = `
        <div class="catalog-icon">${item.icon}</div>
        <div class="catalog-name">${item.name}</div>
        <div class="catalog-dim">${this.store.formatLength(item.width)} × ${this.store.formatLength(item.depth)}</div>
      `;

      card.addEventListener('dragstart', (e) => {
        window.__dragCatalogType = item.type;
        e.dataTransfer.setData('text/plain', item.type);
        e.dataTransfer.effectAllowed = 'copy';
      });
      card.addEventListener('dragend', () => {
        window.__dragCatalogType = null;
      });

      card.addEventListener('click', () => {
        const already = this.store.ui.tool === 'place' && this.store.ui.placeType === item.type;
        if (already) {
          this.store.setUI({ tool: 'select', placeType: null });
        } else {
          if (this.store.ui.viewMode === 'walk') {
            this.store.setUI({ viewMode: 'split' });
          }
          this.store.setUI({ tool: 'place', placeType: item.type });
        }
        this.renderCatalog();
      });

      this.catalogGrid.appendChild(card);
    }
  }

  syncUI(changeType = 'all') {
    const ui = this.store.ui;

    if (changeType === 'live') {
      return;
    }

    for (const btn of this.viewModeGroup.querySelectorAll('[data-view]')) {
      btn.classList.toggle('active', btn.dataset.view === ui.viewMode);
    }
    this.viewportArea.className = `viewport-area view-${ui.viewMode}`;

    const isWalk = ui.viewMode === 'walk';
    this.catalogSidebar.classList.toggle('hidden', isWalk);
    this.inspectorSidebar.classList.toggle('hidden', isWalk);
    this.walkHud.classList.toggle('hidden', !isWalk);
    this.pane3DTag.classList.toggle('hidden', isWalk);
    this.orbitPresets?.classList.toggle('hidden', isWalk);

    this.btnAutoTour.classList.toggle('active', ui.autoTour);
    this.btnAutoTour.textContent = ui.autoTour ? '⏸ Pause Auto Tour' : '▶ Auto Guided Tour';

    for (const btn of this.toolGroup.querySelectorAll('[data-tool]')) {
      btn.classList.toggle('active', btn.dataset.tool === ui.tool);
    }
    this.floorMaterialSelect.classList.toggle('hidden', ui.tool !== 'floor');
    this.floorMaterialSelect.value = ui.floorMaterial;

    if (ui.tool === 'wall') {
      this.toolBanner.textContent = 'Click & drag to draw a wall (Hold Shift for straight 90°)';
      this.toolBanner.classList.remove('hidden');
    } else if (ui.tool === 'floor') {
      this.toolBanner.textContent = 'Click & drag to draw a floor, garage, or patio zone';
      this.toolBanner.classList.remove('hidden');
    } else if (ui.tool === 'place' && ui.placeType) {
      const def = CATALOG_MAP[ui.placeType];
      this.toolBanner.textContent = `Click on 2D plan to place ${def?.name || ui.placeType} (Hold Shift for multiple)`;
      this.toolBanner.classList.remove('hidden');
    } else {
      this.toolBanner.classList.add('hidden');
    }

    this.btnUndo.disabled = !this.store.canUndo();
    this.btnRedo.disabled = !this.store.canRedo();
    this.btnSnap.classList.toggle('active', ui.snapToGrid);
    this.btnUnits.textContent = ui.units;
    this.btnRoof.classList.toggle('active', ui.showRoof);
    this.btnSnow.classList.toggle('active', ui.weather === 'snow');
    this.timeOfDaySelect.value = ui.timeOfDay;

    for (const card of this.catalogGrid.querySelectorAll('.catalog-card')) {
      card.classList.remove('placing');
    }
    if (ui.tool === 'place' && ui.placeType) {
      this.renderCatalog();
    }

    requestAnimationFrame(() => {
      this.canvas2D.resize();
      this.scene3D.resize();
    });

    this.renderInspector();
  }

  bindSwatchGroup(groupName, onPick) {
    const el = this.inspectorBody.querySelector(`[data-swatch-group="${groupName}"]`);
    if (!el) return;
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-color]');
      if (!btn) return;
      onPick(btn.dataset.color);
    });
  }

  renderInspector() {
    const sel = this.store.ui.selection;
    const obj = this.store.getSelectedObject();

    if (!sel || !obj) {
      this.inspectorKindBadge.textContent = 'Overview';
      const indoorPlants = this.store.plan.items.filter((i) => CATALOG_MAP[i.type]?.category === 'indoor_plants').length;
      const outdoorPlants = this.store.plan.items.filter((i) => CATALOG_MAP[i.type]?.category === 'outdoor_plants').length;
      const roofCol = this.store.plan.roofColor || '#334155';
      const m = this.store.getHouseMetrics();

      this.inspectorBody.innerHTML = `
        <div class="prop-card">
          <div class="prop-title">🏡 ${this.store.plan.name || 'My Home Design'}</div>
          <div class="stat-grid">
            <div class="stat-box"><div class="stat-val">${this.store.formatLength(m.lengthM)}</div><div class="stat-lbl">House Length</div></div>
            <div class="stat-box"><div class="stat-val">${this.store.formatLength(m.widthM)}</div><div class="stat-lbl">House Width</div></div>
            <div class="stat-box"><div class="stat-val">${this.store.formatArea(m.indoorAreaM2)}</div><div class="stat-lbl">Accommodation Area</div></div>
            <div class="stat-box"><div class="stat-val">${m.beds} Bd • ${m.baths} Ba</div><div class="stat-lbl">Sleeps ~${m.sleepCapacity}</div></div>
            <div class="stat-box"><div class="stat-val">${this.store.formatArea(m.totalBuiltM2)}</div><div class="stat-lbl">Total Built (+Garage)</div></div>
            <div class="stat-box"><div class="stat-val">${indoorPlants + outdoorPlants}</div><div class="stat-lbl">Plants & Trees</div></div>
          </div>
          <button class="btn-secondary" id="btnOpenSizeFromPanel">📐 Customize House Size & Rooms</button>
          <button class="btn-secondary" id="btnOpenDesignsFromPanel">💾 Save Local / Load Templates</button>
          <button class="btn-primary" id="btnStartWalkFromPanel">🚶 Start 3D Walk-in Tour</button>
        </div>

        <div class="prop-card">
          <div class="prop-title">🎨 Color Whole House</div>
          <div style="font-size:11px;color:var(--text-muted);line-height:1.4;">
            Click any <b>item, wall, door, garage door, or floor</b> in 2D or 3D to paint its colors!
          </div>
          <div class="prop-row">
            <label class="prop-label"><span>Paint All Walls</span></label>
            ${renderSwatchGrid('allWalls', null)}
          </div>
          <div class="prop-row prop-row-inline">
            <span class="prop-label">Roof Color</span>
            <input type="color" id="inpRoofColor" value="${roofCol}" style="width:42px;height:26px;border:none;background:none;cursor:pointer;" />
          </div>
        </div>

        <div class="prop-card">
          <div class="prop-title">⚡ Quick Controls</div>
          <ul class="shortcut-list">
            <li><span>Drag from Catalog</span><span class="kbd">Drop 2D/3D</span></li>
            <li><span>Rotate Item</span><span class="kbd">R</span></li>
            <li><span>Duplicate</span><span class="kbd">⌘/Ctrl D</span></li>
            <li><span>Delete Selected</span><span class="kbd">Del</span></li>
            <li><span>Draw Wall / Floor</span><span class="kbd">W / F</span></li>
            <li><span>Undo / Redo</span><span class="kbd">⌘/Ctrl Z</span></li>
          </ul>
        </div>
      `;

      document.getElementById('btnOpenSizeFromPanel')?.addEventListener('click', () => {
        this.openHouseSizeModal();
      });
      document.getElementById('btnOpenDesignsFromPanel')?.addEventListener('click', () => {
        this.openDesignsModal();
      });
      document.getElementById('btnStartWalkFromPanel')?.addEventListener('click', () => {
        this.store.setUI({ viewMode: 'walk', autoTour: false });
      });
      this.bindSwatchGroup('allWalls', (hex) => {
        this.store.setAllWallsColor(hex);
        this.showToast('Updated color on all walls!');
      });
      document.getElementById('inpRoofColor')?.addEventListener('change', (e) => {
        this.store.setRoofColor(e.target.value);
      });
      return;
    }

    if (sel.kind === 'item') {
      const def = CATALOG_MAP[obj.type];
      this.inspectorKindBadge.textContent = 'Item';
      const deg = Math.round((((obj.rotation || 0) * 180) / Math.PI + 360) % 360);
      const scale = Number(obj.scale || 1);
      const color = obj.color || def.color;
      const accentColor = obj.accentColor || def.accent;

      let extraControls = '';
      if (obj.type === 'tv_console') {
        const ch = obj.tvChannel || 'ocean';
        extraControls = `
          <div class="prop-row">
            <label class="prop-label">📺 Live TV Channel</label>
            <select id="inpTvChannel" class="prop-select">
              <option value="ocean" ${ch === 'ocean' ? 'selected' : ''}>🌊 4K Nature Ocean</option>
              <option value="sports" ${ch === 'sports' ? 'selected' : ''}>⚽ Live Soccer Match</option>
              <option value="city" ${ch === 'city' ? 'selected' : ''}>🌆 Neon City Sunset</option>
              <option value="news" ${ch === 'news' ? 'selected' : ''}>📰 Live News & Weather</option>
              <option value="off" ${ch === 'off' ? 'selected' : ''}>⏻ TV Off</option>
            </select>
          </div>
        `;
      } else if (obj.type === 'wardrobe') {
        const isOpen = obj.wardrobeOpen !== false;
        extraControls = `
          <button class="btn-secondary" id="btnToggleWardrobe">
            ${isOpen ? '🚪 Close Wardrobe Doors' : '👔 Open Wardrobe (Show Clothes)'}
          </button>
        `;
      } else if (obj.type === 'stove') {
        const fl = obj.stoveFlame || 'high';
        extraControls = `
          <div class="prop-row">
            <label class="prop-label">🔥 Gas Burner Flames</label>
            <select id="inpStoveFlame" class="prop-select">
              <option value="high" ${fl === 'high' ? 'selected' : ''}>🔥 High Flame (Active)</option>
              <option value="simmer" ${fl === 'simmer' ? 'selected' : ''}>🕯️ Low Simmer Flame</option>
              <option value="off" ${fl === 'off' ? 'selected' : ''}>⏻ Burners Off</option>
            </select>
          </div>
        `;
      }

      this.inspectorBody.innerHTML = `
        <div class="prop-card">
          <div class="prop-title">${def.icon} ${def.name}</div>
          ${extraControls}
          <div class="prop-row">
            <label class="prop-label"><span>Primary Color</span><input type="color" id="inpColor" value="${color}" style="width:36px;height:22px;border:none;background:none;cursor:pointer;" /></label>
            ${renderSwatchGrid('itemPrimary', color)}
          </div>
          <div class="prop-row">
            <label class="prop-label"><span>Accent / Trim Color</span><input type="color" id="inpAccentColor" value="${accentColor}" style="width:36px;height:22px;border:none;background:none;cursor:pointer;" /></label>
            ${renderSwatchGrid('itemAccent', accentColor)}
          </div>
          <div class="prop-row">
            <label class="prop-label"><span>Rotation</span><span>${deg}°</span></label>
            <input type="range" id="inpRot" class="prop-range" min="0" max="355" step="5" value="${deg}" />
            <div class="prop-btn-row">
              <button class="btn-secondary" id="btnRotL">↺ −45°</button>
              <button class="btn-secondary" id="btnRotR">↻ +45°</button>
            </div>
          </div>
          <div class="prop-row">
            <label class="prop-label"><span>Size Scale</span><span>${Math.round(scale * 100)}%</span></label>
            <input type="range" id="inpScale" class="prop-range" min="0.6" max="1.8" step="0.05" value="${scale}" />
          </div>
          <div class="prop-row" style="font-size:11px;color:var(--text-muted);">
            Footprint: ${this.store.formatLength(def.width * scale)} × ${this.store.formatLength(def.depth * scale)}
          </div>
          <div class="prop-btn-row">
            <button class="btn-secondary" id="btnDup">⧉ Duplicate</button>
            <button class="btn-danger" id="btnDel">🗑 Delete</button>
          </div>
        </div>
      `;

      document.getElementById('inpTvChannel')?.addEventListener('change', (e) => {
        this.store.updateObject('item', obj.id, { tvChannel: e.target.value }, true);
      });

      document.getElementById('btnToggleWardrobe')?.addEventListener('click', () => {
        this.store.updateObject('item', obj.id, { wardrobeOpen: obj.wardrobeOpen === false }, true);
      });

      document.getElementById('inpStoveFlame')?.addEventListener('change', (e) => {
        this.store.updateObject('item', obj.id, { stoveFlame: e.target.value }, true);
      });

      const inpRot = document.getElementById('inpRot');
      const rotLbl = inpRot.previousElementSibling.querySelector('span:last-child');
      inpRot.addEventListener('input', () => {
        rotLbl.textContent = `${inpRot.value}°`;
        this.store.updateObject('item', obj.id, { rotation: (Number(inpRot.value) * Math.PI) / 180 }, false);
      });
      inpRot.addEventListener('change', () => this.store.pushHistory());

      document.getElementById('btnRotL').addEventListener('click', () => this.store.rotateSelected(-Math.PI / 4));
      document.getElementById('btnRotR').addEventListener('click', () => this.store.rotateSelected(Math.PI / 4));

      const inpScale = document.getElementById('inpScale');
      const scaleLbl = inpScale.previousElementSibling.querySelector('span:last-child');
      inpScale.addEventListener('input', () => {
        scaleLbl.textContent = `${Math.round(Number(inpScale.value) * 100)}%`;
        this.store.updateObject('item', obj.id, { scale: Number(inpScale.value) }, false);
      });
      inpScale.addEventListener('change', () => this.store.pushHistory());

      document.getElementById('inpColor').addEventListener('change', (e) => {
        this.store.updateObject('item', obj.id, { color: e.target.value }, true);
      });
      document.getElementById('inpAccentColor').addEventListener('change', (e) => {
        this.store.updateObject('item', obj.id, { accentColor: e.target.value }, true);
      });

      this.bindSwatchGroup('itemPrimary', (hex) => {
        this.store.updateObject('item', obj.id, { color: hex }, true);
      });
      this.bindSwatchGroup('itemAccent', (hex) => {
        this.store.updateObject('item', obj.id, { accentColor: hex }, true);
      });

      document.getElementById('btnDup').addEventListener('click', () => this.store.duplicateSelected());
      document.getElementById('btnDel').addEventListener('click', () => this.store.deleteSelected());
    } else if (sel.kind === 'wall') {
      this.inspectorKindBadge.textContent = 'Wall';
      const len = Math.hypot(obj.x2 - obj.x1, obj.z2 - obj.z1);
      const wallCol = obj.color || '#f4f1ea';
      this.inspectorBody.innerHTML = `
        <div class="prop-card">
          <div class="prop-title">🧱 Wall Segment</div>
          <div class="prop-row">
            <label class="prop-label"><span>Length</span><span>${this.store.formatLength(len)}</span></label>
          </div>
          <div class="prop-row">
            <label class="prop-label"><span>Wall Paint Color</span><input type="color" id="inpWallColor" value="${wallCol}" style="width:36px;height:22px;border:none;background:none;cursor:pointer;" /></label>
            ${renderSwatchGrid('wallColor', wallCol)}
          </div>
          <button class="btn-secondary" id="btnApplyAllWalls">🎨 Apply This Color to ALL Walls</button>
          <div class="prop-row">
            <label class="prop-label"><span>Wall Height</span><span>${this.store.formatLength(obj.height || 2.95)}</span></label>
            <input type="range" id="inpWallH" class="prop-range" min="1.2" max="4.5" step="0.1" value="${obj.height || 2.95}" />
          </div>
          <button class="btn-danger" id="btnDel">🗑 Delete Wall</button>
        </div>
      `;
      document.getElementById('inpWallH').addEventListener('change', (e) => {
        this.store.updateObject('wall', obj.id, { height: Number(e.target.value) }, true);
      });
      document.getElementById('inpWallColor').addEventListener('change', (e) => {
        this.store.updateObject('wall', obj.id, { color: e.target.value }, true);
      });
      this.bindSwatchGroup('wallColor', (hex) => {
        this.store.updateObject('wall', obj.id, { color: hex }, true);
      });
      document.getElementById('btnApplyAllWalls').addEventListener('click', () => {
        this.store.setAllWallsColor(obj.color || '#f4f1ea');
        this.showToast('Painted all walls!');
      });
      document.getElementById('btnDel').addEventListener('click', () => this.store.deleteSelected());
    } else if (sel.kind === 'opening') {
      const def = CATALOG_MAP[obj.type];
      this.inspectorKindBadge.textContent = 'Opening';
      const opCol = obj.color || def?.color || '#334155';
      const isGarage = def?.openingKind === 'garage_door';

      this.inspectorBody.innerHTML = `
        <div class="prop-card">
          <div class="prop-title">${def?.icon || '🚪'} ${def?.name || 'Opening'}</div>
          ${
            isGarage
              ? `<button class="btn-primary" id="btnToggleGarage">${obj.garageOpen === false ? '🔓 Open Garage Door' : '🔒 Close Garage Door'}</button>`
              : ''
          }
          <div class="prop-row">
            <label class="prop-label"><span>Door / Frame Color</span><input type="color" id="inpOpColor" value="${opCol}" style="width:36px;height:22px;border:none;background:none;cursor:pointer;" /></label>
            ${renderSwatchGrid('opColor', opCol)}
          </div>
          <div class="prop-row">
            <label class="prop-label"><span>Width</span><span>${this.store.formatLength(obj.width)}</span></label>
            <input type="range" id="inpOpW" class="prop-range" min="0.7" max="4.5" step="0.05" value="${obj.width}" />
          </div>
          <div class="prop-row">
            <label class="prop-label"><span>Height</span><span>${this.store.formatLength(obj.height)}</span></label>
            <input type="range" id="inpOpH" class="prop-range" min="0.6" max="2.8" step="0.05" value="${obj.height}" />
          </div>
          <button class="btn-danger" id="btnDel">🗑 Delete Opening</button>
        </div>
      `;
      document.getElementById('btnToggleGarage')?.addEventListener('click', () => {
        this.store.updateObject('opening', obj.id, { garageOpen: obj.garageOpen === false }, true);
      });
      document.getElementById('inpOpColor').addEventListener('change', (e) => {
        this.store.updateObject('opening', obj.id, { color: e.target.value }, true);
      });
      this.bindSwatchGroup('opColor', (hex) => {
        this.store.updateObject('opening', obj.id, { color: hex }, true);
      });
      document.getElementById('inpOpW').addEventListener('change', (e) => {
        this.store.updateObject('opening', obj.id, { width: Number(e.target.value) }, true);
      });
      document.getElementById('inpOpH').addEventListener('change', (e) => {
        this.store.updateObject('opening', obj.id, { height: Number(e.target.value) }, true);
      });
      document.getElementById('btnDel').addEventListener('click', () => this.store.deleteSelected());
    } else if (sel.kind === 'floor') {
      this.inspectorKindBadge.textContent = 'Floor Zone';
      const flCol = obj.color || '#ffffff';
      this.inspectorBody.innerHTML = `
        <div class="prop-card">
          <div class="prop-title">▦ Floor / Garage / Patio</div>
          <div class="prop-row">
            <label class="prop-label">Room / Zone Label</label>
            <input type="text" id="inpFloorLbl" class="prop-input" value="${obj.label || ''}" />
          </div>
          <div class="prop-row">
            <label class="prop-label">Surface Material</label>
            <select id="inpFloorMat" class="prop-select">
              ${FLOOR_MATERIALS.map(
                (m) => `<option value="${m.id}" ${m.id === obj.material ? 'selected' : ''}>${m.name}</option>`
              ).join('')}
            </select>
          </div>
          <div class="prop-row">
            <label class="prop-label"><span>Custom Color Tint</span><input type="color" id="inpFloorColor" value="${flCol}" style="width:36px;height:22px;border:none;background:none;cursor:pointer;" /></label>
            ${renderSwatchGrid('floorColor', obj.color)}
            ${obj.color ? `<button class="btn-secondary" id="btnResetFloorColor">Reset Original Material Color</button>` : ''}
          </div>
          <div class="prop-row">
            <label class="prop-label"><span>Width</span><span>${this.store.formatLength(obj.w)}</span></label>
            <input type="range" id="inpFloorW" class="prop-range" min="1" max="18" step="0.25" value="${obj.w}" />
          </div>
          <div class="prop-row">
            <label class="prop-label"><span>Depth</span><span>${this.store.formatLength(obj.d)}</span></label>
            <input type="range" id="inpFloorD" class="prop-range" min="1" max="16" step="0.25" value="${obj.d}" />
          </div>
          <div class="prop-btn-row">
            <button class="btn-secondary" id="btnDup">⧉ Duplicate</button>
            <button class="btn-danger" id="btnDel">🗑 Delete</button>
          </div>
        </div>
      `;
      document.getElementById('inpFloorLbl').addEventListener('change', (e) => {
        this.store.updateObject('floor', obj.id, { label: e.target.value }, true);
      });
      document.getElementById('inpFloorMat').addEventListener('change', (e) => {
        this.store.updateObject('floor', obj.id, { material: e.target.value }, true);
      });
      document.getElementById('inpFloorColor').addEventListener('change', (e) => {
        this.store.updateObject('floor', obj.id, { color: e.target.value }, true);
      });
      this.bindSwatchGroup('floorColor', (hex) => {
        this.store.updateObject('floor', obj.id, { color: hex }, true);
      });
      document.getElementById('btnResetFloorColor')?.addEventListener('click', () => {
        this.store.updateObject('floor', obj.id, { color: null }, true);
      });
      document.getElementById('inpFloorW').addEventListener('change', (e) => {
        this.store.updateObject('floor', obj.id, { w: Number(e.target.value) }, true);
      });
      document.getElementById('inpFloorD').addEventListener('change', (e) => {
        this.store.updateObject('floor', obj.id, { d: Number(e.target.value) }, true);
      });
      document.getElementById('btnDup').addEventListener('click', () => this.store.duplicateSelected());
      document.getElementById('btnDel').addEventListener('click', () => this.store.deleteSelected());
    }
  }

  openHouseSizeModal() {
    const m = this.store.getHouseMetrics();
    const isFt = this.store.ui.units === 'ft';
    const factor = isFt ? 3.28084 : 1;
    const unitLbl = isFt ? 'ft' : 'm';
    const defLen = Math.round((m.lengthM > 4 ? Math.min(20, m.lengthM * 0.65) : 14) * factor);
    const defWid = Math.round((m.widthM > 4 ? Math.min(15, m.widthM) : 10) * factor);
    const defBedW = isFt ? 12 : 3.6;
    const defBedD = isFt ? 11 : 3.4;
    const defBathW = isFt ? 8 : 2.5;
    const defBathD = isFt ? 8 : 2.4;

    this.houseSizeModalBody.innerHTML = `
      <div class="stat-grid" style="grid-template-columns: repeat(3, 1fr);">
        <div class="stat-box"><div class="stat-val">${this.store.formatLength(m.lengthM)}</div><div class="stat-lbl">Current Length</div></div>
        <div class="stat-box"><div class="stat-val">${this.store.formatLength(m.widthM)}</div><div class="stat-lbl">Current Width</div></div>
        <div class="stat-box"><div class="stat-val">${this.store.formatArea(m.indoorAreaM2)}</div><div class="stat-lbl">Accommodation Space</div></div>
        <div class="stat-box"><div class="stat-val">${this.store.formatArea(m.garageAreaM2)}</div><div class="stat-lbl">Garage Area</div></div>
        <div class="stat-box"><div class="stat-val">${this.store.formatArea(m.outdoorAreaM2)}</div><div class="stat-lbl">Decks & Patio</div></div>
        <div class="stat-box"><div class="stat-val">${m.beds} Bd • Sleeps ${m.sleepCapacity}</div><div class="stat-lbl">${m.baths} Bathroom(s)</div></div>
      </div>

      <div class="prop-card">
        <div class="prop-title">🏗️ Build Custom Size Floor Plan</div>
        <div style="font-size:11.5px;color:var(--text-muted);">
          Set your house size, number of bedrooms & bathrooms, and each room's size.
        </div>

        <div class="prop-btn-row">
          <div class="prop-row">
            <label class="prop-label"><span>House Length (${unitLbl})</span></label>
            <input type="number" id="genLength" class="prop-input" min="${isFt ? 24 : 7}" max="${isFt ? 105 : 32}" step="1" value="${defLen}" />
          </div>
          <div class="prop-row">
            <label class="prop-label"><span>House Width (${unitLbl})</span></label>
            <input type="number" id="genWidth" class="prop-input" min="${isFt ? 20 : 6}" max="${isFt ? 75 : 23}" step="1" value="${defWid}" />
          </div>
        </div>

        <div style="border-top:1px solid var(--border);padding-top:8px;display:flex;flex-direction:column;gap:8px;">
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
            <div class="prop-row">
              <label class="prop-label"><span>🛏️ Bedrooms</span></label>
              <select id="genNumBeds" class="prop-select">
                <option value="1">1 Bedroom</option>
                <option value="2" selected>2 Bedrooms</option>
                <option value="3">3 Bedrooms</option>
                <option value="4">4 Bedrooms</option>
                <option value="5">5 Bedrooms</option>
              </select>
            </div>
            <div class="prop-row">
              <label class="prop-label"><span>Bed Width (${unitLbl})</span></label>
              <input type="number" id="genBedW" class="prop-input" min="${isFt ? 9 : 2.7}" max="${isFt ? 20 : 6}" step="${isFt ? 1 : 0.2}" value="${defBedW}" />
            </div>
            <div class="prop-row">
              <label class="prop-label"><span>Bed Length (${unitLbl})</span></label>
              <input type="number" id="genBedD" class="prop-input" min="${isFt ? 9 : 2.7}" max="${isFt ? 19 : 5.8}" step="${isFt ? 1 : 0.2}" value="${defBedD}" />
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
            <div class="prop-row">
              <label class="prop-label"><span>🛁 Bathrooms</span></label>
              <select id="genNumBaths" class="prop-select">
                <option value="1">1 Bathroom</option>
                <option value="2" selected>2 Bathrooms</option>
                <option value="3">3 Bathrooms</option>
                <option value="4">4 Bathrooms</option>
              </select>
            </div>
            <div class="prop-row">
              <label class="prop-label"><span>Bath Width (${unitLbl})</span></label>
              <input type="number" id="genBathW" class="prop-input" min="${isFt ? 6 : 1.8}" max="${isFt ? 15 : 4.5}" step="${isFt ? 1 : 0.2}" value="${defBathW}" />
            </div>
            <div class="prop-row">
              <label class="prop-label"><span>Bath Length (${unitLbl})</span></label>
              <input type="number" id="genBathD" class="prop-input" min="${isFt ? 6 : 1.8}" max="${isFt ? 15 : 4.5}" step="${isFt ? 1 : 0.2}" value="${defBathD}" />
            </div>
          </div>
        </div>

        <div id="genPreviewBar" style="background:#0f172a;border:1px solid var(--border);border-radius:8px;padding:8px 10px;font-size:11.5px;color:#cbd5e1;line-height:1.5;"></div>

        <div class="check-row">
          <label><input type="checkbox" id="genGarage" checked /> 🚗 Attached Garage</label>
          <label><input type="checkbox" id="genGym" checked /> 🏋️ Home Gym</label>
          <label><input type="checkbox" id="genKids" checked /> 🧸 Kids Place</label>
        </div>
        <button class="btn-primary" id="btnGenerateHouse">✨ Generate Floor Plan</button>
      </div>

      <div class="prop-card">
        <div class="prop-title">📋 Current Room-by-Room Breakdown</div>
        <table class="room-table">
          <thead>
            <tr><th>Room / Zone</th><th>Dimensions</th><th>Area</th></tr>
          </thead>
          <tbody>
            ${m.rooms
              .map(
                (r) =>
                  `<tr><td>${r.label}</td><td>${this.store.formatLength(r.w)} × ${this.store.formatLength(r.d)}</td><td>${this.store.formatArea(r.area)}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    const readForm = () => {
      const toM = (v) => (isFt ? v / 3.28084 : v);
      return {
        lengthM: toM(Number(document.getElementById('genLength').value) || defLen),
        widthM: toM(Number(document.getElementById('genWidth').value) || defWid),
        numBedrooms: Number(document.getElementById('genNumBeds').value) || 2,
        bedW: toM(Number(document.getElementById('genBedW').value) || defBedW),
        bedD: toM(Number(document.getElementById('genBedD').value) || defBedD),
        numBathrooms: Number(document.getElementById('genNumBaths').value) || 2,
        bathW: toM(Number(document.getElementById('genBathW').value) || defBathW),
        bathD: toM(Number(document.getElementById('genBathD').value) || defBathD),
        includeGarage: document.getElementById('genGarage').checked,
        includeGym: document.getElementById('genGym').checked,
        includeKids: document.getElementById('genKids').checked,
      };
    };

    const updatePreview = () => {
      const cfg = readForm();
      const bedsArea = cfg.numBedrooms * cfg.bedW * cfg.bedD;
      const bathsArea = cfg.numBathrooms * cfg.bathW * cfg.bathD;
      const kidsArea = cfg.includeKids ? 3.6 * Math.min(cfg.widthM * 0.72, 6.0) : 0;
      const gymArea = cfg.includeGarage && cfg.includeGym ? 5.4 * 3.2 : 0;
      const mainArea = Math.max(cfg.lengthM * cfg.widthM, bedsArea + bathsArea + 34);
      const totalAccom = mainArea + kidsArea + gymArea;
      const bar = document.getElementById('genPreviewBar');
      if (bar) {
        bar.innerHTML = `
          <b>Estimated Plan:</b> ${cfg.numBedrooms} Bed (${this.store.formatArea(bedsArea)}) + ${cfg.numBathrooms} Bath (${this.store.formatArea(bathsArea)})
          • <b>Est. Total Accommodation:</b> <span style="color:#93c5fd;font-weight:700;">${this.store.formatArea(totalAccom)}</span>
          (Sleeps ~${cfg.numBedrooms * 2 + (cfg.includeKids ? 2 : 0)})
        `;
      }
    };

    for (const id of ['genLength', 'genWidth', 'genNumBeds', 'genBedW', 'genBedD', 'genNumBaths', 'genBathW', 'genBathD', 'genGarage', 'genGym', 'genKids']) {
      document.getElementById(id)?.addEventListener('input', updatePreview);
      document.getElementById(id)?.addEventListener('change', updatePreview);
    }
    updatePreview();

    document.getElementById('btnGenerateHouse').addEventListener('click', () => {
      const cfg = readForm();
      this.store.generateCustomHouse(cfg);
      this.canvas2D.resetView();
      this.houseSizeModal.classList.add('hidden');
      this.showToast(`Generated ${cfg.numBedrooms} Bed, ${cfg.numBathrooms} Bath home!`);
    });

    this.houseSizeModal.classList.remove('hidden');
  }

  openDesignsModal() {
    const savedList = this.store.getSavedDesigns();
    const activeEntry = savedList.find((d) => d.id === this.store.activeSavedId) || null;
    const defaultName = this.store.plan.name || 'My Home Design';

    const templates = [
      { id: 'basic3', icon: '🏠', title: 'Basic 3-Room', sub: 'Living/Kitchen + 1 Bed + 1 Bath' },
      { id: 'basic4', icon: '🏡', title: 'Basic 4-Room', sub: 'Living + Kitchen + 1 Bed + Bath' },
      { id: 'basic5', icon: '🏘️', title: 'Basic 5-Room', sub: 'Living + Kitchen + 2 Beds + Bath' },
      { id: 'modern', icon: '✨', title: 'Modern + Garage', sub: 'Full Home, Garage, Gym & Kids' },
      { id: 'studio', icon: '🛋️', title: 'Cozy Studio', sub: 'Compact Open Studio + Deck' },
      { id: 'empty', icon: '🌿', title: 'Empty Lot', sub: 'Start from Scratch' },
    ];

    const fmtDate = (iso) => {
      try {
        return new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      } catch {
        return '';
      }
    };

    this.designsModalBody.innerHTML = `
      <div class="prop-card">
        <div class="prop-title">💾 Save Current Design Locally</div>
        <div style="font-size:11.5px;color:var(--text-muted);">
          Saves directly in your browser's local storage so you can reload and redesign anytime.
        </div>
        <div class="prop-row">
          <label class="prop-label">Design Name</label>
          <input type="text" id="inpSaveDesignName" class="prop-input" value="${defaultName.replace(/"/g, '&quot;')}" placeholder="e.g., My 4-Room Dream Home" />
        </div>
        <div class="prop-btn-row">
          ${
            activeEntry
              ? `<button class="btn-primary" id="btnOverwriteLocal">💾 Update "${activeEntry.name.slice(0, 16)}"</button>
                 <button class="btn-secondary" id="btnSaveNewLocal">➕ Save as New Copy</button>`
              : `<button class="btn-primary" id="btnSaveNewLocal" style="grid-column:1/-1;">💾 Save Design Locally</button>`
          }
        </div>
      </div>

      <div class="prop-card">
        <div class="prop-title">📂 My Locally Saved Designs (${savedList.length})</div>
        ${
          savedList.length === 0
            ? `<div style="font-size:12px;color:var(--text-muted);padding:8px 0;">No locally saved designs yet. Give your current plan a name above and click Save!</div>`
            : `<div class="saved-list">
                ${savedList
                  .map(
                    (d) => `
                  <div class="saved-item ${d.id === this.store.activeSavedId ? 'active' : ''}">
                    <div class="saved-meta">
                      <div class="saved-name">${d.name}</div>
                      <div class="saved-sub">
                        ${this.store.formatLength(d.summary?.lengthM || 0)} × ${this.store.formatLength(d.summary?.widthM || 0)}
                        • ${this.store.formatArea(d.summary?.indoorAreaM2 || 0)}
                        • ${d.summary?.itemsCount || 0} items • ${fmtDate(d.savedAt)}
                      </div>
                    </div>
                    <div class="saved-actions">
                      <button class="btn-primary" data-load-design="${d.id}">✏️ Redesign</button>
                      <button class="btn-danger" data-del-design="${d.id}" title="Delete Saved Design">🗑</button>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>`
        }
      </div>

      <div class="prop-card">
        <div class="prop-title">📐 Quick Basic Floor Plan Templates (Click to Modify)</div>
        <div class="template-grid">
          ${templates
            .map(
              (t) => `
            <button class="template-tile" data-pick-template="${t.id}">
              <div class="template-tile-title">${t.icon} ${t.title}</div>
              <div class="template-tile-sub">${t.sub}</div>
            </button>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    const nameInput = document.getElementById('inpSaveDesignName');

    document.getElementById('btnOverwriteLocal')?.addEventListener('click', () => {
      const saved = this.store.saveDesignLocally(nameInput.value, activeEntry.id);
      this.showToast(`Updated "${saved.name}" locally!`);
      this.openDesignsModal();
    });

    document.getElementById('btnSaveNewLocal')?.addEventListener('click', () => {
      const saved = this.store.saveDesignLocally(nameInput.value, null);
      this.showToast(`Saved "${saved.name}" locally!`);
      this.openDesignsModal();
    });

    for (const btn of this.designsModalBody.querySelectorAll('[data-load-design]')) {
      btn.addEventListener('click', () => {
        const loaded = this.store.loadSavedDesign(btn.dataset.loadDesign);
        if (loaded) {
          this.canvas2D.resetView();
          this.designsModal.classList.add('hidden');
          this.showToast(`Loaded "${loaded.name}" — ready to redesign!`);
        }
      });
    }

    for (const btn of this.designsModalBody.querySelectorAll('[data-del-design]')) {
      btn.addEventListener('click', () => {
        this.store.deleteSavedDesign(btn.dataset.delDesign);
        this.showToast('Deleted local saved design');
        this.openDesignsModal();
      });
    }

    for (const btn of this.designsModalBody.querySelectorAll('[data-pick-template]')) {
      btn.addEventListener('click', () => {
        const id = btn.dataset.pickTemplate;
        this.store.loadPreset(id);
        this.presetSelect.value = id;
        this.canvas2D.resetView();
        this.designsModal.classList.add('hidden');
        this.showToast(`Loaded "${this.store.plan.name}" — ready to modify!`);
      });
    }

    this.designsModal.classList.remove('hidden');
  }
}
