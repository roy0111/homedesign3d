import { Store } from './state/store.js';
import { Canvas2D } from './editor2d/Canvas2D.js';
import { Scene3D } from './viewer3d/Scene3D.js';
import { AppUI } from './ui/AppUI.js';

const store = new Store();

let ui = null;
const toast = (msg, type) => ui?.showToast(msg, type);

const host2D = document.getElementById('host2D');
const host3D = document.getElementById('host3D');

const canvas2D = new Canvas2D(host2D, store, toast);
const scene3D = new Scene3D(host3D, store, {
  onWalkUpdate: (cam) => canvas2D.setWalkCamera(cam),
  onToast: toast,
});

ui = new AppUI(store, canvas2D, scene3D);

// Initial nice framing of 2D plan after layout settles
requestAnimationFrame(() => {
  canvas2D.resetView();
  scene3D.resize();
});

