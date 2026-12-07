// Bootstrap and game loop for The Keeper's Last Light.
// Wires the room, the characters, the hotspots, the puzzles and the DOM UI together.
import * as THREE from 'three';
import { buildLampRoom } from './scene.js';
import { makeKeeper, makeApprentice, stepWalk } from './characters.js';
import { HotspotManager } from './hotspots.js';
import { PuzzleEngine } from './puzzles.js';
import { Inventory } from './inventory.js';
import { SoundBank } from './audio.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('scene');
const dialogueBox = document.getElementById('dialogue');
const dialogueSpeaker = dialogueBox.querySelector('.speaker');
const dialogueText = dialogueBox.querySelector('.text');
const objectiveText = document.getElementById('objective-text');
const tooltip = document.getElementById('tooltip');
const toastBox = document.getElementById('toast');
const titleScreen = document.getElementById('title-screen');
const endingScreen = document.getElementById('ending-screen');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 3.6, 10.6);
camera.lookAt(0, 2.0, 0);

const parts = buildLampRoom(scene);

// ---- characters ----
const bram = makeKeeper();
bram.position.set(-2.4, 0, 3.4);
bram.rotation.y = 0.35;
scene.add(bram);
const wren = makeApprentice();
wren.position.set(0.5, 0, 5.6);
wren.rotation.y = Math.PI;
scene.add(wren);

// ---- beam pivot (so the ending beam can sweep) ----
const beamPivot = new THREE.Group();
beamPivot.position.set(0, 3.3, 0);
scene.add(beamPivot);
beamPivot.attach(parts.beam);

// ---- UI state ----
const sounds = new SoundBank();
let toastTimer = null;
let typeTimer = null;

const ui = {
  showDialogueInstant(speaker, text) {
    // For still frames: stop any running typewriter first, or it would keep
    // overwriting this line with the previous one.
    if (typeTimer) {
      clearInterval(typeTimer);
      typeTimer = null;
    }
    dialogueSpeaker.textContent = speaker;
    dialogueText.textContent = text;
    dialogueBox.style.display = 'block';
    dialogueBox.dataset.full = text;
  },
  showDialogue(speaker, text) {
    dialogueSpeaker.textContent = speaker;
    dialogueBox.style.display = 'block';
    dialogueText.textContent = '';
    if (typeTimer) clearInterval(typeTimer);
    let i = 0;
    typeTimer = setInterval(() => {
      i += 1;
      dialogueText.textContent = text.slice(0, i);
      if (i >= text.length) {
        clearInterval(typeTimer);
        typeTimer = null;
      }
    }, 22);
    dialogueBox.dataset.full = text;
  },
  hideDialogue() {
    dialogueBox.style.display = 'none';
    if (typeTimer) {
      clearInterval(typeTimer);
      typeTimer = null;
    }
  },
  showToast(text) {
    toastBox.textContent = text;
    toastBox.style.display = 'block';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastBox.style.display = 'none'; }, 2600);
  },
  setObjective(text) {
    objectiveText.textContent = text;
  },
  showEnding() {
    endingScreen.style.display = 'flex';
  },
};

document.getElementById('dialogue-next').addEventListener('click', () => {
  if (typeTimer) {
    clearInterval(typeTimer);
    typeTimer = null;
    dialogueText.textContent = dialogueBox.dataset.full;
  } else {
    ui.hideDialogue();
  }
});

const inventory = new Inventory(document.getElementById('inventory'), (selectedId) => {
  if (selectedId) {
    const item = inventory.items.find((i) => i.id === selectedId);
    ui.showToast(`已选中「${item.name}」——再点场景里的东西使用它。`);
  }
});

// ---- visuals: what the puzzle engine asks the scene to do ----
const visuals = {
  oilLamp() {
    parts.bulb.material.color.set(0xffc861);
    parts.lampLight.intensity = 14;
  },
  feedGull() {
    // Pip drops the key on the floor in front of the window.
    parts.gull.remove(parts.key);
    parts.key.position.set(-5.0, 0.18, -3.4);
    parts.key.rotation.set(0, 0.4, 0);
    scene.add(parts.key);
    hotspots.showMarker('key');
  },
  openChest() {
    parts.chestLid.rotation.x = -1.9;
    parts.chestLid.position.set(0, 1.05, -0.42);
    parts.chestLock.visible = false;
    parts.spareLens.visible = true;
    hotspots.hideMarker('chest-lock');
  },
  fitLens() {
    parts.spareLens.visible = false;
    parts.bulb.material.color.set(0xffe6a8);
    parts.lampLight.intensity = 26;
  },
  lightPrism(prismId) {
    const prism = parts.prisms[prismId];
    prism.material.emissiveIntensity = 1.4;
  },
  resetPrisms() {
    for (const prism of Object.values(parts.prisms)) prism.material.emissiveIntensity = 0.12;
  },
  lightBeam() {
    parts.beam.material.opacity = 0.55;
    parts.beamLight.intensity = 60;
    parts.lampLight.intensity = 40;
    parts.bulb.material.color.set(0xfff2c8);
  },
};

