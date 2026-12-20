import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CITY_R, layoutAngle, onLand, rng, seaAngle, stopPos } from '../geo';
import { useGame } from '../store';
import { M, Sign, glowMat, registerWorldCollider } from './kit';
import { EChaiMeetup, IHub, IndiaGate, LotusTemple, QutubMinar, TechStage } from './Extras';

/* =====================================================================
 * Cities: level of detail + the town around each place + real landmarks.
 *
 * From the map you only see the land, labels and beams. As you come in, the
 * city "renders in": buildings rise out of the ground. Far cities are hidden
 * completely, which keeps the frame cheap.
 * ===================================================================== */

const CITY_RADIUS = 420;

/** Index of the city nearest to a ground point (only that city is drawn in full). */
function nearestCity(x: number, z: number) {
  let best = 0, bd = Infinity;
  stopPos.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = i; } });
  return best;
}

export function CityLOD({ index, children }: { index: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const k = useRef(0);
  const c = stopPos[index];
  useFrame(({ camera }, dt) => {
    const g = ref.current;
    if (!g) return;
    const near = nearestCity(camera.position.x, camera.position.z) === index && camera.position.distanceTo(c) < CITY_RADIUS;
    k.current = THREE.MathUtils.damp(k.current, near ? 1 : 0, near ? 1.8 : 4, Math.min(dt, 0.05));
    if (near && k.current > 0.995) k.current = 1;
    const e = 1 - Math.pow(1 - k.current, 3);
    g.scale.y = Math.max(0.001, e);
    g.visible = k.current > 0.004;
  });
  return <group ref={ref}>{children}</group>;
}

/* ------------------------------------------------------------ Layout helpers */
type Circle = { x: number; z: number; r: number };

/** Converts PlaceFrame-local coordinates (façades face +Z, buildings along -Z) to world x/z. */
function toWorld(i: number, lx: number, lz: number) {
  const a = layoutAngle(i);
  const th = Math.atan2(-Math.cos(a), -Math.sin(a));
  const p = stopPos[i];
  return { x: p.x + lx * Math.cos(th) + lz * Math.sin(th), z: p.z - lx * Math.sin(th) + lz * Math.cos(th) };
}

/** Areas the town must keep clear of: the landing pad, the main campus, and per-place extras. */
function baseReserved(i: number): Circle[] {
  const c = stopPos[i];
  const a = layoutAngle(i);
  const out: Circle[] = [
    { x: c.x, z: c.z, r: 16 },
    { ...toWorld(i, 0, -18), r: 40 },
    // keep the arrival camera's view of the campus clear
    { x: c.x + Math.cos(a + Math.PI) * 26, z: c.z + Math.sin(a + Math.PI) * 26, r: 22 },
  ];
  if (i === 1) out.push({ ...toWorld(i, -4, -40), r: 15 }); // Girnar
  if (i === 2) out.push({ ...toWorld(i, 25, -9), r: 7 }); // Creative Infoway
  if (i === 4) {
    const a = seaAngle(4);
    out.push({ x: c.x + Math.cos(a) * 14, z: c.z + Math.sin(a) * 14, r: 21 }, { x: c.x + Math.cos(a) * 22, z: c.z + Math.sin(a) * 22, r: 18 });
  }
  return out;
}

const discOnLand = (x: number, z: number, r: number) => {
  if (!onLand(x, z)) return false;
  for (let k = 0; k < 8; k++) if (!onLand(x + Math.cos((k / 8) * Math.PI * 2) * r, z + Math.sin((k / 8) * Math.PI * 2) * r)) return false;
  return true;
};
const hits = (list: Circle[], x: number, z: number, r: number) => list.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + r);

/** Direction (atan2 dz,dx) of the nearest sea within `max`, or null. */
function seaDir(x: number, z: number, max: number) {
  let best: number | null = null, bd = Infinity;
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * Math.PI * 2;
    for (let d = 2; d <= max; d += 2) if (!onLand(x + Math.cos(a) * d, z + Math.sin(a) * d)) { if (d < bd) { bd = d; best = a; } break; }
  }
  return best;
}

/** Finds an open, on-land spot for a landmark near a place. Returns the position and a yaw facing the place (or the sea). */
function findSpot(i: number, prefer: number, dmin: number, dmax: number, clear: number, reserved: Circle[], needSea = false) {
  const c = stopPos[i];
  for (let d = dmin; d <= dmax; d += 5)
    for (let k = 0; k < 30; k++) {
      const ang = prefer + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.16;
      const x = c.x + Math.cos(ang) * d, z = c.z + Math.sin(ang) * d;
      if (!discOnLand(x, z, clear) || hits(reserved, x, z, clear)) continue;
      if (needSea) {
        const s = seaDir(x, z, clear + 16);
        if (s === null) continue;
        return { x, z, yaw: Math.atan2(Math.cos(s), Math.sin(s)) };
      }
      return { x, z, yaw: Math.atan2(c.x - x, c.z - z) };
    }
  return null;
}

