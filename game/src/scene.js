// Builds the lighthouse lamp room: stone walls, arched windows, the great lamp,
// workbench, sea-chest, bucket, desk and the dusk sea outside. All art is procedural.
import * as THREE from 'three';

/** Paint a canvas and return it as a texture. */
function canvasTexture(width, height, painter, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  painter(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function plankFloorTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    for (let r = 0; r < rows; r++) {
      const y = (r * h) / rows;
      const shade = 0.85 + ((r * 37) % 10) / 40;
      ctx.fillStyle = `rgb(${Math.round(107 * shade)},${Math.round(74 * shade)},${Math.round(47 * shade)})`;
      ctx.fillRect(0, y + 2, w, h / rows - 4);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(0, y, w, 3);
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = 'rgba(60,35,15,0.18)';
        ctx.fillRect(((r * 173 + i * 61) % w), y + 6 + ((i * 29) % (h / rows - 12)), 30 + ((i * 13) % 40), 2);
      }
    }
  }, 4, 4);
}

function stoneWallTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#7d7468';
    ctx.fillRect(0, 0, w, h);
    const rows = 6;
    for (let r = 0; r < rows; r++) {
      const y = (r * h) / rows;
      for (let c = 0; c < 4; c++) {
        const x = ((c + (r % 2) * 0.5) % 4) * (w / 4);
        const shade = 0.82 + (((r * 4 + c) * 13) % 12) / 50;
        ctx.fillStyle = `rgb(${Math.round(125 * shade)},${Math.round(116 * shade)},${Math.round(104 * shade)})`;
        ctx.fillRect(x + 3, y + 3, w / 4 - 6, h / rows - 6);
      }
    }
    ctx.fillStyle = 'rgba(255,220,170,0.06)';
    ctx.fillRect(0, 0, w, h / 3);
  }, 6, 2);
}

function duskSkyTexture() {
  return canvasTexture(1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1b2447');
    g.addColorStop(0.45, '#4a3a6e');
    g.addColorStop(0.68, '#b45a52');
    g.addColorStop(0.82, '#e8845a');
    g.addColorStop(1, '#f7b267');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // stars in the upper sky
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const x = (i * 137.5) % w;
      const y = ((i * 89.3) % (h * 0.4));
      ctx.fillRect(x, y, 2, 2);
    }
    // low sun disc, half sunk
    const sun = ctx.createRadialGradient(w * 0.72, h * 0.8, 4, w * 0.72, h * 0.8, 90);
    sun.addColorStop(0, 'rgba(255,236,180,1)');
    sun.addColorStop(0.4, 'rgba(255,190,110,0.85)');
    sun.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.8, 90, 0, Math.PI * 2);
    ctx.fill();
  });
}

function glowSpriteTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,220,140,0.95)');
    g.addColorStop(0.5, 'rgba(255,180,90,0.35)');
    g.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

export const GLOW_TEXTURE = glowSpriteTexture();

