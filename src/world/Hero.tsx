import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { arrive, beginCruise, leaveMap } from '../actions';
import { arriveR, bounds, colliders, groundHeight, journeyCentre, placePos } from '../geo';
import { arrival, cam, flight, hero, input, mapView, TAKEOFF_SECONDS, useGame, zoomBy } from '../store';
import { Character, type Rig } from './Armor';

/* ============================================================ Input hooks */
function useKeyboard() {
  useEffect(() => {
    const keys = new Set<string>();
    const sync = () => {
      const k = (a: string[]) => a.some((x) => keys.has(x));
      input.z = (k(['w', 'arrowup']) ? 1 : 0) - (k(['s', 'arrowdown']) ? 1 : 0);
      input.x = (k(['d', 'arrowright']) ? 1 : 0) - (k(['a', 'arrowleft']) ? 1 : 0);
      input.up = (k([' ', 'e']) ? 1 : 0) - (k(['q', 'c', 'control']) ? 1 : 0);
      input.boost = k(['shift']);
    };
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (useGame.getState().phase !== 'world') return;
      const key = e.key.toLowerCase();
      if (key === ' ' || key.startsWith('arrow')) e.preventDefault();
      if (key === '+' || key === '=') zoomBy(0.85);
      if (key === '-' || key === '_') zoomBy(1.18);
      keys.add(key);
      sync();
    };
    const up = (e: KeyboardEvent) => { keys.delete(e.key.toLowerCase()); sync(); };
    const blur = () => { keys.clear(); sync(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
  }, []);
}

/** Drag to orbit, wheel / pinch to zoom. */
function useCameraGestures() {
  const { gl } = useThree();
  useEffect(() => {
    const el = gl.domElement;
    const pts = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const down = (e: PointerEvent) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId);
      if (!p || useGame.getState().phase !== 'world') return;
      if (pts.size === 1) {
        cam.goal = null;
        cam.dragAt = performance.now();
        cam.yaw -= (e.clientX - p.x) * 0.006;
        cam.pitch = THREE.MathUtils.clamp(cam.pitch + (e.clientY - p.y) * 0.004, -0.15, 1.45);
      }
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) zoomBy(pinch / d);
        pinch = d;
      }
    };
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); cam.goal = null; if (useGame.getState().phase === 'world') zoomBy(1 + THREE.MathUtils.clamp(e.deltaY, -200, 200) * 0.0012); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel);
    };
  }, [gl]);
}

/* ============================================================== Controller */
const up = new THREE.Vector3(0, 1, 0);
const fwd = new THREE.Vector3();
const wish = new THREE.Vector3();
/** The home screen orbits the GEC Rajkot campus. */
const HOME_I = 2;
const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const camTarget = new THREE.Vector3();
const mapFocus = new THREE.Vector3();
const camPos = new THREE.Vector3();
const prevPos = new THREE.Vector3();
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const HERO_SCALE = 1.5;

function floorAt(x: number, z: number, _y: number) {
  return groundHeight(x, z);
}