/* ------------------------------------------------------------ Town textures */
function windowTextures(cols: number, rows: number, seed: number) {
  const S = 128;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const a = mk(), b = mk();
  const ga = a.getContext('2d')!, gb = b.getContext('2d')!;
  ga.fillStyle = '#ffffff'; ga.fillRect(0, 0, S, S);
  ga.fillStyle = 'rgba(0,0,0,0.10)'; ga.fillRect(0, S - 10, S, 10);
  gb.fillStyle = '#000'; gb.fillRect(0, 0, S, S);
  const rand = rng(seed);
  const cw = S / cols, rh = (S - 10) / rows;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = c * cw + cw * 0.25, y = r * rh + rh * 0.22, w = cw * 0.5, h = rh * 0.5;
      ga.fillStyle = 'rgba(0,0,0,0.10)'; ga.fillRect(x - 3, y - 3, w + 6, h + 6);
      const gl = ga.createLinearGradient(0, y, 0, y + h); gl.addColorStop(0, '#8fa6b8'); gl.addColorStop(1, '#566b7d');
      ga.fillStyle = gl; ga.fillRect(x, y, w, h);
      ga.fillStyle = 'rgba(255,255,255,0.75)'; ga.fillRect(x - 3, y + h, w + 6, 3);
      if (rand() < 0.45) { gb.fillStyle = rand() < 0.8 ? '#ffd9a3' : '#dfe9ff'; gb.fillRect(x, y, w, h); }
    }
  const t1 = new THREE.CanvasTexture(a), t2 = new THREE.CanvasTexture(b);
  t1.colorSpace = t2.colorSpace = THREE.SRGBColorSpace;
  return { map: t1, emissiveMap: t2 };
}

// A small, warm palette (lime-washed plaster, sandstone, terracotta) keeps the towns calm and cohesive.
const WALLS = ['#f3e9d8', '#efdcc0', '#ead2b4', '#f6f1e7', '#e9d6c6', '#e4d9c3', '#ddd5c2', '#f0e2c9'];
const ROOFS = ['#c9775a', '#b8664c', '#d7cfc0', '#cfc6b5', '#a65f4a'];

type House = { x: number; z: number; w: number; d: number; h: number; yaw: number; wall: string; roof: string; tank: boolean };
type Tree = { x: number; z: number; s: number; c: THREE.Color };
type Seg = { x: number; z: number; yaw: number };

function planTown(i: number, reserved: Circle[], bands: { x0: number; x1: number }[], high: boolean) {
  const rand = rng(100 + i * 17);
  const c = stopPos[i];
  const a = layoutAngle(i);
  const R = CITY_R[i];
  const inBand = (x: number, m = 0) => bands.some((b) => x > b.x0 - m && x < b.x1 + m);
  const segs: Seg[] = [];
  // Radial roads inside the city circle…
  const roadAngles = [a + Math.PI, a + Math.PI / 2, a - Math.PI / 2];
  for (const ang of roadAngles) {
    for (let d = 15; d < R - 6; d += 10) {
      const x = c.x + Math.cos(ang) * d, z = c.z + Math.sin(ang) * d;
      if (!onLand(c.x + Math.cos(ang) * (d - 5), c.z + Math.sin(ang) * (d - 5)) || !onLand(c.x + Math.cos(ang) * (d + 5), c.z + Math.sin(ang) * (d + 5))) continue;
      if (hits(reserved, x, z, 2) || inBand(x, 2)) continue;
      segs.push({ x, z, yaw: Math.atan2(Math.cos(ang), Math.sin(ang)) });
    }
  }
  // …and a ring road just inside the border.
  const ringR = R - 4;
  const n = Math.round((Math.PI * 2 * ringR) / 10);
  for (let k = 0; k < n; k++) {
    const ang = (k / n) * Math.PI * 2;
    const x = c.x + Math.cos(ang) * ringR, z = c.z + Math.sin(ang) * ringR;
    if (!onLand(x, z) || hits(reserved, x, z, 2) || inBand(x, 2)) continue;
    segs.push({ x, z, yaw: Math.atan2(-Math.sin(ang), Math.cos(ang)) });
  }
  const nearRoad = (x: number, z: number, m: number) => {
    const dx = x - c.x, dz = z - c.z, r = Math.hypot(dx, dz);
    if (Math.abs(r - ringR) < m) return true;
    return roadAngles.some((ang) => {
      const along = dx * Math.cos(ang) + dz * Math.sin(ang);
      return along > 8 && Math.abs(-dx * Math.sin(ang) + dz * Math.cos(ang)) < m;
    });
  };
  const grid = new Set<string>();
  const cellKey = (x: number, z: number) => `${Math.round(x / 8)}|${Math.round(z / 8)}`;
  const houses: House[] = [];
  // Only the city itself: a modest number of houses inside the circle.
  const target = Math.round(([34, 60, 80, 120, 110, 90][i] ?? 60) * (high ? 1 : 0.6));
  const aptShare = [0.03, 0.08, 0.1, 0.22, 0.26, 0.24][i] ?? 0.1;
  for (let tries = 0; houses.length < target && tries < target * 30; tries++) {
    const r = 20 + Math.sqrt(rand()) * (R - 30), ang = rand() * Math.PI * 2;
    const x = c.x + Math.cos(ang) * r, z = c.z + Math.sin(ang) * r;
    const apt = rand() < aptShare && r > R * 0.55;
    const w = apt ? 6 + rand() * 3 : 3.5 + rand() * 2.8, d = apt ? 6 + rand() * 3 : 3.5 + rand() * 2.8;
    const rad = Math.max(w, d) * 0.6;
    if (r + rad > R - 9) continue;
    if (!discOnLand(x, z, rad) || hits(reserved, x, z, rad + 2) || nearRoad(x, z, 4 + rad) || inBand(x, rad + 3)) continue;
    const key = cellKey(x, z);
    if (grid.has(key)) continue;
    grid.add(key);
    houses.push({
      x, z, w, d,
      h: apt ? 10 + rand() * 7 : 3 + rand() * 3.4,
      yaw: a + (rand() < 0.5 ? 0 : Math.PI / 2) + (rand() - 0.5) * 0.12,
      wall: WALLS[Math.floor(rand() * WALLS.length)],
      roof: ROOFS[Math.floor(rand() * ROOFS.length)],
      tank: rand() < 0.45,
    });
  }
  // A few street trees inside, and a green belt just outside the border.
  const trees: Tree[] = [];
  const inside = high ? 60 : 30, belt = high ? 110 : 50;
  for (let tries = 0; trees.length < inside && tries < inside * 20; tries++) {
    const r = 14 + rand() * (R - 22), ang = rand() * Math.PI * 2;
    const x = c.x + Math.cos(ang) * r, z = c.z + Math.sin(ang) * r;
    if (!onLand(x, z) || hits(reserved, x, z, 1.5) || nearRoad(x, z, 3.5) || inBand(x, 2) || grid.has(cellKey(x, z))) continue;
    trees.push({ x, z, s: 0.7 + rand() * 0.8, c: new THREE.Color().setHSL(0.21 + rand() * 0.07, 0.34, 0.36 + rand() * 0.09) });
  }
  for (let tries = 0, k = 0; k < belt && tries < belt * 20; tries++) {
    const r = R + 6 + rand() * 45, ang = rand() * Math.PI * 2;
    const x = c.x + Math.cos(ang) * r, z = c.z + Math.sin(ang) * r;
    if (!onLand(x, z) || inBand(x, 2)) continue;
    trees.push({ x, z, s: 0.8 + rand() * 0.9, c: new THREE.Color().setHSL(0.22 + rand() * 0.06, 0.32, 0.34 + rand() * 0.09) });
    k++;
  }
  return { houses, trees, segs };
}

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