// ---- puzzle engine ----
const world = { ui, inventory, sounds, visuals };
const puzzles = new PuzzleEngine(world);

// ---- walking ----
let walkTarget = null;
let pendingAction = null;
let lastStepSound = 0;

function walkTo(point, action) {
  walkTarget = { x: point.x, z: point.z };
  pendingAction = action || null;
  sounds.startPad();
}

// ---- hotspots ----
const hotspots = new HotspotManager(scene, camera, canvas, (hotspot) => {
  walkTo(hotspot.walkTo, () => hotspot.onArrive());
});
hotspots.add({
  id: 'lamp', label: '灯塔大灯 · 看看', target: parts.lamp, markerAt: new THREE.Vector3(0, 4.6, 0),
  markerScale: 1.0, walkTo: { x: 0, z: 2.4 },
  onArrive() {
    const selected = inventory.selectedId;
    if (selected) puzzles.useItemOn('lamp', selected);
    else puzzles.examine('lamp');
  },
});
hotspots.add({
  id: 'oil-can', label: '油壶 · 拾取', target: parts.oilCan, markerAt: new THREE.Vector3(-5.2, 2.2, -1.6),
  markerScale: 0.7, walkTo: { x: -3.4, z: -0.6 },
  onArrive() {
    if (puzzles.take('oil')) {
      parts.oilCan.visible = false;
      hotspots.hideMarker('oil-can');
    }
  },
});
hotspots.add({
  id: 'bucket', label: '木桶里的鱼 · 拾取', target: parts.bucket, markerAt: new THREE.Vector3(5.3, 1.6, 2.6),
  markerScale: 0.7, walkTo: { x: 3.9, z: 2.2 },
  onArrive() {
    if (puzzles.take('fish')) {
      parts.fish.visible = false;
      hotspots.hideMarker('bucket');
    }
  },
});
hotspots.add({
  id: 'gull', label: '贼鸥皮普 · 看看', target: parts.gull, markerAt: new THREE.Vector3(-5.9, 2.9, -4.2),
  markerScale: 0.7, walkTo: { x: -4.2, z: -3.2 },
  onArrive() {
    const selected = inventory.selectedId;
    if (selected) puzzles.useItemOn('gull', selected);
    else puzzles.examine('gull');
  },
});
hotspots.add({
  id: 'key', label: '黄铜钥匙 · 拾取', target: parts.key, markerAt: new THREE.Vector3(-5.0, 1.0, -3.4),
  markerScale: 0.6, walkTo: { x: -3.8, z: -2.6 },
  enabled: () => puzzles.flags.gullFed && !puzzles.flags.hasKey,
  onArrive() {
    if (puzzles.take('key')) {
      parts.key.visible = false;
      hotspots.hideMarker('key');
    }
  },
});
hotspots.hotspots.find((h) => h.id === 'key').marker.visible = false;
hotspots.add({
  id: 'chest', label: '上了锁的海箱 · 看看', target: parts.chest, markerAt: new THREE.Vector3(4.7, 1.8, -1.6),
  markerScale: 0.8, walkTo: { x: 3.2, z: -0.6 },
  onArrive() {
    const f = puzzles.flags;
    const selected = inventory.selectedId;
    if (selected) puzzles.useItemOn('chest', selected);
    else if (f.chestOpen && !f.hasLens) {
      if (puzzles.take('lens')) {
        parts.spareLens.visible = false;
        hotspots.hideMarker('chest');
      }
    } else puzzles.examine('chest');
  },
});
hotspots.add({
  id: 'shell', label: '地上的海螺 · 拾取', target: parts.shell, markerAt: new THREE.Vector3(-2.1, 0.8, -4.1),
  markerScale: 0.55, walkTo: { x: -1.6, z: -3.0 },
  onArrive() {
    if (puzzles.take('shell')) {
      parts.shell.visible = false;
      hotspots.hideMarker('shell');
    }
  },
});
hotspots.add({
  id: 'logbook', label: '航海日志 · 读一读', target: parts.desk, markerAt: new THREE.Vector3(-4.9, 2.2, 2.4),
  markerScale: 0.7, walkTo: { x: -3.3, z: 1.6 },
  onArrive() { puzzles.examine('logbook'); },
});
hotspots.add({
  id: 'bram', label: '守塔人布拉姆 · 聊聊', target: bram, markerAt: new THREE.Vector3(-2.4, 3.1, 3.4),
  markerScale: 0.8, walkTo: { x: -1.2, z: 2.2 },
  onArrive() { puzzles.talkToBram(); },
});
for (const [prismId, prism] of Object.entries(parts.prisms)) {
  hotspots.add({
    id: prismId,
    label: prismId === 'prism-north' ? '红棱镜（北）' : prismId === 'prism-east' ? '琥珀棱镜（东）' : '绿棱镜（南）',
    target: prism,
    markerAt: prism.position.clone().add(new THREE.Vector3(0, 0.7, 0)),
    markerScale: 0.55,
    walkTo: { x: 0, z: 2.4 },
    onArrive() { puzzles.clickPrism(prismId); },
  });
}
hotspots.add({
  id: 'lever', label: '灯座拉杆 · 拉下', target: parts.lever, markerAt: new THREE.Vector3(1.5, 2.2, 0.6),
  markerScale: 0.55, walkTo: { x: 1.6, z: 1.8 },
  onArrive() { puzzles.pullLever(); },
});
hotspots.bindEvents(tooltip, () => {});