export function Hero() {
  useKeyboard();
  useCameraGestures();
  const rig = useRef<Rig>({ root: null, body: null, legL: null, legR: null, kneeL: null, kneeR: null, armL: null, armR: null, elbowL: null, elbowR: null, head: null, flames: [] });
  const shadow = useRef<THREE.Mesh>(null);
  const anim = useRef({ walk: 0, lean: 0, air: 0 });
  const { camera } = useThree();
  if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__cam = camera;
  const viewShift = useRef(0);
  const idleT = useRef(0);
  const look = useMemo(() => new THREE.Vector3().copy(hero.pos), []);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = state.clock.elapsedTime;
    const g = useGame.getState();
    prevPos.copy(hero.pos);
    const blocked = g.recruiter;
    /** True while a cinematic owns the camera this frame. */
    let camLocked = false;

    if (g.phase === 'home') {
      // Showcase: the hero circles the GEC campus while the camera slowly orbits it.
      const c = placePos[HOME_I];
      const a = t * 0.22;
      hero.pos.set(c.x + Math.cos(a) * 30, 20 + Math.sin(t * 1.2) * 0.6, c.z + Math.sin(a) * 30);
      hero.yaw = Math.atan2(-Math.sin(a), Math.cos(a));
      hero.thrust = 0.8;
      hero.grounded = false;
      hero.speed = 20;
    } else if (flight.phase === 'takeoff') {
      // ---- Lift-off: rise on thrusters while the camera makes a full 360° orbit, like a movie shot ----
      flight.t = Math.min(1, flight.t + dt / TAKEOFF_SECONDS);
      const k = flight.t, e = ease(k);
      hero.pos.set(flight.from.x, flight.from.y + 8 * e, flight.from.z);
      const tgt = placePos[flight.target];
      const want = Math.atan2(tgt.x - hero.pos.x, tgt.z - hero.pos.z);
      hero.yaw += angleDiff(want, hero.yaw) * Math.min(1, dt * 2.5 * k);
      hero.thrust = 0.35 + 0.65 * Math.min(1, k * 2);
      hero.grounded = false;
      hero.speed = 4 * k;
      hero.vel.set(0, 0, 0);
      cam.goal = null;
      cam.yaw = flight.fromYaw + Math.PI * 2 * e;
      cam.dist = 6.5 + 3.5 * Math.sin(Math.PI * k);
      cam.pitch = 0.06 + 0.22 * k;
      camLocked = true;
      if (flight.t >= 1) { cam.yaw = Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw)); beginCruise(); }
    } else if (flight.phase === 'cruise' && flight.curve) {
      // ---- Cruise: climb through the clouds, a zoomed-out map view mid-flight, then descend into the city ----
      flight.t = Math.min(1, flight.t + dt / flight.duration);
      const u = ease(flight.t);
      flight.curve.getPoint(u, hero.pos);
      const tan = flight.curve.getTangent(Math.min(u, 0.99));
      hero.yaw = Math.atan2(tan.x, tan.z);
      hero.speed = prevPos.distanceTo(hero.pos) / Math.max(dt, 1e-3);
      hero.thrust = 1;
      hero.grounded = false;
      hero.vel.set(0, 0, 0);
      const hump = Math.sin(Math.PI * u);
      const len = flight.curve.getLength();
      cam.yaw += angleDiff(hero.yaw + Math.PI, cam.yaw) * (1 - Math.exp(-2.5 * dt));
      cam.dist = 16 + hump * THREE.MathUtils.clamp(len * 0.9, 150, 520);
      cam.pitch = 0.28 + hump * 0.72;
      camLocked = true;
      if (flight.t >= 1) {
        flight.phase = 'idle';
        flight.curve = null;
        hero.grounded = true;
        hero.speed = 0;
        arrival.near = flight.target;
        arrive(flight.target);
      }
    } else {
      // ---- Manual control, GTA style: A/D turn the character, W/S move along its facing,
      //      and the camera stays behind, so the world turns with you. ----
      const floor = floorAt(hero.pos.x, hero.pos.z, hero.pos.y);
      const height = Math.max(0, hero.pos.y - floor);
      const airborne = hero.pos.y > floor + 0.05 || (!blocked && input.up > 0);
      // Moving the character leaves the 2D map.
      if (g.mapMode && (input.x || input.z || input.up)) leaveMap();
      const turn = blocked ? 0 : input.x;
      const go = blocked ? 0 : input.z;
      hero.yaw -= turn * (airborne ? 1.8 : 2.8) * dt;
      fwd.set(Math.sin(hero.yaw), 0, Math.cos(hero.yaw));
      // Higher = faster (like a plane), so long hops between cities stay quick.
      const altBoost = 1 + Math.min(8, height / 16);
      const max = airborne ? (input.boost ? 70 : 24) * altBoost : input.boost ? 9 : 4.5;
      wish.copy(fwd).multiplyScalar(go * (go < 0 ? 0.5 : 1) * max);
      const k = airborne ? 2.2 : 10;
      hero.vel.x = THREE.MathUtils.damp(hero.vel.x, wish.x, k, dt);
      hero.vel.z = THREE.MathUtils.damp(hero.vel.z, wish.z, k, dt);
      // Let go of every control while flying and the character glides down and lands by itself.
      const idle = !blocked && input.x === 0 && input.z === 0 && input.up === 0;
      idleT.current = idle ? idleT.current + dt : 0;
      let vyTarget = blocked ? 0 : input.up * (input.boost ? 28 : 13) * (1 + height / 60);
      if (idle && idleT.current > 0.4 && height > 0.05) vyTarget = -Math.min(45, 4 + height * 0.7);
      hero.vel.y = airborne || input.up > 0 ? THREE.MathUtils.damp(hero.vel.y, vyTarget, 4, dt) : 0;
      hero.pos.addScaledVector(hero.vel, dt);
      hero.pos.x = THREE.MathUtils.clamp(hero.pos.x, bounds.minX - 400, bounds.maxX + 400);
      hero.pos.z = THREE.MathUtils.clamp(hero.pos.z, bounds.minZ - 400, bounds.maxZ + 400);
      hero.pos.y = Math.min(hero.pos.y, 900);
      for (const c of colliders) {
        if (hero.pos.y > c.h) continue;
        const dx = hero.pos.x - c.x, dz = hero.pos.z - c.z;
        const d = Math.hypot(dx, dz), r = c.r + 0.4;
        if (d < r && d > 1e-4) { hero.pos.x = c.x + (dx / d) * r; hero.pos.z = c.z + (dz / d) * r; }
      }
      const f2 = floorAt(hero.pos.x, hero.pos.z, prevPos.y);
      if (hero.pos.y <= f2) { hero.pos.y = f2; hero.vel.y = Math.max(0, hero.vel.y); }
      hero.grounded = hero.pos.y <= f2 + 0.02;
      const hs = Math.hypot(hero.vel.x, hero.vel.z);
      hero.speed = hs;
      hero.thrust = hero.grounded ? 0 : THREE.MathUtils.clamp(0.4 + hs / 60 + Math.max(0, hero.vel.y) / 15, 0, 1);

      // Chase camera: swing behind the character whenever it moves or turns (unless you just dragged the view).
      const steering = turn !== 0 || go !== 0;
      if (steering) cam.goal = null;
      if (!cam.goal && performance.now() - cam.dragAt > 1200 && (steering || hs > 2)) {
        cam.yaw += angleDiff(hero.yaw + Math.PI, cam.yaw) * (1 - Math.exp(-(turn !== 0 ? 7 : 3.5) * dt));
      }

      // Entering a city's round border (anywhere on the circle) opens its card, once per visit.
      const inside = (i: number, pad: number) => {
        const p = placePos[i];
        const dy = hero.pos.y - p.y;
        return Math.hypot(p.x - hero.pos.x, p.z - hero.pos.z) < arriveR(i) + pad && dy > -14 && dy < 80;
      };
      let n: number | null = arrival.near !== null && inside(arrival.near, 15) ? arrival.near : null;
      if (n === null) placePos.forEach((_, i) => { if (n === null && inside(i, 0)) n = i; });
      if (n !== null && n !== arrival.near && g.phase === 'world') arrive(n, false);
      arrival.near = n;
    }

    // ---- Animate the rig ----
    const r = rig.current;
    const a = anim.current;
    const fly = hero.grounded ? 0 : 1;
    a.air = THREE.MathUtils.damp(a.air, fly, 6, dt);
    const sp = Math.min(hero.speed, 60);
    a.lean = THREE.MathUtils.damp(a.lean, fly ? Math.min(1.2, sp / 30) : 0, 4, dt);
    if (hero.grounded && sp > 0.3) a.walk += dt * (4 + sp * 1.4);
    const swing = hero.grounded ? Math.sin(a.walk) * Math.min(0.7, sp * 0.18) : 0;
    if (r.body) {
      r.body.rotation.x = a.lean * 0.9;
      r.body.position.y = hero.grounded ? Math.abs(Math.sin(a.walk)) * 0.03 * Math.min(1, sp) : Math.sin(t * 2.2) * 0.04;
    }
    const dangle = Math.sin(t * 3) * 0.08 * a.air;
    if (r.legL && r.legR && r.kneeL && r.kneeR) {
      r.legL.rotation.x = swing + a.air * (0.15 + a.lean * 0.25) + dangle;
      r.legR.rotation.x = -swing + a.air * (0.05 + a.lean * 0.3) - dangle;
      r.kneeL.rotation.x = Math.max(0, -swing) * 0.8 + a.air * 0.35;
      r.kneeR.rotation.x = Math.max(0, swing) * 0.8 + a.air * 0.2;
    }
    if (r.armL && r.armR && r.elbowL && r.elbowR) {
      r.armL.rotation.x = -swing * 0.9 + a.air * a.lean * 0.9;
      r.armR.rotation.x = swing * 0.9 + a.air * a.lean * 0.9;
      r.armL.rotation.z = -0.08 - a.air * (0.35 - a.lean * 0.2);
      r.armR.rotation.z = 0.08 + a.air * (0.35 - a.lean * 0.2);
      r.elbowL.rotation.x = -0.25 - a.air * 0.2;
      r.elbowR.rotation.x = -0.25 - a.air * 0.2;
    }
    if (r.head) r.head.rotation.x = -a.lean * 0.6;
    r.flames.forEach((f, i) => {
      if (!f) return;
      const s = hero.thrust * (0.85 + Math.sin(t * 40 + i * 2) * 0.15 + Math.random() * 0.1);
      f.scale.set(Math.max(0.001, 0.6 + hero.thrust * 0.5), Math.max(0.001, s * (1 + a.lean * 0.6)), Math.max(0.001, 0.6 + hero.thrust * 0.5));
      f.visible = hero.thrust > 0.02;
    });
    if (r.root) {
      r.root.position.copy(hero.pos);
      r.root.rotation.y = hero.yaw;
    }
    if (shadow.current) {
      const floor = floorAt(hero.pos.x, hero.pos.z, hero.pos.y);
      const h = Math.max(0, hero.pos.y - floor);
      shadow.current.position.set(hero.pos.x, floor + 0.08, hero.pos.z);
      shadow.current.scale.setScalar(Math.max(0.2, 1 - h / 25));
      (shadow.current.material as THREE.MeshBasicMaterial).opacity = 0.35 * Math.max(0, 1 - h / 30);
    }

    // ---- Camera ----
    if (cam.goal && !camLocked) {
      const kk = 1 - Math.exp(-2.2 * dt);
      const dy = angleDiff(cam.goal.yaw, cam.yaw);
      cam.yaw += dy * kk;
      cam.dist += (cam.goal.dist - cam.dist) * kk;
      cam.pitch += (cam.goal.pitch - cam.pitch) * kk;
      if (Math.abs(dy) < 0.01 && Math.abs(cam.goal.dist - cam.dist) < 0.2 && Math.abs(cam.goal.pitch - cam.pitch) < 0.01) cam.goal = null;
    }
    if (g.phase === 'home') {
      cam.yaw += dt * 0.05;
      cam.pitch = 0.34;
      cam.dist = 92;
      camTarget.copy(placePos[HOME_I]).y += 6;
    } else {
      camTarget.set(hero.pos.x, hero.pos.y + 1.9, hero.pos.z);
      // 2D journey map: the view glides from the character to the centre of the journey.
      mapView.blend = THREE.MathUtils.damp(mapView.blend, g.mapMode ? 1 : 0, 2.4, dt);
      if (mapView.blend > 0.001) camTarget.lerp(mapFocus.set(journeyCentre.x, 0, journeyCentre.z), mapView.blend);
    }
    const cp = Math.cos(cam.pitch);
    camPos.set(camTarget.x + Math.sin(cam.yaw) * cp * cam.dist, camTarget.y + Math.sin(cam.pitch) * cam.dist, camTarget.z + Math.cos(cam.yaw) * cp * cam.dist);
    const groundUnderCam = floorAt(camPos.x, camPos.z, camPos.y) + 0.6;
    if (camPos.y < groundUnderCam) camPos.y = groundUnderCam;
    const snap = hero.teleported;
    // The cinematic orbit is driven exactly (no lag), everything else is smoothed.
    const lam = snap ? 1000 : flight.phase === 'takeoff' ? 30 : 9;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, camPos.x, lam, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, camPos.y, lam, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, camPos.z, lam, dt);
    look.x = THREE.MathUtils.damp(look.x, camTarget.x, lam * 1.5, dt);
    look.y = THREE.MathUtils.damp(look.y, camTarget.y, lam * 1.5, dt);
    look.z = THREE.MathUtils.damp(look.z, camTarget.z, lam * 1.5, dt);
    camera.lookAt(look);
    // Like a map app: when a side panel is open, shift the view so the character stays in the free area.
    const wide = state.size.width > 760;
    const want = !wide || g.phase !== 'world' ? 0 : (g.card !== null ? 0.2 : 0) - (g.panel !== null ? 0.2 : 0);
    viewShift.current = THREE.MathUtils.damp(viewShift.current, want, 4, dt);
    const pc = camera as THREE.PerspectiveCamera;
    // Keep depth precision sane when zoomed far out (2D map): the near plane grows with distance.
    const near = THREE.MathUtils.clamp(cam.dist * 0.012, 0.3, 40);
    if (Math.abs(pc.near - near) > near * 0.1) { pc.near = near; pc.updateProjectionMatrix(); }
    if (Math.abs(viewShift.current) > 0.002) pc.setViewOffset(state.size.width, state.size.height, viewShift.current * state.size.width, 0, state.size.width, state.size.height);
    else if (pc.view?.enabled) pc.clearViewOffset();
    hero.teleported = false;
  });

  return (
    <>
      <group ref={(gr) => { rig.current.root = gr; }} scale={HERO_SCALE}>
        <Character rig={rig} />
      </group>
      <mesh ref={shadow} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.6, 24]} />
        <meshBasicMaterial color="#000" transparent opacity={0.35} depthWrite={false} />
      </mesh>
    </>
  );
}
