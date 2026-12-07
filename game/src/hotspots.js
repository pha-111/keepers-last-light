// Clickable things in the room: what they are, where they sit, where the player
// walks to, and what happens when the player arrives. Hovering one shows its name
// and changes the cursor, so the player always knows what answers back.
import * as THREE from 'three';
import { makeGlowSprite } from './scene.js';

/**
 * A hotspot: a 3D anchor object, a floor position the player walks to, a label,
 * and the action that runs on arrival (after the walk).
 */
export class HotspotManager {
  constructor(scene, camera, canvas, onArrive) {
    this.scene = scene;
    this.camera = camera;
    this.canvas = canvas;
    this.onArrive = onArrive;
    this.hotspots = [];
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.hovered = null;
    this.markers = new THREE.Group();
    scene.add(this.markers);
  }

  add(def) {
    const marker = makeGlowSprite(def.markerScale ?? 0.8);
    marker.position.copy(def.markerAt);
    this.markers.add(marker);
    const hotspot = { ...def, marker, pulse: Math.random() * Math.PI * 2 };
    this.hotspots.push(hotspot);
    return hotspot;
  }

  /** Pulse the markers so usable things gently catch the eye. */
  animate(timeSeconds) {
    for (const hotspot of this.hotspots) {
      const scale = (hotspot.markerScale ?? 0.8) * (1 + 0.12 * Math.sin(timeSeconds * 2 + hotspot.pulse));
      hotspot.marker.scale.set(scale, scale, 1);
      hotspot.marker.material.opacity = 0.65 + 0.25 * Math.sin(timeSeconds * 2 + hotspot.pulse);
    }
  }

  /** Hide a hotspot's marker (its item was picked up, its job is done). */
  hideMarker(id) {
    const hotspot = this.hotspots.find((h) => h.id === id);
    if (hotspot) hotspot.marker.visible = false;
  }

  showMarker(id) {
    const hotspot = this.hotspots.find((h) => h.id === id);
    if (hotspot) hotspot.marker.visible = true;
  }

  pick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    // 1) The glow marker nearest the click on screen wins: markers are what the
    // player aims at, and this is immune to one character standing in front of
    // another hotspot in 3D (Bram blocks the key's sightline from this camera).
    let bestMarker = null;
    let bestMarkerDistance = 70;
    let bestMarkerDepth = Infinity;
    for (const hotspot of this.hotspots) {
      if (hotspot.enabled && hotspot.enabled() === false) continue;
      if (!hotspot.marker.visible) continue;
      const p = this.markerScreenPosition(hotspot, rect.width, rect.height);
      const distance = Math.hypot(p.x - x, p.y - y);
      const depth = hotspot.marker.getWorldPosition(new THREE.Vector3()).distanceTo(this.camera.position);
      // Two markers can share a screen point (the north and south prisms sit on
      // the camera's centre line): a clear screen winner takes it, a near-tie
      // goes to the nearer marker in 3D.
      const screenTie = Math.abs(distance - bestMarkerDistance) <= 1;
      if (distance < bestMarkerDistance - 1 || (screenTie && depth < bestMarkerDepth)) {
        bestMarker = hotspot;
        bestMarkerDistance = distance;
        bestMarkerDepth = depth;
      }
    }
    if (bestMarker) return bestMarker;
    // 2) Otherwise the nearest 3D hit wins: the lamp overlaps the gull on
    // screen, and the prisms are children of the lamp, so list order alone
    // would always pick the lamp. A hotspot's glow marker counts too.
    this.pointer.x = (x / rect.width) * 2 - 1;
    this.pointer.y = -(y / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    let best = null;
    let bestDistance = Infinity;
    for (const hotspot of this.hotspots) {
      if (hotspot.enabled && hotspot.enabled() === false) continue;
      if (!hotspot.marker.visible) continue;
      const hits = this.raycaster.intersectObjects([hotspot.target, hotspot.marker], true);
      if (hits.length > 0 && hits[0].distance <= bestDistance) {
        // Ties go to the later hotspot: a prism (or the lever) is part of the lamp
        // group, so it must win over the lamp itself at the same distance.
        best = hotspot;
        bestDistance = hits[0].distance;
      }
    }
    return best;
  }

  /** Screen position of a hotspot's glow marker. */
  markerScreenPosition(hotspot, width, height) {
    const anchor = new THREE.Vector3();
    hotspot.marker.getWorldPosition(anchor);
    anchor.project(this.camera);
    return {
      x: ((anchor.x + 1) / 2) * width,
      y: ((1 - anchor.y) / 2) * height,
      visible: anchor.z < 1,
    };
  }

  /** Screen position of a hotspot's glow marker (for tests and screenshots).
   * The marker is what the player aims at, so it is the honest click target:
   * projecting a group's origin can land on feet or floor and miss the body. */
  screenPosition(id, width, height) {
    const hotspot = this.hotspots.find((h) => h.id === id);
    if (!hotspot) return null;
    return this.markerScreenPosition(hotspot, width, height);
  }

  bindEvents(tooltip, onHoverChange) {
    this.canvas.addEventListener('pointermove', (event) => {
      const hotspot = this.pick(event.clientX, event.clientY);
      if (hotspot !== this.hovered) {
        this.hovered = hotspot;
        onHoverChange(hotspot);
      }
      if (hotspot) {
        tooltip.style.display = 'block';
        tooltip.style.left = `${event.clientX + 14}px`;
        tooltip.style.top = `${event.clientY + 12}px`;
        tooltip.textContent = hotspot.label;
        this.canvas.style.cursor = 'pointer';
      } else {
        tooltip.style.display = 'none';
        this.canvas.style.cursor = 'default';
      }
    });
    this.canvas.addEventListener('pointerleave', () => {
      tooltip.style.display = 'none';
      this.hovered = null;
      this.canvas.style.cursor = 'default';
    });
    this.canvas.addEventListener('click', (event) => {
      const hotspot = this.pick(event.clientX, event.clientY);
      if (hotspot) this.onArrive(hotspot);
    });
  }
}
