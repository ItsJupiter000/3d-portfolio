import * as THREE from 'three';
import { create } from 'zustand';
import { placePos, stopPos } from './geo';

export type Phase = 'home' | 'world';
export type TimeMode = 'live' | 'dawn' | 'noon' | 'sunset' | 'night';
export type Panel = 'experience' | 'projects' | 'skills' | 'education';
export type Info = { title: string; subtitle?: string; body: string[]; link?: string; tech?: string[] };

type State = {
  phase: Phase;
  guided: boolean;
  quality: 'high' | 'low';
  timeMode: TimeMode;
  visited: string[];
  /** Index into allPlaces whose card is open (route stops first, the remote island last). */
  card: number | null;
  cardSlide: number;
  info: Info | null;
  /** Index into allPlaces we are flying to (autopilot). */
  flyingTo: number | null;
  recruiter: boolean;
  /** Left-side section panel. */
  panel: Panel | null;
  /** The place you last arrived at (drives the previous / current / next bar). */
  at: number | null;
  /** 2D journey map: a top-down view of India with every place as a clickable pin. */
  mapMode: boolean;
  set: (p: Partial<State>) => void;
  visit: (id: string) => void;
};

export const useGame = create<State>((set, get) => ({
  phase: 'home',
  guided: true,
  quality: (() => {
    if (typeof window === 'undefined') return 'high';
    const q = new URLSearchParams(location.search).get('quality');
    if (q === 'low' || q === 'high') return q;
    return window.innerWidth < 800 || (navigator.hardwareConcurrency ?? 8) <= 4 ? 'low' : 'high';
  })(),
  timeMode: 'noon',
  visited: [],
  card: null,
  cardSlide: 0,
  info: null,
  flyingTo: null,
  recruiter: false,
  panel: null,
  at: null,
  mapMode: false,
  set: (p) => set(p),
  visit: (id) => { if (!get().visited.includes(id)) set({ visited: [...get().visited, id] }); },
}));

/** The character. Mutable per-frame state, kept outside React. */
export const hero = {
  pos: stopPos[0].clone(),
  vel: new THREE.Vector3(),
  yaw: 0, // facing: forward = (sin yaw, 0, cos yaw)
  grounded: true,
  thrust: 0, // 0..1, drives the jetpack flame
  speed: 0,
  teleported: true,
};

/** Movement input, written by the keyboard and the on-screen controls. x: right, z: forward. */
export const input = { x: 0, z: 0, up: 0, boost: false };

/** Orbit camera, written by drag / wheel / pinch / zoom buttons. */
export const cam = {
  yaw: Math.PI, pitch: 0.3, dist: 13, minDist: 4, maxDist: 1400,
  goal: null as null | { yaw: number; dist: number; pitch: number },
  /** Last time (ms) the user dragged the view; the chase camera waits a moment before re-centring. */
  dragAt: 0,
};

export function zoomBy(factor: number) {
  cam.dist = THREE.MathUtils.clamp(cam.dist * factor, cam.minDist, cam.maxDist);
}

/**
 * Autopilot trip, advanced by the Hero controller:
 *  takeoff (lift-off + a 360° cinematic orbit) → cruise (climb through clouds, map view, descend).
 */
export const flight = {
  phase: 'idle' as 'idle' | 'takeoff' | 'cruise',
  curve: null as THREE.QuadraticBezierCurve3 | null,
  /** 0..1 progress of the current phase. */
  t: 0,
  duration: 1,
  target: -1,
  from: new THREE.Vector3(),
  fromYaw: 0,
  /** Place index the trip started from (for the journey bar). */
  origin: null as number | null,
};
export const TAKEOFF_SECONDS = 2.6;

/** 0..1 blend of the camera's focus from the character to the centre of the journey map. */
export const mapView = { blend: 0 };

/** Index of the place the character is currently standing at (arrival detection). */
export const arrival = { near: 0 as number | null };

export function landingPoint(i: number) {
  const p = placePos[i];
  return new THREE.Vector3(p.x, p.y, p.z);
}

// Dev-only handle for debugging in the browser console.
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as Record<string, unknown>).__game = { useGame, hero, cam, flight, input, arrival, mapView };
