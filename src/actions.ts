import * as THREE from 'three';
import { allPlaces } from './data/resume';
import { flightCurve, journeyCentre, viewYaw } from './geo';
import { arrival, cam, flight, hero, landingPoint, mapView, useGame } from './store';
import { chime, click } from './ui/sound';

/** Start an autopilot trip to a place (index into allPlaces): lift-off cinematic, then the flight. */
export function flyTo(i: number) {
  click();
  if (useGame.getState().mapMode) leaveMap(true);
  const target = landingPoint(i);
  if (hero.pos.distanceTo(target) < 2) { arrive(i); return; }
  flight.phase = 'takeoff';
  flight.t = 0;
  flight.curve = null;
  flight.target = i;
  flight.from.copy(hero.pos);
  flight.fromYaw = cam.yaw;
  flight.origin = useGame.getState().at;
  useGame.getState().set({ card: null, info: null, flyingTo: i });
}

/** Called by the controller when the lift-off cinematic ends: build the flight path. */
export function beginCruise() {
  const target = landingPoint(flight.target);
  flight.curve = flightCurve(hero.pos.clone(), target);
  flight.t = 0;
  flight.duration = THREE.MathUtils.clamp(2.6 + flight.curve.getLength() / 260, 3.2, 7.5);
  flight.phase = 'cruise';
}

/** Skip the ride: jump straight to the destination. */
export function skipFlight() {
  if (flight.phase === 'idle') return;
  const i = flight.target;
  flight.phase = 'idle';
  flight.curve = null;
  hero.pos.copy(landingPoint(i));
  hero.vel.set(0, 0, 0);
  hero.grounded = true;
  hero.teleported = true;
  arrival.near = i;
  arrive(i);
}

/**
 * Called when the character reaches a place: opens its story card.
 * `frame` swings the camera round to the façades (autopilot); flying in by hand keeps your view.
 */
export function arrive(i: number, frame = true) {
  const g = useGame.getState();
  g.visit(allPlaces[i].id);
  if (frame) {
    cam.goal = { yaw: viewYaw(i), dist: 30, pitch: 0.34 };
    hero.yaw = viewYaw(i) + Math.PI;
  }
  g.set({ at: i, card: i, cardSlide: 0, flyingTo: null, ...(window.innerWidth <= 760 ? { panel: null } : {}) });
  chime();
}

/* ---------------- Map controls (Google-Maps-style) ---------------- */

/** Rotate the view so north is up (camera yaw 0 looks toward -z = north). */
export function northUp() {
  cam.goal = { yaw: 0, dist: cam.dist, pitch: cam.pitch };
}

/** Distance that fits every place of the journey on screen, with some of India around it. */
function mapFitDist() {
  const tanH = Math.tan((50 / 2) * (Math.PI / 180));
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const pad = aspect < 1 ? 2.1 : 1.5; // portrait screens need room for the labels beside each pin
  return Math.max((journeyCentre.h * pad) / (2 * tanH), (journeyCentre.w * pad) / (2 * tanH * aspect));
}

/** 2D journey map: north-up, top-down over India, every place a clickable pin. */
export function enterMap() {
  useGame.getState().set({ mapMode: true, card: null, info: null });
  cam.maxDist = 7000;
  cam.goal = { yaw: 0, dist: mapFitDist(), pitch: 1.45 };
}

/** Back to the 3D view behind the character. `snap` skips the camera glide (used when a trip starts). */
export function leaveMap(snap = false) {
  useGame.getState().set({ mapMode: false });
  cam.maxDist = 1400;
  if (snap) { mapView.blend = 0; cam.goal = null; return; }
  cam.goal = { yaw: cam.yaw, dist: 30, pitch: 0.34 };
}

/** Toggle between the 2D journey map and the 3D chase view (button and M key). */
export function toggleTilt() {
  if (useGame.getState().mapMode) leaveMap();
  else enterMap();
}

/** Bring the camera back to the character. */
export function recenter() {
  if (useGame.getState().mapMode) { leaveMap(); return; }
  cam.goal = { yaw: cam.yaw, dist: 16, pitch: 0.3 };
}