function Town({ i, reserved, bands = [] }: { i: number; reserved: Circle[]; bands?: { x0: number; x1: number }[] }) {
  const quality = useGame((s) => s.quality);
  const high = quality === 'high';
  const plan = useMemo(() => planTown(i, reserved, bands, high), [i, reserved, bands, high]);
  const lowHouses = useMemo(() => plan.houses.filter((h) => h.h < 9), [plan]);
  const apts = useMemo(() => plan.houses.filter((h) => h.h >= 9), [plan]);
  const mats = useMemo(() => {
    const t1 = windowTextures(2, 1, i * 3 + 1), t2 = windowTextures(3, 4, i * 3 + 2);
    return {
      house: glowMat({ map: t1.map, emissiveMap: t1.emissiveMap, emissive: '#ffffff', roughness: 0.95 }, 0.7),
      apt: glowMat({ map: t2.map, emissiveMap: t2.emissiveMap, emissive: '#ffffff', roughness: 0.95 }, 0.7),
      lamp: glowMat({ color: '#fff3d6', emissive: '#ffd58a' }, 1.6),
    };
  }, [i]);

  const fill = (list: House[], kind: 'body' | 'roof' | 'tank') => (im: THREE.InstancedMesh | null) => {
    if (!im) return;
    const l = kind === 'tank' ? list.filter((h) => h.tank) : list;
    l.forEach((h, k) => {
      q.setFromAxisAngle(Y, h.yaw);
      if (kind === 'body') { m4.compose(v.set(h.x, 0, h.z), q, sc.set(h.w, h.h, h.d)); im.setColorAt(k, col.set(h.wall)); }
      if (kind === 'roof') { m4.compose(v.set(h.x, h.h, h.z), q, sc.set(h.w + 0.3, 0.35, h.d + 0.3)); im.setColorAt(k, col.set(h.roof)); }
      if (kind === 'tank') { m4.compose(v.set(h.x + h.w * 0.22, h.h + 0.35, h.z + h.d * 0.18), q, sc.set(1, 1, 1)); }
      im.setMatrixAt(k, m4);
    });
    im.count = l.length;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
  };
  const roads = (im: THREE.InstancedMesh | null, stripe = false) => {
    if (!im) return;
    plan.segs.forEach((s, k) => {
      q.setFromAxisAngle(Y, s.yaw);
      m4.compose(v.set(s.x, stripe ? 0.075 : 0.05, s.z), q, stripe ? sc.set(0.25, 0.02, 4) : sc.set(5.5, 0.05, 10.4));
      im.setMatrixAt(k, m4);
    });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
  };
  const lamps = useMemo(() => plan.segs.filter((_, k) => k % 2 === 0).map((s, k) => {
    const side = k % 2 ? 1 : -1;
    // perpendicular offset to the kerb
    return { x: s.x + Math.cos(s.yaw) * 3.4 * side, z: s.z - Math.sin(s.yaw) * 3.4 * side };
  }), [plan]);
  const lampFill = (head: boolean) => (im: THREE.InstancedMesh | null) => {
    if (!im) return;
    lamps.forEach((l, k) => { m4.compose(v.set(l.x, head ? 5.1 : 0, l.z), q.identity(), sc.set(1, 1, 1)); im.setMatrixAt(k, m4); });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
  };
  const treeFill = (crown: boolean) => (im: THREE.InstancedMesh | null) => {
    if (!im) return;
    plan.trees.forEach((t, k) => {
      m4.compose(v.set(t.x, (crown ? 2.4 : 0.8) * t.s, t.z), q.identity(), sc.set(t.s, t.s * (crown ? 1.1 : 1), t.s));
      im.setMatrixAt(k, m4);
      if (crown) im.setColorAt(k, t.c);
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
  };
  const tanks = plan.houses.filter((h) => h.tank).length;
  const key = `${plan.houses.length}-${high}`;
  return (
    <group>
      {lowHouses.length > 0 && <instancedMesh key={`h${key}`} args={[unitBox, mats.house, lowHouses.length]} ref={fill(lowHouses, 'body')} castShadow receiveShadow />}
      {apts.length > 0 && <instancedMesh key={`a${key}`} args={[unitBox, mats.apt, apts.length]} ref={fill(apts, 'body')} castShadow receiveShadow />}
      <instancedMesh key={`r${key}`} args={[unitBox, undefined, plan.houses.length]} ref={fill(plan.houses, 'roof')} receiveShadow>
        <meshStandardMaterial roughness={0.95} />
      </instancedMesh>
      {tanks > 0 && (
        <instancedMesh key={`t${key}`} args={[undefined, undefined, tanks]} ref={fill(plan.houses, 'tank')}>
          <cylinderGeometry args={[0.45, 0.45, 0.8, 10]} />
          <meshStandardMaterial color="#e8e4dc" roughness={0.8} />
        </instancedMesh>
      )}
      {plan.segs.length > 0 && (
        <>
          <instancedMesh key={`rd${key}`} args={[unitBox, M('#77737c', 1), plan.segs.length]} ref={(im) => roads(im)} receiveShadow />
          <instancedMesh key={`st${key}`} args={[unitBox, M('#f4eee0', 0.9), plan.segs.length]} ref={(im) => roads(im, true)} />
          <instancedMesh key={`lp${key}`} args={[undefined, undefined, lamps.length]} ref={lampFill(false)}>
            <cylinderGeometry args={[0.08, 0.1, 5.2, 5]} />
            <meshStandardMaterial color="#4a4a52" roughness={0.7} />
          </instancedMesh>
          <instancedMesh key={`lh${key}`} args={[undefined, mats.lamp, lamps.length]} ref={lampFill(true)}>
            <boxGeometry args={[0.5, 0.2, 0.5]} />
          </instancedMesh>
        </>
      )}
      <instancedMesh key={`tt${plan.trees.length}`} args={[undefined, undefined, plan.trees.length]} ref={treeFill(false)} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 1.6, 5]} />
        <meshStandardMaterial color="#8a6a50" roughness={1} />
      </instancedMesh>
      <instancedMesh key={`tc${plan.trees.length}`} args={[undefined, undefined, plan.trees.length]} ref={treeFill(true)} castShadow receiveShadow>
        <icosahedronGeometry args={[1.15, 3]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
    </group>
  );
}

/* ================================================================ Landmarks */

/** Onion dome profile (lathe), base at y = 0. */
const onionCache = new Map<string, THREE.LatheGeometry>();
function onion(r: number, h: number) {
  const k = `${r}|${h}`;
  if (!onionCache.has(k)) {
    const p = [[0, 0], [0.86, 0], [1, 0.16], [0.97, 0.36], [0.68, 0.6], [0.3, 0.8], [0.1, 0.93], [0.04, 1]].map(([x, y]) => new THREE.Vector2(x * r, y * h));
    onionCache.set(k, new THREE.LatheGeometry(p, 20));
  }
  return onionCache.get(k)!;
}

/** Mahabat Maqbara, Junagadh: ivory mausoleum, onion domes, arched façades and minarets wrapped by spiral staircases. */
function MahabatMaqbara({ x, z, yaw }: { x: number; z: number; yaw: number }) {
  const stone = M('#ead9b2', 0.8), trim = M('#d9c08e', 0.7), dome = M('#e3cf9f', 0.55), dark = M('#6b5638', 0.9);
  const spiral = useMemo(() => {
    const pts = Array.from({ length: 120 }, (_, k) => { const t = k / 119; const a = t * Math.PI * 2 * 4; return new THREE.Vector3(Math.cos(a) * 1.15, 1.2 + t * 12.4, Math.sin(a) * 1.15); });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.22, 6, false);
  }, []);
  registerWorldCollider('maqbara', x, z, 9, 17);
  return (
    <group position={[x, 0, z]} rotation-y={yaw}>
      <mesh position-y={0.6} receiveShadow castShadow material={trim}><boxGeometry args={[17, 1.2, 17]} /></mesh>
      <mesh position-y={5.2} castShadow material={stone}><boxGeometry args={[7.6, 8, 7.6]} /></mesh>
      {[0, 1, 2, 3].map((k) => (
        <group key={k} rotation-y={(k * Math.PI) / 2}>
          <mesh position={[0, 1.2, 4.3]} castShadow material={stone} geometry={arcade(9.2, 7.4, 3, 0.45)} />
          <mesh position={[0, 4, 3.83]} material={dark}><boxGeometry args={[7.4, 5.4, 0.04]} /></mesh>
        </group>
      ))}
      <mesh position-y={9.4} material={trim}><boxGeometry args={[10, 0.5, 10]} /></mesh>
      <mesh position-y={10.4} material={stone}><cylinderGeometry args={[3, 3.2, 1.6, 20]} /></mesh>
      <mesh position-y={11.2} castShadow material={dome} geometry={onion(3.4, 5.8)} />
      <mesh position-y={17.3} material={M('#c9a24a', 0.4, 0.6)}><coneGeometry args={[0.18, 1.4, 8]} /></mesh>
      {/* corner chhatris */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], k) => (
        <group key={k} position={[sx * 3.8, 9.65, sz * 3.8]}>
          {[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([cx, cz], j) => <mesh key={j} position={[cx, 0.8, cz]} material={stone}><cylinderGeometry args={[0.1, 0.1, 1.6, 6]} /></mesh>)}
          <mesh position-y={1.65} material={trim}><boxGeometry args={[1.5, 0.2, 1.5]} /></mesh>
          <mesh position-y={1.75} material={dome} geometry={onion(0.85, 1.6)} />
        </group>
      ))}
      {/* minarets with spiral staircases */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], k) => (
        <group key={k} position={[sx * 7.4, 1.2, sz * 7.4]}>
          <mesh position-y={7.2} castShadow material={stone}><cylinderGeometry args={[0.62, 0.8, 14.4, 12]} /></mesh>
          <mesh material={trim} geometry={spiral} position-y={-1.2} />
          {[5, 10].map((y) => <mesh key={y} position-y={y} rotation-x={Math.PI / 2} material={trim}><torusGeometry args={[0.95, 0.14, 6, 16]} /></mesh>)}
          <mesh position-y={14.5} material={trim}><cylinderGeometry args={[1.05, 1.05, 0.3, 12]} /></mesh>
          <mesh position-y={14.6} material={dome} geometry={onion(0.95, 2)} />
        </group>
      ))}
      <Sign text="MAHABAT MAQBARA" size={[6, 0.7]} position={[0, 0.65, 8.52]} bg="#c8ae7a" fg="#4a3720" glow={0.4} />
    </group>
  );
}

