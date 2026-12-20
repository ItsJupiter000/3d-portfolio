import * as THREE from 'three';
import geoData from './data/geo.json';
import { allPlaces, stops } from './data/resume';

type Ring = [number, number][];
export const geo = geoData as unknown as {
  india: Ring[];
  states: { name: string; rings: Ring[] }[];
  neighbours: Ring[];
};

/**
 * World units per degree. The map is real (true lat/lon positions and shape).
 * Buildings are game-sized; the map is big enough that cities sit apart, and
 * travel uses a cinematic climb → map view → descent, so it stays quick.
 */
export const SCALE = 160;
/** How much bigger the map is than the original 55-units-per-degree layout. */
export const MAP_K = SCALE / 55;
const LAT0 = 22;
const LON0 = 74;
const COS0 = Math.cos((LAT0 * Math.PI) / 180);

export function project(lon: number, lat: number): [number, number] {
  return [(lon - LON0) * SCALE * COS0, -(lat - LAT0) * SCALE];
}
export function unproject(x: number, z: number): [number, number] {
  return [x / (SCALE * COS0) + LON0, -z / SCALE + LAT0];
}

/** Deterministic random, so trees and mountains are identical on every visit. */
export function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const indiaRings: Ring[] = geo.india.map((r) => r.map(([lon, lat]) => project(lon, lat)));

export function pointInRing(x: number, z: number, ring: Ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function onLand(x: number, z: number) {
  for (const r of indiaRings) if (pointInRing(x, z, r)) return true;
  return false;
}

export const bounds = (() => {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const r of indiaRings)
    for (const [x, z] of r) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
  return { minX, maxX, minZ, maxZ };
})();

const v3 = (lon: number, lat: number, y = 0) => { const [x, z] = project(lon, lat); return new THREE.Vector3(x, y, z); };

/** Positions of every place on the map: the route stops first, then Delhi (remote, off the route). */
export const placePos = allPlaces.map((p) => v3(p.lon, p.lat));
/** Same array, for code that lays out a place's city (every place is a city now). */
export const stopPos = placePos;
/** How many places are on the trip route (Delhi is on the map but not a stop). */
export const ROUTE_N = stops.length;
/**
 * Each city is a round area: its border ring, the extent of its town, and the
 * zone that counts as "arrived" (Una, Junagadh, Rajkot, Ahmedabad, Mumbai, Delhi).
 */
export const CITY_R = [70, 82, 95, 110, 100, 95];
export const arriveR = (i: number) => CITY_R[i] ?? 80;

/** Centre of the journey on the map (for the 2D overview). */
export const journeyCentre = (() => {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of placePos) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); }
  return { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2, w: maxX - minX, h: maxZ - minZ };
})();

/* ------------------------------------------------------------------ Mountains */
export type Cone = { x: number; z: number; r: number; h: number; snow: boolean };
export const mountains: Cone[] = (() => {
  const rand = rng(7);
  const ranges: { lon: [number, number]; lat: [number, number]; n: number; h: [number, number]; snow: boolean }[] = [
    { lon: [74, 80.5], lat: [31.6, 35.5], n: 260, h: [10, 26], snow: true },
    { lon: [78.5, 81], lat: [29.7, 31.2], n: 70, h: [9, 22], snow: true },
    { lon: [87.8, 89], lat: [27, 28], n: 25, h: [9, 20], snow: true },
    { lon: [91.5, 97], lat: [26.9, 29], n: 90, h: [7, 16], snow: true },
    { lon: [73.6, 77], lat: [9, 18.4], n: 140, h: [2.5, 6], snow: false },
    { lon: [73.2, 76], lat: [24.4, 27.2], n: 45, h: [2, 4], snow: false },
    { lon: [92.5, 94.5], lat: [22.5, 26.5], n: 50, h: [3, 6], snow: false },
  ];
  const out: Cone[] = [];
  for (const r of ranges) {
    let placed = 0, tries = 0;
    const n = Math.round(r.n * 1.6);
    while (placed < n && tries++ < n * 30) {
      const [x, z] = project(r.lon[0] + rand() * (r.lon[1] - r.lon[0]), r.lat[0] + rand() * (r.lat[1] - r.lat[0]));
      if (!onLand(x, z)) continue;
      if (placePos.some((p) => Math.hypot(p.x - x, p.z - z) < 260)) continue;
      const h = (r.h[0] + rand() * (r.h[1] - r.h[0])) * MAP_K * 0.8;
      out.push({ x, z, h, r: h * (0.5 + rand() * 0.3), snow: r.snow && h > ((r.h[0] + r.h[1]) / 2) * MAP_K * 0.8 });
      placed++;
    }
  }
  return out;
})();

/** Height of the solid ground (land, mountains, or just above the sea) at x,z. */
export function groundHeight(x: number, z: number) {
  let h = onLand(x, z) ? 0 : -0.6;
  for (const c of mountains) {
    const d = Math.hypot(c.x - x, c.z - z);
    if (d < c.r) h = Math.max(h, c.h * (1 - d / c.r));
  }
  return h;
}

/* ------------------------------------------------------------------ Layout */
function landFraction(c: THREE.Vector3, a: number, radius = 30) {
  let land = 0, n = 0;
  for (let rr = 6; rr <= radius; rr += 4)
    for (let o = -0.8; o <= 0.8; o += 0.4) {
      n++;
      if (onLand(c.x + Math.cos(a + o) * rr, c.z + Math.sin(a + o) * rr)) land++;
    }
  return land / n;
}

/**
 * Direction (atan2(dz, dx)) in which a place's buildings are laid out: over land,
 * and roughly away from where visitors arrive, so façades face the camera.
 */
export function layoutAngle(i: number) {
  const c = stopPos[i];
  const from = i > 0 ? stopPos[i - 1] : stopPos[1];
  const away = Math.atan2(c.z - from.z, c.x - from.x) + (i > 0 ? 0 : Math.PI);
  let best = 0, bestScore = -Infinity;
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2;
    const score = landFraction(c, a) * 4 + Math.cos(a - away);
    if (score > bestScore) { bestScore = score; best = a; }
  }
  return best;
}

/** Camera yaw that looks at a place's façades from the front. */
export function viewYaw(i: number) {
  const a = layoutAngle(i);
  return Math.atan2(-Math.cos(a), -Math.sin(a));
}

/** Direction from a place towards open sea (used to moor the ship at Mumbai). */
export function seaAngle(i: number) {
  const c = stopPos[i];
  let best = 0, bestScore = Infinity;
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2;
    const f = landFraction(c, a, 26);
    if (f < bestScore) { bestScore = f; best = a; }
  }
  return best;
}

/** Circle colliders with a height (you can fly over a building, not through it). */
export const colliders: { x: number; z: number; r: number; h: number }[] = [];

/** Quadratic flight arc between two points: a nice high curve for travel and the path markers. */
export function flightCurve(a: THREE.Vector3, b: THREE.Vector3) {
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  const mid = a.clone().lerp(b, 0.5);
  // Cruise altitude grows with distance (the control point sits at twice the apex height).
  mid.y = Math.max(a.y, b.y) + THREE.MathUtils.clamp(d * 0.5, 50, 420);
  return new THREE.QuadraticBezierCurve3(a.clone(), mid, b.clone());
}