// Click empty floor: walk there.
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const raycaster = new THREE.Raycaster();
canvas.addEventListener('click', (event) => {
  if (hotspots.pick(event.clientX, event.clientY)) return;
  const rect = canvas.getBoundingClientRect();
  const pointer = new THREE.Vector2(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  );
  raycaster.setFromCamera(pointer, camera);
  const hit = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(floorPlane, hit) && Math.hypot(hit.x, hit.z) < 7.4) {
    walkTo({ x: hit.x, z: hit.z }, null);
  }
});

// ---- keyboard ----
window.addEventListener('keydown', (event) => {
  if (event.key >= '1' && event.key <= '5') inventory.selectByIndex(Number(event.key) - 1);
  if (event.key === 'Escape') {
    inventory.select(null);
    ui.hideDialogue();
  }
  if ((event.key === 'Enter' || event.key === ' ') && dialogueBox.style.display === 'block') {
    document.getElementById('dialogue-next').click();
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---- title / restart ----
document.getElementById('start-btn').addEventListener('click', () => {
  titleScreen.style.display = 'none';
  sounds.ensure();
  sounds.startPad();
  puzzles.talkToBram();
});
document.getElementById('again-btn').addEventListener('click', () => window.location.reload());

// ---- game loop ----
const clock = new THREE.Clock();
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const frozenTime = shotName ? 2.0 : null;
let beamAngle = 0;

function animate() {
  requestAnimationFrame(animate);
  // Framerate-independent: use the real elapsed time (capped so a tab that was
  // hidden does not teleport the player), so walking speed is the same at 1 fps
  // under software rendering as at 60 fps on a real machine.
  const delta = Math.min(clock.getDelta(), 0.5);
  const time = frozenTime ?? clock.elapsedTime;

  // ambient life: waves, gull, candle flame, lamp flicker
  parts.waves.forEach((wave, i) => {
    wave.material.opacity = 0.28 + 0.1 * Math.sin(time * 0.7 + i * 1.3);
    wave.scale.x = 1 + 0.04 * Math.sin(time * 0.5 + i);
  });
  parts.gull.position.y = 1.55 + 0.05 * Math.sin(time * 1.6);
  parts.gull.rotation.z = 0.06 * Math.sin(time * 0.9);
  parts.candleFlame.scale.y = 1.6 + 0.25 * Math.sin(time * 9);
  if (puzzles.flags.lampOiled && !puzzles.flags.ended) {
    parts.lampLight.intensity = 14 + 1.5 * Math.sin(time * 7);
  }
  if (puzzles.flags.ended) {
    beamAngle += delta * 0.5;
    beamPivot.rotation.y = beamAngle;
    parts.beamLight.target.position.set(
      Math.sin(beamAngle) * -14, 3.0, -Math.cos(beamAngle) * 14,
    );
  }
  hotspots.animate(time);

  // walking
  if (walkTarget) {
    const arrived = stepWalk(wren, walkTarget, delta);
    if (performance.now() - lastStepSound > 420) {
      lastStepSound = performance.now();
      sounds.play('step');
    }
    if (arrived) {
      walkTarget = null;
      const action = pendingAction;
      pendingAction = null;
      if (action) action();
    }
  }
  // Bram idles: slow turn toward Wren, lantern sway
  bram.rotation.y = 0.35 + 0.12 * Math.sin(time * 0.5);
  bram.userData.lanternGlow.material.color.setHex(
    0xffc861 + Math.floor(20 * Math.sin(time * 3)),
  );

  renderer.render(scene, camera);
}

// ---- test hooks (used by the local playthrough test only) ----
window.__game = {
  get ready() { return true; },
  state() {
    return {
      flags: { ...puzzles.flags },
      inventory: inventory.items.map((i) => i.id),
      selected: inventory.selectedId,
      dialogueVisible: dialogueBox.style.display === 'block',
      dialogueText: dialogueText.textContent,
      objective: objectiveText.textContent,
      endingVisible: endingScreen.style.display === 'flex',
      titleVisible: titleScreen.style.display !== 'none',
      wren: { x: wren.position.x, z: wren.position.z },
      walking: walkTarget !== null,
    };
  },
  screenPos(id) {
    return hotspots.screenPosition(id, window.innerWidth, window.innerHeight);
  },
  pickAt(x, y) {
    const hotspot = hotspots.pick(x, y);
    return hotspot ? hotspot.id : null;
  },
  hotspotIds() {
    return hotspots.hotspots.map((h) => h.id);
  },
  // Drive the same state changes the screenshot presets use.
  debug: { puzzles, inventory, wren, bram, parts },
};

// ---- screenshot presets (?shot=title|play|npc|end) ----
if (shotName) {
  titleScreen.style.display = 'none';
  applyShotPreset(shotName, {
    puzzles, inventory, ui, visuals, parts, hotspots, wren, bram,
  });
}

animate();