const arcadeMemo = new Map<string, THREE.ExtrudeGeometry>();
/** Wall with arched openings (shape in XY, extruded along +Z). */
function arcade(w: number, h: number, n: number, depth: number) {
  const k = `${w}|${h}|${n}|${depth}`;
  if (arcadeMemo.has(k)) return arcadeMemo.get(k)!;
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
  const bay = w / n, ow = bay * 0.56, oh = h * 0.74;
  for (let j = 0; j < n; j++) {
    const cx = -w / 2 + bay * (j + 0.5);
    const hole = new THREE.Path();
    hole.moveTo(cx - ow / 2, 0.35); hole.lineTo(cx + ow / 2, 0.35); hole.lineTo(cx + ow / 2, oh - ow / 2);
    hole.absarc(cx, oh - ow / 2, ow / 2, 0, Math.PI, false); hole.lineTo(cx - ow / 2, 0.35);
    s.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -depth);
  arcadeMemo.set(k, g);
  return g;
}

/** Gateway of India, Mumbai: basalt arch with four corner turrets, facing the harbour. */
function GatewayOfIndia({ x, z, yaw }: { x: number; z: number; yaw: number }) {
  const basalt = M('#c8a56a', 0.85), trim = M('#b48f55', 0.8), shade = M('#5c4630', 0.95);
  registerWorldCollider('gateway', x, z, 9, 16);
  return (
    <group position={[x, 0, z]} rotation-y={yaw}>
      <mesh position-y={0.4} receiveShadow castShadow material={M('#9c958a', 0.9)}><boxGeometry args={[26, 0.8, 16]} /></mesh>
      {/* central arch block (two arched faces + side walls) */}
      <mesh position={[0, 0.8, 3.2]} castShadow material={basalt} geometry={arcade(10.4, 13.6, 1, 0.8)} />
      <mesh position={[0, 0.8, -2.4]} castShadow material={basalt} geometry={arcade(10.4, 13.6, 1, 0.8)} />
      {[-1, 1].map((s) => <mesh key={s} position={[s * 4.8, 7.6, 0]} castShadow material={basalt}><boxGeometry args={[0.8, 13.6, 4.8]} /></mesh>)}
      <mesh position={[0, 12.2, 0.4]} material={shade}><boxGeometry args={[8.8, 0.5, 5.2]} /></mesh>
      <mesh position={[0, 14.8, 0.4]} castShadow material={trim}><boxGeometry args={[11.4, 1.2, 7]} /></mesh>
      <mesh position={[0, 15.7, 0.4]} material={basalt}><boxGeometry args={[10.6, 0.6, 6.4]} /></mesh>
      <mesh position={[0, 16, 0.4]} scale={[1, 0.45, 1]} material={basalt}><sphereGeometry args={[2.6, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      {/* cornice bands */}
      {[5.2, 10.4].map((y) => <mesh key={y} position={[0, y, 0.4]} material={trim}><boxGeometry args={[11, 0.35, 6.9]} /></mesh>)}
      {/* corner turrets */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], k) => (
        <group key={k} position={[sx * 5.7, 0.8, 0.4 + sz * 3.3]}>
          <mesh position-y={8.6} castShadow material={basalt}><cylinderGeometry args={[1.05, 1.2, 17.2, 8]} /></mesh>
          {[6, 12].map((y) => <mesh key={y} position-y={y} material={trim}><cylinderGeometry args={[1.35, 1.35, 0.35, 8]} /></mesh>)}
          <mesh position-y={17.2} material={trim}><cylinderGeometry args={[1.4, 1.4, 0.4, 8]} /></mesh>
          <mesh position-y={17.4} material={basalt} geometry={onion(1.15, 2.2)} />
        </group>
      ))}
      {/* side wings with smaller arches */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 9.6, 0.8, 0]}>
          <mesh position={[0, 0, 2.4]} castShadow material={basalt} geometry={arcade(5.6, 8.4, 1, 0.6)} />
          <mesh position={[0, 0, -1.8]} castShadow material={basalt} geometry={arcade(5.6, 8.4, 1, 0.6)} />
          <mesh position={[0, 4.2, 0.3]} material={shade}><boxGeometry args={[5, 8.2, 3.6]} /></mesh>
          <mesh position={[0, 8.8, 0.3]} material={trim}><boxGeometry args={[6, 0.8, 5.2]} /></mesh>
        </group>
      ))}
      {/* steps down to the water */}
      {[0, 1, 2].map((k) => <mesh key={k} position={[0, 0.2 - k * 0.25, 8.4 + k * 0.9]} material={M('#8e877b', 0.9)}><boxGeometry args={[12, 0.3, 0.9]} /></mesh>)}
    </group>
  );
}