/** A soft glowing disc sprite used to mark usable hotspots. */
export function makeGlowSprite(scale = 0.9) {
  const material = new THREE.SpriteMaterial({
    map: GLOW_TEXTURE, transparent: true, depthWrite: false, opacity: 0.85,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

/**
 * Build the whole room. Returns the named parts the game logic needs:
 * lamp assembly, prism meshes, beam, gull, chest lid, props and lights.
 */
export function buildLampRoom(scene) {
  const parts = {};

  scene.background = new THREE.Color(0x1c2440);
  scene.fog = new THREE.Fog(0x232c4e, 20, 46);

  const hemi = new THREE.HemisphereLight(0x8a90c0, 0x3a2a1c, 1.15);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight(0x9fb0e8, 0.9);
  moon.position.set(-6, 10, 4);
  scene.add(moon);
  // A faint warm fill so the lamp reads as the centrepiece even before it is lit.
  const hearth = new THREE.PointLight(0xffc890, 5, 13, 1.8);
  hearth.position.set(0, 3.6, 1.5);
  scene.add(hearth);
  parts.lampLight = new THREE.PointLight(0xffb347, 0.0, 18, 1.6);
  parts.lampLight.position.set(0, 3.4, 0);
  scene.add(parts.lampLight);
  parts.beamLight = new THREE.SpotLight(0xffe6a8, 0, 40, 0.32, 0.5, 1.2);
  parts.beamLight.position.set(0, 3.6, 0);
  parts.beamLight.target.position.set(0, 3.2, -14);
  scene.add(parts.beamLight, parts.beamLight.target);

  // ---- floor and walls ----
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(8.2, 40),
    new THREE.MeshLambertMaterial({ map: plankFloorTexture() }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(8.2, 8.2, 6.4, 40, 1, true),
    new THREE.MeshLambertMaterial({ map: stoneWallTexture(), side: THREE.BackSide }),
  );
  wall.position.y = 3.2;
  scene.add(wall);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(8.2, 0.16, 8, 40),
    new THREE.MeshLambertMaterial({ color: 0x4a3a28 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 6.4;
  scene.add(rim);

  // ---- dusk sky dome and sea outside ----
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(34, 24, 16),
    new THREE.MeshBasicMaterial({ map: duskSkyTexture(), side: THREE.BackSide, fog: false }),
  );
  scene.add(sky);
  const sea = new THREE.Mesh(
    new THREE.CircleGeometry(34, 40),
    new THREE.MeshLambertMaterial({ color: 0x2c3f66, transparent: true, opacity: 0.92 }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.4;
  scene.add(sea);
  parts.waves = [];
  for (let i = 0; i < 7; i++) {
    const wave = new THREE.Mesh(
      new THREE.TorusGeometry(1.1 + i * 0.9, 0.07, 6, 32),
      new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.35 - i * 0.03 }),
    );
    wave.rotation.x = Math.PI / 2;
    wave.position.set(10 + i * 2.2, -0.32, -12 - i * 1.4);
    wave.scale.y = 0.4;
    scene.add(wave);
    parts.waves.push(wave);
  }
  // distant headland silhouette
  const headland = new THREE.Mesh(
    new THREE.ConeGeometry(3.4, 2.2, 5),
    new THREE.MeshLambertMaterial({ color: 0x1a2140 }),
  );
  headland.position.set(-16, 0.4, -24);
  headland.scale.z = 0.5;
  scene.add(headland);

  // ---- arched windows (frames + warm sky panes) ----
  const windowPositions = [
    { x: -6.4, z: -4.6, ry: Math.PI / 4 },
    { x: 0, z: -7.6, ry: 0 },
    { x: 6.4, z: -4.6, ry: -Math.PI / 4 },
    { x: 7.4, z: 1.5, ry: -Math.PI / 2.4 },
  ];
  parts.windows = [];
  for (const w of windowPositions) {
    const group = new THREE.Group();
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 3.6),
      new THREE.MeshBasicMaterial({ map: duskSkyTexture(), fog: false }),
    );
    pane.position.y = 3.4;
    group.add(pane);
    const frameMat = new THREE.MeshLambertMaterial({ color: 0x3a2a1a });
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 0.18), frameMat);
    top.position.y = 5.3;
    const bottom = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 0.18), frameMat);
    bottom.position.y = 1.5;
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.0, 0.18), frameMat);
    left.position.set(-1.38, 3.4, 0);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.0, 0.18), frameMat);
    right.position.set(1.38, 3.4, 0);
    const midV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 0.1), frameMat);
    midV.position.y = 3.4;
    const midH = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.1), frameMat);
    midH.position.y = 3.4;
    group.add(top, bottom, left, right, midV, midH);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 0.7), frameMat);
    sill.position.set(0, 1.38, 0.25);
    group.add(sill);
    group.position.set(w.x, 0, w.z);
    group.rotation.y = w.ry;
    scene.add(group);
    parts.windows.push(group);
  }

  // ---- the great lamp (centrepiece) ----
  const lamp = new THREE.Group();
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.9, 1.0, 12),
    new THREE.MeshLambertMaterial({ color: 0x5c4a34 }),
  );
  pedestal.position.y = 0.5;
  lamp.add(pedestal);
  const brass = new THREE.MeshLambertMaterial({ color: 0xb08a3e, emissive: 0x1a1204 });
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 1.4, 10), brass);
  column.position.y = 1.7;
  lamp.add(column);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0x7a5c34 }),
  );
  bulb.position.y = 2.9;
  lamp.add(bulb);
  parts.bulb = bulb;
  // Fresnel lens cage: three coloured prisms around the bulb
  parts.prisms = {};
  const prismDefs = [
    { id: 'prism-north', color: 0xd84a3a, angle: Math.PI, y: 3.45, label: '红棱镜' },
    { id: 'prism-east', color: 0xe8a33a, angle: Math.PI / 2, y: 2.9, label: '琥珀棱镜' },
    { id: 'prism-south', color: 0x3aa864, angle: 0, y: 2.35, label: '绿棱镜' },
  ];
  for (const def of prismDefs) {
    const prism = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42),
      new THREE.MeshLambertMaterial({
        color: def.color, emissive: def.color, emissiveIntensity: 0.12, transparent: true, opacity: 0.92,
      }),
    );
    prism.position.set(Math.sin(def.angle) * 1.05, def.y, Math.cos(def.angle) * 1.05);
    prism.userData.prismId = def.id;
    lamp.add(prism);
    parts.prisms[def.id] = prism;
  }
  const cageTop = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.14, 12), brass);
  cageTop.position.y = 3.75;
  lamp.add(cageTop);
  const cageBottom = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.14, 12), brass);
  cageBottom.position.y = 2.05;
  lamp.add(cageBottom);
  // light beam cone (hidden until the lamp is lit)
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(2.4, 16, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffe6a8, transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
    }),
  );
  beam.rotation.x = Math.PI / 2 - 0.12;
  beam.position.set(0, 3.3, -8);
  scene.add(beam);
  parts.beam = beam;
  // lamp lever on the pedestal
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), brass);
  lever.position.set(1.35, 1.1, 0.6);
  lever.rotation.z = -0.5;
  lamp.add(lever);
  parts.lever = lever;
  scene.add(lamp);
  parts.lamp = lamp;

  // ---- workbench with the oil can ----
  const bench = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x7a5230 });
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 1.1), wood);
  benchTop.position.y = 1.0;
  bench.add(benchTop);
  for (const [lx, lz] of [[-1.2, -0.45], [1.2, -0.45], [-1.2, 0.45], [1.2, 0.45]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 0.16), wood);
    leg.position.set(lx, 0.5, lz);
    bench.add(leg);
  }
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.9), wood);
  shelf.position.y = 0.35;
  bench.add(shelf);
  // oil can: small brass can with a spout
  const oilCan = new THREE.Group();
  const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.42, 10), brass);
  canBody.position.y = 0.21;
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.5, 8), brass);
  spout.position.set(0.28, 0.35, 0);
  spout.rotation.z = -0.7;
  const canHandle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 12, Math.PI), brass);
  canHandle.position.set(-0.22, 0.42, 0);
  oilCan.add(canBody, spout, canHandle);
  oilCan.position.set(-0.7, 1.09, 0.1);
  bench.add(oilCan);
  parts.oilCan = oilCan;
  // rags and a wrench on the bench
  const rag = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.4),
    new THREE.MeshLambertMaterial({ color: 0x9a8a7a }));
  rag.position.set(0.8, 1.12, -0.2);
  rag.rotation.y = 0.4;
  bench.add(rag);
  bench.position.set(-4.6, 0, -2.0);
  bench.rotation.y = 0.5;
  scene.add(bench);
  parts.bench = bench;

  // ---- sea-chest (locked, holds the spare lens) ----
  const chest = new THREE.Group();
  const chestWood = new THREE.MeshLambertMaterial({ color: 0x5e3d22 });
  const chestBody = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.8, 0.9), chestWood);
  chestBody.position.y = 0.4;
  chest.add(chestBody);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.9), chestWood);
  lid.position.set(0, 0.9, 0);
  lid.geometry.translate(0, 0, 0);
  chest.add(lid);
  parts.chestLid = lid;
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.08), brass);
  lock.position.set(0, 0.82, 0.47);
  chest.add(lock);
  parts.chestLock = lock;
  const band1 = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.1, 0.94),
    new THREE.MeshLambertMaterial({ color: 0x3a2a1a }));
  band1.position.y = 0.55;
  chest.add(band1);
  chest.position.set(4.7, 0, -1.6);
  chest.rotation.y = -0.45;
  scene.add(chest);
  parts.chest = chest;

  // ---- bucket with a fish ----
  const bucketGroup = new THREE.Group();
  const bucket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.34, 0.55, 12),
    new THREE.MeshLambertMaterial({ color: 0x6e6e74 }),
  );
  bucket.position.y = 0.28;
  bucketGroup.add(bucket);
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.38, 12),
    new THREE.MeshLambertMaterial({ color: 0x3a5a7a }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.5;
  bucketGroup.add(water);
  const fish = new THREE.Group();
  const fishBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshLambertMaterial({ color: 0xc8ccd4 }),
  );
  fishBody.scale.set(1.6, 0.55, 0.6);
  const fishTail = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.3, 4),
    new THREE.MeshLambertMaterial({ color: 0xa8b0c0 }),
  );
  fishTail.rotation.z = Math.PI / 2;
  fishTail.position.x = -0.42;
  fish.add(fishBody, fishTail);
  fish.position.set(0.05, 0.62, 0);
  fish.rotation.y = 0.7;
  bucketGroup.add(fish);
  parts.fish = fish;
  bucketGroup.position.set(5.3, 0, 2.6);
  scene.add(bucketGroup);
  parts.bucket = bucketGroup;

  // ---- desk with the keeper's logbook ----
  const desk = new THREE.Group();
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 1.0), wood);
  deskTop.position.y = 0.95;
  desk.add(deskTop);
  for (const [lx, lz] of [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), wood);
    leg.position.set(lx, 0.48, lz);
    desk.add(leg);
  }
  const book = new THREE.Group();
  const pageMat = new THREE.MeshLambertMaterial({ color: 0xf2e8c8 });
  const pageL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.46), pageMat);
  pageL.position.x = -0.17;
  pageL.rotation.z = 0.06;
  const pageR = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.46), pageMat);
  pageR.position.x = 0.17;
  pageR.rotation.z = -0.06;
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.02, 0.5),
    new THREE.MeshLambertMaterial({ color: 0x7a2a2a }));
  cover.position.y = -0.02;
  book.add(pageL, pageR, cover);
  book.position.set(-0.3, 1.04, 0);
  book.rotation.y = -0.3;
  desk.add(book);
  // a candle on the desk
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.3, 8),
    new THREE.MeshLambertMaterial({ color: 0xf2e8c8 }));
  candle.position.set(0.7, 1.17, -0.2);
  desk.add(candle);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffc861 }));
  flame.position.set(0.7, 1.38, -0.2);
  flame.scale.y = 1.6;
  desk.add(flame);
  parts.candleFlame = flame;
  desk.position.set(-4.9, 0, 2.4);
  desk.rotation.y = -0.6;
  scene.add(desk);
  parts.desk = desk;

  // ---- the gull Pip on the back windowsill ----
  const gull = new THREE.Group();
  const gullWhite = new THREE.MeshLambertMaterial({ color: 0xf0f0ea });
  const gullGrey = new THREE.MeshLambertMaterial({ color: 0x9aa0ac });
  const gullBody = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), gullWhite);
  gullBody.scale.set(1, 1.15, 1.5);
  gullBody.position.y = 0.42;
  const gullHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), gullWhite);
  gullHead.position.set(0, 0.82, 0.32);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 8),
    new THREE.MeshLambertMaterial({ color: 0xe8a33a }));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.8, 0.58);
  const wingL = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), gullGrey);
  wingL.scale.set(0.35, 1, 1.6);
  wingL.position.set(-0.28, 0.45, 0);
  const wingR = wingL.clone();
  wingR.position.x = 0.28;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.4), gullGrey);
  tail.position.set(0, 0.4, -0.42);
  gull.add(gullBody, gullHead, beak, wingL, wingR, tail);
  gull.position.set(-5.9, 1.55, -4.2);
  gull.rotation.y = 0.9;
  scene.add(gull);
  parts.gull = gull;
  // the brass key, hanging from the gull's beak until fed
  const key = new THREE.Group();
  const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 12), brass);
  const keyStem = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.03), brass);
  keyStem.position.y = -0.2;
  const keyTooth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.03), brass);
  keyTooth.position.set(0.05, -0.32, 0);
  key.add(keyRing, keyStem, keyTooth);
  key.position.set(0, 0.68, 0.72);
  key.rotation.z = 0.4;
  key.scale.setScalar(1.8);
  gull.add(key);
  parts.key = key;

  // ---- spare lens, hidden in the chest until opened ----
  const spareLens = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.4),
    new THREE.MeshLambertMaterial({
      color: 0x9fd4e8, emissive: 0x2a5a70, emissiveIntensity: 0.4, transparent: true, opacity: 0.9,
    }),
  );
  spareLens.position.set(4.7, 1.35, -1.6);
  spareLens.visible = false;
  scene.add(spareLens);
  parts.spareLens = spareLens;

  // ---- scattered props: rope coil, shells, a stool ----
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.12, 8, 16),
    new THREE.MeshLambertMaterial({ color: 0xa8905a }));
  rope.rotation.x = Math.PI / 2;
  rope.position.set(-2.8, 0.12, -4.6);
  scene.add(rope);
  // a keepsake shell on the floor by the rope coil (optional collectible)
  const shell = new THREE.Group();
  const shellBody = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.09, 8, 14, Math.PI * 1.5),
    new THREE.MeshLambertMaterial({ color: 0xe8cdb0 }),
  );
  const shellTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.07, 0.2, 8),
    new THREE.MeshLambertMaterial({ color: 0xd8b890 }),
  );
  shellTip.rotation.z = -0.8;
  shellTip.position.set(0.14, 0.08, 0);
  shell.add(shellBody, shellTip);
  shell.position.set(-2.1, 0.14, -4.1);
  shell.rotation.x = -0.4;
  scene.add(shell);
  parts.shell = shell;
  const stool = new THREE.Group();
  const stoolSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 10), wood);
  stoolSeat.position.y = 0.55;
  stool.add(stoolSeat);
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.55, 6), wood);
    const a = (i / 3) * Math.PI * 2;
    leg.position.set(Math.cos(a) * 0.32, 0.28, Math.sin(a) * 0.32);
    leg.rotation.z = Math.cos(a) * 0.2;
    leg.rotation.x = -Math.sin(a) * 0.2;
    stool.add(leg);
  }
  stool.position.set(2.6, 0, 4.2);
  scene.add(stool);

  return parts;
}
