import * as THREE from 'three';
import type { TimeMode } from './store';

const AHMEDABAD = { lat: 23.02, lon: 72.57 };
const rad = Math.PI / 180;

/** Approximate solar elevation/azimuth (degrees) for a date at Ahmedabad. */
export function solarPosition(date: Date) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const day = (date.getTime() - start) / 86400000;
  const decl = 23.44 * Math.sin(((360 / 365) * (day - 81)) * rad);
  const b = ((360 / 365) * (day - 81)) * rad;
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b); // minutes
  const utcH = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const solar = utcH + AHMEDABAD.lon / 15 + eot / 60;
  const H = 15 * (solar - 12) * rad;
  const phi = AHMEDABAD.lat * rad;
  const d = decl * rad;
  const el = Math.asin(Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(d) * Math.cos(phi)) + Math.PI; // from north, clockwise
  return { elevation: el / rad, azimuth: az / rad };
}

const presets: Record<Exclude<TimeMode, 'live'>, { elevation: number; azimuth: number }> = {
  dawn: { elevation: 4, azimuth: 100 },
  noon: { elevation: 40, azimuth: 225 }, // bright afternoon: long enough shadows to model the buildings
  sunset: { elevation: 2.5, azimuth: 262 },
  night: { elevation: -25, azimuth: 300 },
};

export function sunState(mode: TimeMode, date = new Date()) {
  const { elevation, azimuth } = mode === 'live' ? solarPosition(date) : presets[mode];
  const e = elevation * rad;
  const a = azimuth * rad;
  // world: east = +x, north = -z
  const dir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize();
  const day = THREE.MathUtils.smoothstep(elevation, -8, 12); // 0 night .. 1 day
  const golden = 1 - THREE.MathUtils.smoothstep(Math.abs(elevation - 3), 0, 14); // near horizon
  return { elevation, azimuth, dir, day, golden };
}

export function istTime(date = new Date()) {
  return date.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
}