/** Sabarmati riverfront with the kite-roofed Atal Bridge, Ahmedabad. */
function Riverfront({ rx, cz }: { rx: number; cz: number }) {
  const water = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2f7fb3', roughness: 0.18, metalness: 0.15 }), []);
  const bridge = useMemo(() => {
    const L = 46;
    const top = (x: number) => 4.6 + 3 * Math.sin((Math.PI * (x + L / 2)) / L);
    const chord = (f: (x: number) => THREE.Vector3) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, k) => f(-L / 2 + (L * k) / 23))), 48, 0.22, 6, false);
    const parts = [
      chord((x) => new THREE.Vector3(x, top(x) + 0.6, 0)),
      chord((x) => new THREE.Vector3(x, 3 + (top(x) - 3) * 0.55, 3)),
      chord((x) => new THREE.Vector3(x, 3 + (top(x) - 3) * 0.55, -3)),
      chord((x) => new THREE.Vector3(x, 3, 2.5)),
      chord((x) => new THREE.Vector3(x, 3, -2.5)),
    ];
    // diagonal members
    for (let k = 0; k <= 18; k++) {
      const x = -L / 2 + (L * k) / 18;
      for (const s of [-1, 1]) {
        const a = new THREE.Vector3(x, top(x) + 0.6, 0), b = new THREE.Vector3(x + (k % 2 ? 1.3 : -1.3), 3 + (top(x) - 3) * 0.55, 3 * s);
        const c2 = new THREE.Vector3(x, 3, 2.5 * s);
        for (const [p0, p1] of [[a, b], [b, c2]] as const) {
          const len = p0.distanceTo(p1);
          const g = new THREE.CylinderGeometry(0.1, 0.1, len, 5);
          g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize())));
          g.translate((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2);
          parts.push(g as unknown as THREE.TubeGeometry);
        }
      }
    }
    const steel = mergeGeometries(parts.map((p) => p.toNonIndexed()));
    // Kite-coloured fabric panels between the top chord and the side chords.
    const KITE = ['#e8789f', '#f0b45a', '#6fbfdc', '#9fcf7a', '#e9876a', '#a98fd6'];
    const pos: number[] = [], colr: number[] = [];
    const n = 16;
    for (let k = 0; k < n; k++) {
      const x0 = -L / 2 + (L * k) / n + 0.3, x1 = -L / 2 + (L * (k + 1)) / n - 0.3;
      for (const s of [-1, 1]) {
        const A = [x0, top(x0) + 0.6, 0], B = [x1, top(x1) + 0.6, 0], C = [x1, 3 + (top(x1) - 3) * 0.55, 3 * s], D = [x0, 3 + (top(x0) - 3) * 0.55, 3 * s];
        pos.push(...A, ...B, ...C, ...A, ...C, ...D);
        const cc = new THREE.Color(KITE[(k + (s > 0 ? 0 : 3)) % KITE.length]);
        for (let j = 0; j < 6; j++) colr.push(cc.r, cc.g, cc.b);
      }
    }
    const fabric = new THREE.BufferGeometry();
    fabric.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    fabric.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    fabric.computeVertexNormals();
    return { steel, fabric, L };
  }, []);
  const fabricMat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, transparent: true, opacity: 0.9, emissive: '#331a10', emissiveIntensity: 0.4 }), []);
  const deckGlow = useMemo(() => glowMat({ color: '#e5e7eb', emissive: '#bfe3ff' }, 2), []);
  return (
    <group>
      {/* river + promenades, running north–south through the city like the Sabarmati */}
      <mesh position={[rx, 0.06, cz]} rotation-x={-Math.PI / 2} material={water} receiveShadow><planeGeometry args={[26, 460]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[rx + s * 16.5, 0.08, cz]} rotation-x={-Math.PI / 2} material={M('#d6cfc2', 0.9)} receiveShadow><planeGeometry args={[7, 460]} /></mesh>
          <mesh position={[rx + s * 13.1, 0.35, cz]} material={M('#a9a294', 0.9)}><boxGeometry args={[0.4, 0.6, 460]} /></mesh>
        </group>
      ))}
      <group position={[rx, 0, cz]}>
        <mesh geometry={bridge.steel} material={M('#e3e6ea', 0.35, 0.6)} castShadow />
        <mesh geometry={bridge.fabric} material={fabricMat} />
        <mesh position-y={2.9} castShadow receiveShadow material={M('#9aa0a8', 0.7)}><boxGeometry args={[bridge.L, 0.4, 5.4]} /></mesh>
        <mesh position-y={2.62} material={deckGlow}><boxGeometry args={[bridge.L, 0.08, 4]} /></mesh>
        {[-11, 11].map((x) => <mesh key={x} position={[x, 1.2, 0]} material={M('#8d8a83')}><cylinderGeometry args={[0.7, 0.9, 3, 10]} /></mesh>)}
        <Sign text="ATAL BRIDGE" size={[4, 0.6]} position={[0, 3.25, 2.75]} bg="#1f2937" fg="#ffd166" glow={1.2} />
      </group>
    </group>
  );
}

