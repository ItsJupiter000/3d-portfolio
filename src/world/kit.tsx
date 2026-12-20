import { useCursor } from '@react-three/drei';
import { type ThreeEvent } from '@react-three/fiber';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { colliders, layoutAngle, stopPos } from '../geo';
import { useGame, type Info } from '../store';
import { click } from '../ui/sound';

/* ---------------------------------------------------------------- Night glow */
/** Materials that glow at night (windows, signs). Lighting sets their intensity every frame. */
export const nightGlow: { mat: THREE.MeshStandardMaterial; max: number }[] = [];
export function glowMat(params: THREE.MeshStandardMaterialParameters, max = 1.6) {
  const m = new THREE.MeshStandardMaterial({ ...params, emissiveIntensity: 0.05 });
  nightGlow.push({ mat: m, max });
  return m;
}

/* ---------------------------------------------------------------- Materials */
const matCache = new Map<string, THREE.MeshStandardMaterial>();
/** Shared standard material by colour (keeps draw state small). */
export function M(color: string, rough = 0.85, metal = 0) {
  const k = `${color}|${rough}|${metal}`;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
  return matCache.get(k)!;
}

/* ---------------------------------------------------------------- Signage */
const signCache = new Map<string, THREE.CanvasTexture>();
/** Text painted on a sign board — part of the architecture rather than floating labels. */
export function signTexture(text: string, bg: string, fg: string, opts: { w?: number; h?: number; weight?: number; spacing?: number; border?: string } = {}) {
  const { w = 1024, h = 160, weight = 800, spacing = 6, border } = opts;
  const key = [text, bg, fg, w, h, weight, spacing, border].join('|');
  if (signCache.has(key)) return signCache.get(key)!;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (border) { g.strokeStyle = border; g.lineWidth = h * 0.06; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1); }
  let size = h * 0.56;
  g.font = `${weight} ${size}px 'Bricolage Grotesque Variable', 'Plus Jakarta Sans Variable', Segoe UI, Arial, sans-serif`;
  (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${spacing}px`;
  while (g.measureText(text).width > w * 0.9 && size > 10) { size -= 2; g.font = `${weight} ${size}px 'Bricolage Grotesque Variable', 'Plus Jakarta Sans Variable', Segoe UI, Arial, sans-serif`; }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + size * 0.04);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  signCache.set(key, t);
  return t;
}

export function Sign({ text, size, position, rotation = [0, 0, 0], bg = '#0f172a', fg = '#ffffff', glow = 0.9, border }: { text: string; size: [number, number]; position: [number, number, number]; rotation?: [number, number, number]; bg?: string; fg?: string; glow?: number; border?: string }) {
  const m = useMemo(() => {
    const tex = signTexture(text, bg, fg, { w: 1024, h: Math.round((1024 * size[1]) / size[0]), border });
    return glowMat({ map: tex, emissive: '#ffffff', emissiveMap: tex, roughness: 0.6 }, glow);
  }, [text, bg, fg, size, glow, border]);
  return (
    <mesh position={position} rotation={rotation} material={m}>
      <planeGeometry args={size} />
    </mesh>
  );
}

/* ---------------------------------------------------------------- Windows */
const glassLit = () => glowMat({ color: '#2b3a4f', roughness: 0.15, metalness: 0.6, emissive: '#ffcf7a' }, 1.4);
const sharedGlass = { mat: null as THREE.MeshStandardMaterial | null };
function glass() { return (sharedGlass.mat ??= glassLit()); }

/**
 * A grid of framed windows on a façade plane (local XY, facing +Z).
 * Instanced: one draw call for frames, one for glass, whatever the count.
 */
export function Windows({ cols, rows, width, height, x0 = 0, y0 = 0, z = 0, w = 0.9, h = 1.3, frame = '#f8fafc', arched = false, rotY = 0 }: { cols: number; rows: number; width: number; height: number; x0?: number; y0?: number; z?: number; w?: number; h?: number; frame?: string; arched?: boolean; rotY?: number }) {
  const items = useMemo(() => {
    const out: [number, number][] = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) out.push([x0 - width / 2 + (width / cols) * (c + 0.5), y0 + (height / rows) * (r + 0.5)]);
    return out;
  }, [cols, rows, width, height, x0, y0]);
  const fill = (im: THREE.InstancedMesh | null, sx: number, sy: number, dz: number) => {
    if (!im) return;
    const m = new THREE.Matrix4();
    items.forEach(([x, y], i) => { m.compose(new THREE.Vector3(x, y, z + dz), new THREE.Quaternion(), new THREE.Vector3(sx, sy, 1)); im.setMatrixAt(i, m); });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
  };
  return (
    <group rotation-y={rotY}>
      <instancedMesh args={[undefined, M(frame, 0.6), items.length]} ref={(im) => fill(im, w + 0.18, h + 0.18, 0.02)}>
        <boxGeometry args={[1, 1, 0.08]} />
      </instancedMesh>
      <instancedMesh args={[undefined, glass(), items.length]} ref={(im) => fill(im, w, h, 0.07)}>
        <boxGeometry args={[1, 1, 0.04]} />
      </instancedMesh>
      {arched && (
        <instancedMesh args={[undefined, M(frame, 0.6), items.length]} ref={(im) => {
          if (!im) return;
          const m = new THREE.Matrix4();
          items.forEach(([x, y], i) => { m.compose(new THREE.Vector3(x, y + h / 2 + 0.02, z + 0.04), new THREE.Quaternion(), new THREE.Vector3(w / 2 + 0.1, w / 2 + 0.1, 1)); im.setMatrixAt(i, m); });
          im.instanceMatrix.needsUpdate = true;
          im.computeBoundingSphere();
        }}>
          <circleGeometry args={[1, 16, 0, Math.PI]} />
        </instancedMesh>
      )}
    </group>
  );
}

/* ---------------------------------------------------------------- Roofs & shapes */
/** Hip roof (four sloped faces) over a w×d footprint. */
export function HipRoof({ w, d, h, y, color, overhang = 0.5 }: { w: number; d: number; h: number; y: number; color: string; overhang?: number }) {
  return (
    <group position-y={y + h / 2} scale={[(w + overhang * 2) / Math.SQRT2, h, (d + overhang * 2) / Math.SQRT2]}>
      <mesh rotation-y={Math.PI / 4} castShadow material={M(color, 0.75)}>
        <coneGeometry args={[1, 1, 4, 1]} />
      </mesh>
    </group>
  );
}

const arcadeCache = new Map<string, THREE.ExtrudeGeometry>();
/** Wall panel with a row of arched openings (colonnade look), facing +Z. */
export function arcadeGeometry(w: number, h: number, n: number, depth = 0.5) {
  const key = `${w}|${h}|${n}|${depth}`;
  if (arcadeCache.has(key)) return arcadeCache.get(key)!;
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
  const bay = w / n;
  const ow = bay * 0.62, oh = h * 0.78;
  for (let i = 0; i < n; i++) {
    const cx = -w / 2 + bay * (i + 0.5);
    const hole = new THREE.Path();
    hole.moveTo(cx - ow / 2, 0.001);
    hole.lineTo(cx + ow / 2, 0.001);
    hole.lineTo(cx + ow / 2, oh - ow / 2);
    hole.absarc(cx, oh - ow / 2, ow / 2, 0, Math.PI, false);
    hole.lineTo(cx - ow / 2, 0.001);
    s.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  arcadeCache.set(key, g);
  return g;
}

/* ---------------------------------------------------------------- Place frame */
/** Local frame for a place: buildings laid out along local −Z, façades facing +Z (towards arriving visitors). */
const PlaceCtx = createContext<{ index: number; theta: number }>({ index: 0, theta: 0 });

export function PlaceFrame({ index, children }: { index: number; children: ReactNode }) {
  const theta = useMemo(() => { const a = layoutAngle(index); return Math.atan2(-Math.cos(a), -Math.sin(a)); }, [index]);
  const p = stopPos[index];
  return (
    <PlaceCtx.Provider value={{ index, theta }}>
      <group position={[p.x, 0, p.z]} rotation-y={theta}>{children}</group>
    </PlaceCtx.Provider>
  );
}
export const usePlaceFrame = () => useContext(PlaceCtx);

const seen = new Set<string>();
/** Register a solid cylinder (local coordinates of the current place). */
export function useCollider(id: string, lx: number, lz: number, r: number, h: number) {
  const { index, theta } = useContext(PlaceCtx);
  useMemo(() => {
    const key = `${index}:${id}`;
    if (seen.has(key)) return;
    seen.add(key);
    const p = stopPos[index];
    const c = Math.cos(theta), s = Math.sin(theta);
    colliders.push({ x: p.x + lx * c + lz * s, z: p.z - lx * s + lz * c, r, h });
  }, [index, theta, id, lx, lz, r, h]);
}
export function registerWorldCollider(id: string, x: number, z: number, r: number, h: number) {
  if (seen.has(id)) return;
  seen.add(id);
  colliders.push({ x, z, r, h });
}

/** Click a building to open its details. */
export function Clickable({ info, children }: { info: Info; children: ReactNode }) {
  const [hover, setHover] = useState(false);
  useCursor(hover);
  return (
    <group
      onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHover(true); }}
      onPointerOut={() => setHover(false)}
      onClick={(e: ThreeEvent<MouseEvent>) => { if (e.delta > 6) return; e.stopPropagation(); click(); useGame.getState().set({ info }); }}
    >
      {children}
    </group>
  );
}

/* ---------------------------------------------------------------- Props */
export function PalmTree({ pos, s = 1 }: { pos: [number, number]; s?: number }) {
  return (
    <group position={[pos[0], 0, pos[1]]} scale={s}>
      <mesh position={[0.15, 2.2, 0]} rotation-z={-0.08} castShadow material={M('#9a7a5c')}><cylinderGeometry args={[0.13, 0.22, 4.4, 7]} /></mesh>
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <mesh key={k} position={[0.3 + Math.cos(k * 1.05) * 0.9, 4.3, Math.sin(k * 1.05) * 0.9]} rotation={[Math.sin(k * 1.05) * 0.55, -k * 1.05, -Math.cos(k * 1.05) * 0.55]} castShadow material={M('#6a8e55', 0.9)}>
          <boxGeometry args={[2.2, 0.05, 0.55]} />
        </mesh>
      ))}
    </group>
  );
}

export function RoundTree({ pos, s = 1, color = '#7c9a5e' }: { pos: [number, number]; s?: number; color?: string }) {
  return (
    <group position={[pos[0], 0, pos[1]]} scale={s}>
      <mesh position-y={1} castShadow material={M('#8a6a50')}><cylinderGeometry args={[0.14, 0.2, 2, 6]} /></mesh>
      <mesh position-y={2.6} castShadow material={M(color, 0.9)}><icosahedronGeometry args={[1.25, 3]} /></mesh>
    </group>
  );
}

export function Flag({ pos, h = 8 }: { pos: [number, number]; h?: number }) {
  return (
    <group position={[pos[0], 0, pos[1]]}>
      <mesh position-y={0.25} material={M('#d6d3d1')}><boxGeometry args={[1.2, 0.5, 1.2]} /></mesh>
      <mesh position-y={h / 2} castShadow material={M('#e5e7eb', 0.3, 0.7)}><cylinderGeometry args={[0.06, 0.09, h, 8]} /></mesh>
      <group position={[0.95, h - 0.65, 0]}>
        <mesh position-y={0.38} material={M('#ff9933')}><boxGeometry args={[1.8, 0.38, 0.03]} /></mesh>
        <mesh material={M('#ffffff')}><boxGeometry args={[1.8, 0.38, 0.03]} /></mesh>
        <mesh position-y={-0.38} material={M('#138808')}><boxGeometry args={[1.8, 0.38, 0.03]} /></mesh>
        <mesh position-z={0.02}><ringGeometry args={[0.1, 0.14, 24]} /><meshBasicMaterial color="#000080" /></mesh>
      </group>
    </group>
  );
}

/** Low boundary wall with a central gate opening, along local X at z. */
export function CompoundWall({ width, depth, z, gate = 6, color = '#e7e0d2' }: { width: number; depth: number; z: number; gate?: number; color?: string }) {
  const seg = (width - gate) / 2;
  const m = M(color);
  return (
    <group>
      <mesh position={[-(gate / 2 + seg / 2), 0.55, z]} material={m} castShadow><boxGeometry args={[seg, 1.1, 0.3]} /></mesh>
      <mesh position={[gate / 2 + seg / 2, 0.55, z]} material={m} castShadow><boxGeometry args={[seg, 1.1, 0.3]} /></mesh>
      <mesh position={[-width / 2, 0.55, z - depth / 2]} material={m} castShadow><boxGeometry args={[0.3, 1.1, depth]} /></mesh>
      <mesh position={[width / 2, 0.55, z - depth / 2]} material={m} castShadow><boxGeometry args={[0.3, 1.1, depth]} /></mesh>
      <mesh position={[0, 0.55, z - depth]} material={m} castShadow><boxGeometry args={[width, 1.1, 0.3]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * (gate / 2 + 0.3), 1, z]} material={M('#b45309')} castShadow><boxGeometry args={[0.6, 2, 0.6]} /></mesh>)}
    </group>
  );
}

/** Paved ground / lawn patch. */
export function Ground({ w, d, x = 0, z = 0, color, y = 0.04 }: { w: number; d: number; x?: number; z?: number; color: string; y?: number }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[x, y, z]} receiveShadow material={M(color, 0.95)}>
      <planeGeometry args={[w, d]} />
    </mesh>
  );
}