/** GEC Rajkot extras: the central library and the green road sign on the Mavdi–Kankot road. */
function GecExtras({ lib, signPos }: { lib: { x: number; z: number; yaw: number } | null; signPos: { x: number; z: number; yaw: number } }) {
  const glass = useMemo(() => glowMat({ color: '#9cc9e8', roughness: 0.1, metalness: 0.5, emissive: '#cde8ff' }, 0.9), []);
  if (lib) registerWorldCollider('gec-lib', lib.x, lib.z, 8, 9);
  return (
    <>
      {lib && (
        <group position={[lib.x, 0, lib.z]} rotation-y={lib.yaw}>
          <mesh position-y={4} castShadow receiveShadow material={M('#efe6d2', 0.85)}><boxGeometry args={[16, 8, 9]} /></mesh>
          <mesh position={[0, 4, 4.55]} material={glass}><boxGeometry args={[9, 6.4, 0.1]} /></mesh>
          {[-3, 0, 3].map((x) => <mesh key={x} position={[x, 4, 4.62]} material={M('#7c2d12')}><boxGeometry args={[0.25, 6.6, 0.1]} /></mesh>)}
          <mesh position-y={8.2} material={M('#7c2d12', 0.8)}><boxGeometry args={[16.6, 0.5, 9.6]} /></mesh>
          <Sign text="CENTRAL LIBRARY" size={[7, 0.7]} position={[0, 8.2, 4.82]} bg="#7c2d12" fg="#fde68a" glow={0.8} />
          {[-1, 1].map((s) => <mesh key={s} position={[s * 6.2, 1.2, 5.6]} castShadow material={M('#e7e0d2')}><boxGeometry args={[2, 2.4, 2]} /></mesh>)}
        </group>
      )}
      <group position={[signPos.x, 0, signPos.z]} rotation-y={signPos.yaw}>
        {[-1.6, 1.6].map((x) => <mesh key={x} position={[x, 1.8, 0]} material={M('#94a3b8', 0.4, 0.6)}><cylinderGeometry args={[0.09, 0.09, 3.6, 6]} /></mesh>)}
        <mesh position-y={3.6} material={M('#0f7a3c', 0.6)}><boxGeometry args={[4.2, 1.5, 0.08]} /></mesh>
        <Sign text="MAVDI – KANKOT ROAD" size={[3.9, 0.55]} position={[0, 3.6, 0.05]} bg="#0f7a3c" fg="#ffffff" glow={0.6} />
      </group>
    </>
  );
}

/* ================================================================ Per-place city */
export function City({ i }: { i: number }) {
  const setup = useMemo(() => {
    const reserved = baseReserved(i);
    const a = layoutAngle(i);
    const c = stopPos[i];
    type At = { x: number; z: number; yaw: number } | null;
    const out: { ihub?: At; echai?: At; tech?: At; indiaGate?: At; qutub?: At; lotus?: At; maq?: { x: number; z: number; yaw: number } | null; gate?: { x: number; z: number; yaw: number } | null; river?: { rx: number; cz: number }; lib?: { x: number; z: number; yaw: number } | null; roadSign?: { x: number; z: number; yaw: number } } = {};
    const bands: { x0: number; x1: number }[] = [];
    if (i === 1) {
      out.maq = findSpot(i, a + Math.PI * 0.62, 50, CITY_R[1] - 16, 12, reserved);
      if (out.maq) reserved.push({ x: out.maq.x, z: out.maq.z, r: 13 });
    }
    if (i === 2) {
      out.lib = findSpot(i, a + Math.PI / 2, 50, CITY_R[2] - 16, 10, reserved);
      if (out.lib) reserved.push({ x: out.lib.x, z: out.lib.z, r: 11 });
      const f = a + Math.PI;
      out.roadSign = { x: c.x + Math.cos(f) * 30 + Math.cos(f + Math.PI / 2) * 4.5, z: c.z + Math.sin(f) * 30 + Math.sin(f + Math.PI / 2) * 4.5, yaw: Math.atan2(Math.cos(f), Math.sin(f)) + Math.PI };
    }
    if (i === 3) {
      // Put the river on whichever side keeps it clear of the campus.
      const camp = toWorld(i, 0, -18);
      const rx = Math.abs(c.x + 72 - camp.x) > Math.abs(c.x - 72 - camp.x) ? c.x + 72 : c.x - 72;
      out.river = { rx, cz: c.z };
      bands.push({ x0: rx - 22, x1: rx + 22 });
      // The city's startup & tech community, spread around the work campus.
      const place = (pref: number, clear: number) => {
        const sp = findSpot(i, pref, 38, CITY_R[3] - 14, clear, reserved);
        if (sp && !bands.some((b) => sp.x > b.x0 - clear && sp.x < b.x1 + clear)) { reserved.push({ x: sp.x, z: sp.z, r: clear + 3 }); return sp; }
        return null;
      };
      out.ihub = place(a + Math.PI / 2, 13);
      out.echai = place(a - Math.PI / 2, 10);
      out.tech = place(a + Math.PI * 0.85, 10) ?? place(a - Math.PI * 0.85, 10);
    }
    if (i === 5) {
      out.indiaGate = findSpot(i, a + Math.PI / 2, 42, CITY_R[5] - 18, 16, reserved);
      if (out.indiaGate) reserved.push({ x: out.indiaGate.x, z: out.indiaGate.z, r: 18 });
      out.qutub = findSpot(i, a - Math.PI / 2, 38, CITY_R[5] - 14, 6, reserved);
      if (out.qutub) reserved.push({ x: out.qutub.x, z: out.qutub.z, r: 8 });
      out.lotus = findSpot(i, a + Math.PI * 0.8, 40, CITY_R[5] - 16, 14, reserved) ?? findSpot(i, a - Math.PI * 0.8, 40, CITY_R[5] - 16, 14, reserved);
      if (out.lotus) reserved.push({ x: out.lotus.x, z: out.lotus.z, r: 15 });
    }
    if (i === 4) {
      const s = seaAngle(4);
      out.gate = findSpot(i, s + 1.3, 30, CITY_R[4] - 16, 11, reserved, true) ?? findSpot(i, s - 1.3, 30, CITY_R[4] - 16, 11, reserved, true);
      if (out.gate) reserved.push({ x: out.gate.x, z: out.gate.z, r: 14 });
    }
    return { reserved, bands, ...out };
  }, [i]);
  return (
    <>
      <Town i={i} reserved={setup.reserved} bands={setup.bands} />
      {setup.maq && <MahabatMaqbara {...setup.maq} />}
      {setup.river && <Riverfront {...setup.river} />}
      {i === 2 && setup.roadSign && <GecExtras lib={setup.lib ?? null} signPos={setup.roadSign} />}
      {setup.gate && <GatewayOfIndia {...setup.gate} />}
      {setup.ihub && <IHub {...setup.ihub} />}
      {setup.echai && <EChaiMeetup {...setup.echai} />}
      {setup.tech && <TechStage {...setup.tech} />}
      {setup.indiaGate && <IndiaGate {...setup.indiaGate} />}
      {setup.qutub && <QutubMinar {...setup.qutub} />}
      {setup.lotus && <LotusTemple {...setup.lotus} />}
    </>
  );
}
