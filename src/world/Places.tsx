import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { remote, stops } from '../data/resume';
import { seaAngle, stopPos } from '../geo';
import type { Info } from '../store';
import { City, CityLOD } from './City';
import { Clickable, CompoundWall, Flag, Ground, HipRoof, M, PalmTree, PlaceFrame, RoundTree, Sign, Windows, arcadeGeometry, glowMat, registerWorldCollider, useCollider } from './kit';

const entryInfo = (s: number, e: number): Info => {
  const x = stops[s].entries[e];
  return { title: x.title, subtitle: `${x.org} · ${x.period}`, body: x.points, link: x.link };
};

/* ===================================================================== Una */
function UnaSchool() {
  const W = 18, D = 7, F = 3.4, P = 0.6;
  useCollider('school', 0, -14, 10.5, P + 2 * F + 2.6);
  const cols = Array.from({ length: 8 }, (_, i) => -W / 2 + 1 + (i * (W - 2)) / 7);
  return (
    <Clickable info={entryInfo(0, 0)}>
      <group position={[0, 0, -14]}>
        <mesh position-y={P / 2} castShadow receiveShadow material={M('#b98d5a')}><boxGeometry args={[W + 0.6, P, D + 3.4]} /></mesh>
        <mesh position-y={P + F} castShadow receiveShadow material={M('#f3e7cc')}><boxGeometry args={[W, 2 * F, D]} /></mesh>
        <mesh position-y={P + F} material={M('#ffffff')}><boxGeometry args={[W + 0.15, 0.28, D + 0.15]} /></mesh>
        <Windows cols={7} rows={1} width={W - 1.5} height={F} y0={P} z={D / 2} w={1.1} h={1.6} frame="#ffffff" />
        <Windows cols={7} rows={1} width={W - 1.5} height={F} y0={P + F} z={D / 2} w={1.1} h={1.6} frame="#ffffff" />
        <mesh position={[0, P + 1.1, D / 2 + 0.05]} material={M('#7c4a2d', 0.6)}><boxGeometry args={[1.6, 2.2, 0.1]} /></mesh>
        {/* verandah + balcony */}
        {cols.map((x) => <mesh key={x} position={[x, P + F / 2, D / 2 + 1.5]} castShadow material={M('#ffffff', 0.6)}><cylinderGeometry args={[0.16, 0.18, F, 10]} /></mesh>)}
        <mesh position={[0, P + F + 0.1, D / 2 + 1.5]} castShadow material={M('#ffffff', 0.7)}><boxGeometry args={[W, 0.25, 3.1]} /></mesh>
        <mesh position={[0, P + F + 0.7, D / 2 + 3]} material={M('#e9d8b4')}><boxGeometry args={[W, 0.95, 0.12]} /></mesh>
        <Sign text="SHRI SWAMINARAYAN SCHOOL" size={[10, 0.8]} position={[0, P + F + 0.72, D / 2 + 3.07]} bg="#7a1f1f" fg="#fde68a" />
        <HipRoof w={W} d={D} h={2.4} y={P + 2 * F} color="#b4532a" overhang={0.7} />
      </group>
    </Clickable>
  );
}

function Una() {
  return (
    <PlaceFrame index={0}>
      <Ground w={34} d={26} z={-10} color="#a4b780" y={0.03} />
      <Ground w={3} d={6} z={-4.5} color="#d9cbb0" y={0.05} />
      <Ground w={12} d={4} x={-8} z={-3} color="#d6b37c" y={0.045} />
      <CompoundWall width={34} depth={26} z={3} gate={5} />
      <UnaSchool />
      <Flag pos={[-9, -4]} />
      {[[-14, -2], [14, -2], [-14.5, -22], [14.5, -22], [12, -7]].map((p, i) => <PalmTree key={i} pos={p as [number, number]} s={0.9 + (i % 3) * 0.12} />)}
    </PlaceFrame>
  );
}

/* ================================================================ Junagadh */
function Girnar() {
  useCollider('girnar', -4, -40, 11, 15);
  const steps = useMemo(() => Array.from({ length: 40 }, (_, i) => {
    const t = i / 40, a = t * Math.PI * 4.5, r = 10.5 * (1 - t) + 0.8;
    return [Math.cos(a) * r, t * 14.5 + 0.4, Math.sin(a) * r] as [number, number, number];
  }), []);
  return (
    <group position={[-4, 0, -40]}>
      <mesh position-y={7.5} castShadow receiveShadow material={M('#6f8a4e', 1)}><coneGeometry args={[12, 15, 10, 3]} /></mesh>
      <mesh position={[6, 4.5, 5]} castShadow material={M('#7d9456', 1)}><coneGeometry args={[7, 9, 8]} /></mesh>
      {steps.map((p, i) => <mesh key={i} position={p} material={M('#f5f5f4')}><boxGeometry args={[0.6, 0.18, 0.6]} /></mesh>)}
      <group position-y={14.6}>
        <mesh position-y={0.8} castShadow material={M('#fef3c7')}><boxGeometry args={[2.2, 1.6, 2.2]} /></mesh>
        <mesh position-y={2.4} material={M('#f97316')}><coneGeometry args={[1.3, 1.8, 8]} /></mesh>
        <mesh position-y={3.6} material={M('#dc2626')}><boxGeometry args={[0.05, 0.9, 0.5]} /></mesh>
      </group>
    </group>
  );
}

function JunagadhSchool() {
  const W = 16, D = 8, F = 3.2, P = 0.4;
  useCollider('school', 0, -14, 9.5, P + 3 * F + 1);
  useCollider('wing', W / 2 + 3, -16, 5, P + 2 * F);
  return (
    <Clickable info={entryInfo(1, 0)}>
      <group position={[0, 0, -14]}>
        <mesh position-y={P / 2} receiveShadow material={M('#cbd5e1')}><boxGeometry args={[W + 1, P, D + 4]} /></mesh>
        <mesh position-y={P + 1.5 * F} castShadow receiveShadow material={M('#f8fafc')}><boxGeometry args={[W, 3 * F, D]} /></mesh>
        <Windows cols={6} rows={3} width={W - 1} height={3 * F} y0={P} z={D / 2} w={1.6} h={1.7} frame="#334155" />
        {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[-W / 2 + 0.2 + (i * (W - 0.4)) / 6, P + 1.5 * F, D / 2 + 0.3]} castShadow material={M('#2563eb', 0.5)}><boxGeometry args={[0.28, 3 * F, 0.6]} /></mesh>)}
        <mesh position-y={P + 3 * F + 0.45} castShadow material={M('#1e3a8a')}><boxGeometry args={[W + 0.3, 0.9, D + 0.3]} /></mesh>
        <Sign text="SORATH INTERNATIONAL SCHOOL" size={[13, 0.75]} position={[0, P + 3 * F + 0.45, D / 2 + 0.17]} bg="#1e3a8a" fg="#ffffff" />
        <mesh position={[0, 3.3, D / 2 + 1.8]} castShadow material={M('#e2e8f0')}><boxGeometry args={[5, 0.22, 3.4]} /></mesh>
        {[-2.2, 2.2].map((x) => <mesh key={x} position={[x, 1.7, D / 2 + 3.2]} material={M('#94a3b8', 0.4, 0.5)}><cylinderGeometry args={[0.1, 0.1, 3.2, 8]} /></mesh>)}
        <mesh position={[0, P + 1.1, D / 2 + 0.05]} material={glowMat({ color: '#1e293b', emissive: '#93c5fd', roughness: 0.2 }, 0.8)}><boxGeometry args={[2.4, 2.2, 0.1]} /></mesh>
        {/* side wing */}
        <group position={[W / 2 + 3, 0, -2]}>
          <mesh position-y={P + F} castShadow receiveShadow material={M('#f1f5f9')}><boxGeometry args={[6, 2 * F, 10]} /></mesh>
          <Windows cols={2} rows={2} width={5} height={2 * F} y0={P} z={5} w={1.6} h={1.6} frame="#334155" />
          <mesh position-y={P + 2 * F + 0.3} material={M('#1e3a8a')}><boxGeometry args={[6.3, 0.6, 10.3]} /></mesh>
        </group>
      </group>
    </Clickable>
  );
}

function Junagadh() {
  return (
    <PlaceFrame index={1}>
      <Ground w={32} d={24} z={-10} color="#aabb86" y={0.03} />
      <Ground w={3} d={7} z={-4.5} color="#d1d5db" y={0.05} />
      <JunagadhSchool />
      <Girnar />
      {[[-12, -4], [12, -4], [-13, -20]].map((p, i) => <RoundTree key={i} pos={p as [number, number]} s={1 + (i % 2) * 0.2} />)}
    </PlaceFrame>
  );
}

/* ================================================================ GEC Rajkot */
const BRICK = '#a8462f';
const CREAM = '#efe2c6';

function GecMain() {
  const W = 14, D = 10, F = 3.8, P = 0.8, H = P + 3 * F;
  const W2 = 13, D2 = 9, H2 = P + 2 * F;
  useCollider('main', 0, -18, 8, H + 8);
  useCollider('wingL', -(W / 2 + W2 / 2 - 0.5), -19, 7.2, H2 + 1);
  useCollider('wingR', W / 2 + W2 / 2 - 0.5, -19, 7.2, H2 + 1);
  const clock = useMemo(() => glowMat({ color: '#fefae0', emissive: '#fde68a' }, 1.2), []);
  const wing = (s: number) => (
    <group key={s} position={[s * (W / 2 + W2 / 2 - 0.5), 0, -1]}>
      <mesh position-y={P / 2} receiveShadow material={M('#8a8a82')}><boxGeometry args={[W2 + 0.4, P, D2 + 0.4]} /></mesh>
      <mesh position-y={P + F} castShadow receiveShadow material={M(BRICK, 0.9)}><boxGeometry args={[W2, 2 * F, D2]} /></mesh>
      <Windows cols={5} rows={2} width={W2 - 1} height={2 * F} y0={P} z={D2 / 2} w={1.1} h={2} frame={CREAM} arched />
      <mesh position-y={P + F} material={M(CREAM)}><boxGeometry args={[W2 + 0.2, 0.3, D2 + 0.2]} /></mesh>
      <mesh position-y={H2 + 0.15} material={M(CREAM)}><boxGeometry args={[W2 + 0.4, 0.3, D2 + 0.4]} /></mesh>
      <mesh position-y={H2 + 0.6} material={M(CREAM)}><boxGeometry args={[W2, 0.6, D2]} /></mesh>
    </group>
  );
  return (
    <Clickable info={entryInfo(2, 0)}>
      <group position={[0, 0, -18]}>
        {/* central block */}
        <mesh position-y={P / 2} receiveShadow material={M('#8a8a82')}><boxGeometry args={[W + 1, P, D + 3.4]} /></mesh>
        <mesh position-y={P + 1.5 * F} castShadow receiveShadow material={M(BRICK, 0.9)}><boxGeometry args={[W, 3 * F, D]} /></mesh>
        {/* ground-floor colonnade */}
        <mesh position={[0, P, D / 2 + 1.2]} castShadow geometry={arcadeGeometry(W, F, 5, 0.6)} material={M(CREAM, 0.7)} />
        <mesh position={[0, P + F + 0.15, D / 2 + 0.9]} castShadow material={M(CREAM, 0.7)}><boxGeometry args={[W, 0.3, 1.8]} /></mesh>
        <Sign text="GOVERNMENT ENGINEERING COLLEGE · RAJKOT" size={[12.4, 0.62]} position={[0, P + F - 0.42, D / 2 + 1.82]} bg={CREAM} fg="#7c2d12" glow={0.4} />
        <Windows cols={5} rows={2} width={W - 1} height={2 * F} y0={P + F} z={D / 2} w={1.2} h={2.1} frame={CREAM} arched />
        {[P + F, P + 2 * F].map((y) => <mesh key={y} position-y={y} material={M(CREAM)}><boxGeometry args={[W + 0.25, 0.28, D + 0.25]} /></mesh>)}
        <mesh position-y={H + 0.15} material={M(CREAM)}><boxGeometry args={[W + 0.5, 0.3, D + 0.5]} /></mesh>
        <mesh position-y={H + 0.65} material={M(CREAM)}><boxGeometry args={[W, 0.7, D]} /></mesh>
        {/* clock tower */}
        <group position={[0, H, 1.5]}>
          <mesh position-y={3} castShadow material={M(BRICK, 0.9)}><boxGeometry args={[4.6, 6, 4.6]} /></mesh>
          <mesh position-y={6.15} material={M(CREAM)}><boxGeometry args={[5, 0.3, 5]} /></mesh>
          <mesh position={[0, 4, 2.31]} material={clock}><circleGeometry args={[1.25, 32]} /></mesh>
          <mesh position={[0, 4, 2.32]} rotation-z={0.6} material={M('#1f2937')}><boxGeometry args={[0.08, 1, 0.01]} /></mesh>
          <mesh position={[0, 4, 2.33]} rotation-z={-1.2} material={M('#1f2937')}><boxGeometry args={[0.08, 0.7, 0.01]} /></mesh>
          <mesh position-y={6.3} material={M(CREAM)}><cylinderGeometry args={[1.9, 2.1, 0.8, 16]} /></mesh>
          <mesh position-y={6.7} castShadow material={M(CREAM, 0.6)}><sphereGeometry args={[1.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
          <mesh position-y={9} material={M('#d4a017', 0.4, 0.6)}><coneGeometry args={[0.15, 1.1, 8]} /></mesh>
        </group>
        {wing(-1)}
        {wing(1)}
        {/* front steps */}
        {[0, 1, 2].map((k) => <mesh key={k} position={[0, 0.13 + k * 0.26, D / 2 + 3.6 - k * 0.5]} receiveShadow material={M('#cfcfc7')}><boxGeometry args={[6, 0.26, 1.4]} /></mesh>)}
      </group>
    </Clickable>
  );
}

function CreativeInfoway() {
  useCollider('cio', 25, -9, 5, 7.5);
  const glass = useMemo(() => glowMat({ color: '#9cc9e8', roughness: 0.1, metalness: 0.6, emissive: '#bfe3ff' }, 0.7), []);
  return (
    <Clickable info={entryInfo(2, 2)}>
      <group position={[25, 0, -9]} rotation-y={-0.5}>
        <mesh position-y={3.5} castShadow material={glass}><boxGeometry args={[8, 7, 6]} /></mesh>
        {[-3, -1, 1, 3].map((x) => <mesh key={x} position={[x, 3.5, 3.02]} material={M('#334155', 0.4, 0.6)}><boxGeometry args={[0.12, 7, 0.05]} /></mesh>)}
        {[2.4, 4.8].map((y) => <mesh key={y} position={[0, y, 3.02]} material={M('#334155', 0.4, 0.6)}><boxGeometry args={[8, 0.12, 0.05]} /></mesh>)}
        <mesh position-y={7.25} material={M('#1f2937')}><boxGeometry args={[8.4, 0.5, 6.4]} /></mesh>
        <Sign text="CREATIVE INFOWAY" size={[6.8, 0.42]} position={[0, 7.25, 3.21]} bg="#1f2937" fg="#fbbf24" />
      </group>
    </Clickable>
  );
}

function Rajkot() {
  useCollider('gateL', -4, -5, 0.8, 5);
  useCollider('gateR', 4, -5, 0.8, 5);
  return (
    <PlaceFrame index={2}>
      <Ground w={54} d={40} z={-15} color="#9fb27b" y={0.03} />
      <Ground w={4} d={14} z={-7} color="#d8cfbf" y={0.05} />
      <Ground w={46} d={3} z={-9.5} color="#d8cfbf" y={0.048} />
      {/* campus gate */}
      <group position={[0, 0, -5]}>
        {[-4, 4].map((x) => <mesh key={x} position={[x, 2.5, 0]} castShadow material={M(BRICK, 0.9)}><boxGeometry args={[1.4, 5, 1.4]} /></mesh>)}
        <mesh position-y={5.3} castShadow material={M(CREAM)}><boxGeometry args={[9.6, 0.9, 1]} /></mesh>
        <Sign text="GEC RAJKOT" size={[5, 0.62]} position={[0, 5.3, 0.51]} bg={CREAM} fg="#7c2d12" glow={0.5} />
      </group>
      <GecMain />
      <CreativeInfoway />
      {[-9, 9].flatMap((x) => [-9, -13].map((z) => <RoundTree key={`${x}${z}`} pos={[x, z]} s={0.9} color="#6a8e55" />))}
      {[[-24, -6], [-26, -28], [24, -26], [-14, -32], [14, -32]].map((p, i) => <RoundTree key={i} pos={p as [number, number]} s={1.1} />)}
      <Flag pos={[-6, -11]} h={7} />
    </PlaceFrame>
  );
}

/* ============================================================ SilverTouch, Ahmedabad */
function curtainWall(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const g = c.getContext('2d')!;
  const e = document.createElement('canvas');
  e.width = 256; e.height = 512;
  const ge = e.getContext('2d')!;
  ge.fillStyle = '#000'; ge.fillRect(0, 0, 256, 512);
  const grd = g.createLinearGradient(0, 0, 256, 512);
  grd.addColorStop(0, '#7fb6d6'); grd.addColorStop(1, '#3f6f93');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 512);
  const cols = 8, rows = 16;
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < cols; k++)
      if (Math.random() < 0.55) { ge.fillStyle = `hsl(${42 + Math.random() * 12},90%,${55 + Math.random() * 20}%)`; ge.fillRect(k * 32 + 3, r * 32 + 4, 26, 24); }
  g.strokeStyle = '#d7e3ea'; g.lineWidth = 3;
  for (let k = 0; k <= cols; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32, 512); g.stroke(); }
  g.lineWidth = 5;
  for (let r = 0; r <= rows; r++) { g.beginPath(); g.moveTo(0, r * 32); g.lineTo(256, r * 32); g.stroke(); }
  const map = new THREE.CanvasTexture(c);
  const em = new THREE.CanvasTexture(e);
  for (const t of [map, em]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 12, h / 24); t.anisotropy = 8; }
  map.colorSpace = em.colorSpace = THREE.SRGBColorSpace;
  return glowMat({ map, emissive: '#ffffff', emissiveMap: em, roughness: 0.12, metalness: 0.55 }, 1.2);
}

function Pods() {
  const refs = useRef<THREE.Mesh[]>([]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#9ec5ff', emissive: '#326ce5', emissiveIntensity: 1.1, roughness: 0.3, toneMapped: false }), []);
  useFrame((s, dt) => {
    const want = 3 + Math.round(2.5 + 2.5 * Math.sin(s.clock.elapsedTime * 0.3));
    refs.current.forEach((m, i) => {
      if (!m) return;
      const sc = THREE.MathUtils.damp(m.scale.x, i < want ? 1 : 0.001, 4, dt);
      m.scale.setScalar(sc);
      m.visible = sc > 0.02;
      m.rotation.y += dt * 0.5;
      m.position.y = 1.3 + Math.sin(s.clock.elapsedTime * 2 + i) * 0.12;
    });
  });
  useCollider('k8s', -15, -7, 4, 3);
  return (
    <Clickable info={{ title: 'Kubernetes in production', subtitle: 'SilverTouch · GitOps', body: ['Services ship through a 7-stage GitLab CI/CD pipeline and are synced to Kubernetes by ArgoCD.', 'The pods here scale in and out like a Horizontal Pod Autoscaler.'], tech: ['Kubernetes', 'ArgoCD', 'Docker', 'Helm', 'GitLab CI/CD'] }}>
      <group position={[-15, 0, -7]}>
        <mesh position-y={0.25} receiveShadow material={M('#326ce5', 0.5)}><cylinderGeometry args={[4, 4.2, 0.5, 7]} /></mesh>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          const r = i < 2 ? 0.9 : 2.5;
          return <mesh key={i} ref={(m) => { if (m) refs.current[i] = m; }} position={[Math.cos(a) * r, 1.3, Math.sin(a) * r]} material={mat} castShadow><boxGeometry args={[0.9, 0.9, 0.9]} /></mesh>;
        })}
      </group>
    </Clickable>
  );
}

function SilverTouch() {
  const towerMat = useMemo(() => curtainWall(11, 34), []);
  const annexMat = useMemo(() => curtainWall(8, 18), []);
  const lobby = useMemo(() => glowMat({ color: '#1e293b', roughness: 0.1, metalness: 0.5, emissive: '#fde68a' }, 1), []);
  useCollider('tower', 0, -20, 8.5, 41.5);
  useCollider('annex', 15, -24, 5.5, 23);
  return (
    <>
      <Clickable info={entryInfo(3, 0)}>
        <group position={[0, 0, -20]}>
          <mesh position-y={2.5} castShadow receiveShadow material={M('#d7d1c6', 0.7)}><boxGeometry args={[18, 5, 13]} /></mesh>
          <mesh position={[0, 1.9, 6.52]} material={lobby}><boxGeometry args={[14, 3.2, 0.08]} /></mesh>
          <mesh position={[0, 3.7, 8]} castShadow material={M('#e5e7eb', 0.4, 0.4)}><boxGeometry args={[8, 0.2, 3]} /></mesh>
          {[-3.6, 3.6].map((x) => <mesh key={x} position={[x, 1.8, 9.2]} material={M('#94a3b8', 0.3, 0.7)}><cylinderGeometry args={[0.1, 0.1, 3.6, 8]} /></mesh>)}
          <mesh position-y={5 + 17} castShadow material={towerMat}><boxGeometry args={[11, 34, 9]} /></mesh>
          {[-5.5, 5.5].map((x) => <mesh key={x} position={[x, 22, 4.5]} material={M('#e2e8f0', 0.3, 0.6)}><boxGeometry args={[0.35, 34, 0.35]} /></mesh>)}
          <mesh position-y={40} castShadow material={M('#1f2937', 0.4, 0.5)}><boxGeometry args={[11.4, 2, 9.4]} /></mesh>
          <Sign text="SILVERTOUCH" size={[9.6, 1.3]} position={[0, 40, 4.71]} bg="#1f2937" fg="#e2e8f0" glow={1.6} />
          <Sign text="SILVERTOUCH" size={[9.6, 1.3]} position={[0, 40, -4.71]} rotation={[0, Math.PI, 0]} bg="#1f2937" fg="#e2e8f0" glow={1.6} />
          <mesh position-y={41.6} material={M('#94a3b8', 0.3, 0.8)}><cylinderGeometry args={[0.08, 0.08, 3, 6]} /></mesh>
        </group>
      </Clickable>
      <Clickable info={entryInfo(3, 1)}>
        <group position={[15, 0, -24]}>
          <mesh position-y={1.5} castShadow material={M('#d7d1c6', 0.7)}><boxGeometry args={[9, 3, 9]} /></mesh>
          <mesh position-y={3 + 9} castShadow material={annexMat}><boxGeometry args={[8, 18, 8]} /></mesh>
          <mesh position-y={21.2} material={M('#1f2937')}><boxGeometry args={[8.3, 0.5, 8.3]} /></mesh>
        </group>
      </Clickable>
      <Pods />
    </>
  );
}

function Ahmedabad() {
  return (
    <PlaceFrame index={3}>
      <Ground w={46} d={34} z={-14} color="#dcd7cd" y={0.03} />
      <Ground w={6} d={9} z={-5} color="#c9c2b4" y={0.05} />
      <SilverTouch />
      {[-8, 8].flatMap((x) => [-6, -11].map((z) => <RoundTree key={`${x}${z}`} pos={[x, z]} s={0.85} color="#6a8e55" />))}
      {[[-22, -24], [22, -8], [-24, -14]].map((p, i) => <RoundTree key={i} pos={p as [number, number]} s={1.1} />)}
      <Flag pos={[8, -2]} h={7} />
    </PlaceFrame>
  );
}

/* ============================================================ INS Angre, Mumbai */
const BASALT = '#8f8573';

function NavalHQ() {
  const W = 20, D = 9, F = 4, P = 0.7, H = P + 2 * F;
  useCollider('hq', 0, -16, 11, H + 3);
  useCollider('tower', 0, -12.5, 3.5, H + 9);
  return (
    <Clickable info={entryInfo(4, 0)}>
      <group position={[0, 0, -16]}>
        <mesh position-y={P / 2} receiveShadow material={M('#6b6458')}><boxGeometry args={[W + 1, P, D + 3]} /></mesh>
        <mesh position-y={P + F} castShadow receiveShadow material={M(BASALT, 0.95)}><boxGeometry args={[W, 2 * F, D]} /></mesh>
        <mesh position={[0, P, D / 2 + 0.9]} castShadow geometry={arcadeGeometry(W, F, 7, 0.6)} material={M('#e8dcc2', 0.8)} />
        <mesh position={[0, P + F + 0.15, D / 2 + 0.75]} material={M('#e8dcc2')}><boxGeometry args={[W, 0.3, 1.5]} /></mesh>
        <Windows cols={7} rows={1} width={W - 1} height={F} y0={P + F} z={D / 2} w={1.2} h={2.2} frame="#e8dcc2" arched />
        <mesh position-y={H + 0.15} material={M('#e8dcc2')}><boxGeometry args={[W + 0.4, 0.3, D + 0.4]} /></mesh>
        <HipRoof w={W} d={D} h={2.6} y={H + 0.3} color="#5b6470" overhang={0.5} />
        <Sign text="INDIAN NAVY" size={[8, 0.58]} position={[0, P + F - 0.35, D / 2 + 1.52]} bg="#e8dcc2" fg="#0b2a5b" glow={0.4} />
        {/* central tower */}
        <group position={[0, 0, D / 2 - 1]}>
          <mesh position-y={(H + 6) / 2} castShadow material={M(BASALT, 0.95)}><boxGeometry args={[5, H + 6, 5]} /></mesh>
          <mesh position-y={H + 6.15} material={M('#e8dcc2')}><boxGeometry args={[5.5, 0.3, 5.5]} /></mesh>
          <HipRoof w={5} d={5} h={3.2} y={H + 6.3} color="#3f4752" overhang={0.3} />
          <Sign text="INS ANGRE" size={[4.4, 0.9]} position={[0, H + 4.4, 2.51]} bg="#0b2a5b" fg="#ffffff" glow={1.2} />
          <Windows cols={1} rows={2} width={2} height={6} y0={H - 4} z={2.5} w={1.1} h={2} frame="#e8dcc2" arched />
        </group>
      </group>
    </Clickable>
  );
}

/** A grey naval frigate (generic, no real pennant), moored along the quay. */
function Warship({ position, yaw }: { position: THREE.Vector3; yaw: number }) {
  const hull = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-13, -2); s.lineTo(8, -2.2); s.quadraticCurveTo(13, -1.4, 15.5, 0); s.quadraticCurveTo(13, 1.4, 8, 2.2); s.lineTo(-13, 2); s.lineTo(-13, -2);
    const g = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 1 });
    g.rotateX(-Math.PI / 2); // extrude upwards
    return g;
  }, []);
  const grey = M('#7b8794', 0.6, 0.2);
  const dark = M('#4b5563', 0.6, 0.2);
  return (
    <Clickable info={entryInfo(4, 0)}>
      <group position={position} rotation-y={yaw}>
        <mesh position-y={-2.2} geometry={hull} material={grey} castShadow />
        <mesh position-y={-1.45} material={M('#7f1d1d', 0.8)}><boxGeometry args={[27.5, 0.25, 4.2]} /></mesh>
        <mesh position={[0, 1.05, 0]} material={M('#5b6572', 0.8)}><boxGeometry args={[27, 0.1, 4.2]} /></mesh>
        <mesh position={[-2, 2.6, 0]} castShadow material={grey}><boxGeometry args={[9, 3, 3.4]} /></mesh>
        <mesh position={[-1, 4.7, 0]} castShadow material={grey}><boxGeometry args={[5, 1.4, 3]} /></mesh>
        <mesh position={[0.2, 4.75, 0]} material={M('#111827', 0.1, 0.8)}><boxGeometry args={[2.9, 0.5, 3.05]} /></mesh>
        <mesh position={[-2.5, 7.6, 0]} castShadow material={dark}><cylinderGeometry args={[0.15, 0.25, 4.6, 8]} /></mesh>
        <mesh position={[-2.5, 9.2, 0]} rotation-y={0.4} material={dark}><boxGeometry args={[0.2, 0.5, 2.6]} /></mesh>
        <mesh position={[-2.5, 8.3, 0]} material={M('#d1d5db')}><sphereGeometry args={[0.45, 12, 10]} /></mesh>
        <mesh position={[-6.5, 2.6, 0]} castShadow material={dark}><boxGeometry args={[1.6, 2.2, 1.8]} /></mesh>
        <group position={[8.5, 1.5, 0]}>
          <mesh material={grey} castShadow><cylinderGeometry args={[0.9, 1.1, 0.9, 14]} /></mesh>
          <mesh position={[1.3, 0.15, 0]} rotation-z={Math.PI / 2} material={dark}><cylinderGeometry args={[0.1, 0.12, 2.4, 8]} /></mesh>
        </group>
        <mesh position={[-11.5, 1.9, 0]} material={M('#e5e7eb')}><boxGeometry args={[2.6, 1.6, 3.2]} /></mesh>
      </group>
    </Clickable>
  );
}

function Mumbai() {
  const i = 4;
  const c = stopPos[i];
  const a = seaAngle(i);
  const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
  const quayCentre = c.clone().addScaledVector(dir, 13);
  const shipCentre = c.clone().addScaledVector(dir, 21);
  const along = Math.atan2(-dir.x, -dir.z); // ship lies parallel to the quay edge
  const quayYaw = Math.atan2(dir.x, dir.z);
  for (let k = -2; k <= 2; k++) {
    const p = shipCentre.clone().add(new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(k * 5.5));
    registerWorldCollider(`ship${k}`, p.x, p.z, 2.6, k === 0 ? 10 : 4);
  }
  return (
    <>
      <PlaceFrame index={i}>
        <Ground w={40} d={30} z={-12} color="#cfc8b8" y={0.03} />
        <Ground w={4} d={8} z={-5} color="#b8b0a0" y={0.05} />
        <NavalHQ />
        <Flag pos={[-9, -4]} h={9} />
        {[[-14, -2], [14, -2], [-17, -24], [17, -24]].map((p, k) => <PalmTree key={k} pos={p as [number, number]} />)}
      </PlaceFrame>
      {/* quay along the sea side */}
      <group position={[quayCentre.x, 0, quayCentre.z]} rotation-y={quayYaw}>
        <mesh position-y={-0.9} receiveShadow castShadow material={M('#a8a29e', 0.9)}><boxGeometry args={[36, 2.2, 9]} /></mesh>
        <mesh position={[0, 0.25, 4.2]} material={M('#facc15', 0.6)}><boxGeometry args={[36, 0.06, 0.3]} /></mesh>
        {Array.from({ length: 7 }, (_, k) => <mesh key={k} position={[-15 + k * 5, 0.45, 4]} material={M('#1f2937')}><cylinderGeometry args={[0.25, 0.3, 0.6, 10]} /></mesh>)}
        <group position={[12, 0, 0]}>
          {[-1.6, 1.6].map((x) => <mesh key={x} position={[x, 4.5, 0]} castShadow material={M('#f59e0b', 0.5, 0.3)}><boxGeometry args={[0.4, 9, 0.4]} /></mesh>)}
          <mesh position={[0, 9.2, 2]} castShadow material={M('#f59e0b', 0.5, 0.3)}><boxGeometry args={[4, 0.6, 9]} /></mesh>
          <mesh position={[0, 7.5, 5.5]} material={M('#374151')}><cylinderGeometry args={[0.04, 0.04, 3.4, 4]} /></mesh>
        </group>
      </group>
      <Warship position={new THREE.Vector3(shipCentre.x, 0, shipCentre.z)} yaw={along} />
    </>
  );
}

/* ============================================================ Delhi · Dehix (remote) */
/** Wi-Fi arcs pulsing above the studio: the internship was remote. */
function WifiRings() {
  const mats = useMemo(() => [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: '#c4b5fd', transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    mats.forEach((m, k) => { m.opacity = 0.25 + 0.65 * Math.max(0, Math.sin(t * 2.4 - k * 0.9)); });
  });
  return (
    <group rotation-x={-0.25}>
      <mesh material={mats[0]}><circleGeometry args={[0.32, 20]} /></mesh>
      {[1, 2].map((k) => (
        <mesh key={k} material={mats[k]}><ringGeometry args={[0.55 + (k - 1) * 0.75, 0.85 + (k - 1) * 0.75, 32, 1, Math.PI / 4, Math.PI / 2]} /></mesh>
      ))}
    </group>
  );
}

function RemoteStudio() {
  const info: Info = { title: remote.entries[0].title, subtitle: `${remote.entries[0].org} · ${remote.entries[0].period}`, body: remote.entries[0].points, link: remote.entries[0].link };
  const screen = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1e1b4b', emissive: '#a78bfa', emissiveIntensity: 1.1, toneMapped: false }), []);
  const glass = useMemo(() => glowMat({ color: '#a9c4d6', roughness: 0.08, metalness: 0.1, emissive: '#ffd9a0' }, 0.8), []);
  useCollider('studio', 0, -14, 9, 9.5);
  return (
    <Clickable info={info}>
      <group position={[0, 0, -14]}>
        <mesh position-y={0.25} receiveShadow castShadow material={M('#d9d2c4')}><boxGeometry args={[17, 0.5, 11]} /></mesh>
        {/* ground floor: white volume with a full-height window */}
        <mesh position={[-2, 2.4, -0.5]} castShadow receiveShadow material={M('#f4f1ea')}><boxGeometry args={[11, 3.8, 8]} /></mesh>
        <mesh position={[-2, 2.4, 3.52]} material={glass}><boxGeometry args={[8.6, 2.9, 0.06]} /></mesh>
        {/* upper floor: warm timber box, cantilevered */}
        <mesh position={[1.2, 6.1, -0.2]} castShadow receiveShadow material={M('#b98a62', 0.8)}><boxGeometry args={[11, 3.6, 8.6]} /></mesh>
        {Array.from({ length: 12 }, (_, k) => <mesh key={k} position={[-4 + k * 0.9, 6.1, 4.13]} material={M('#9c7350', 0.8)}><boxGeometry args={[0.12, 3.4, 0.1]} /></mesh>)}
        <mesh position={[1.2, 8.05, -0.2]} castShadow material={M('#e9e4da')}><boxGeometry args={[11.6, 0.3, 9.2]} /></mesh>
        <Sign text="DEHIX · REMOTE INTERNSHIP" size={[8.4, 0.62]} position={[1.2, 4.62, 4.16]} bg="#2e1065" fg="#ede9fe" glow={0.9} />
        {/* the actual workplace: a desk and a glowing laptop behind the glass */}
        <group position={[-3.5, 0.5, 2.3]}>
          <mesh position-y={0.78} material={M('#e7d3b5')}><boxGeometry args={[2.2, 0.08, 1]} /></mesh>
          {[[-1, -0.4], [1, -0.4], [-1, 0.4], [1, 0.4]].map(([x, z], k) => <mesh key={k} position={[x, 0.38, z]} material={M('#3f3f46')}><boxGeometry args={[0.06, 0.76, 0.06]} /></mesh>)}
          <mesh position={[0, 0.83, 0.05]} material={M('#cbd5e1', 0.4, 0.5)}><boxGeometry args={[0.7, 0.03, 0.45]} /></mesh>
          <mesh position={[0, 1.04, -0.17]} rotation-x={-0.25} material={screen}><boxGeometry args={[0.7, 0.44, 0.02]} /></mesh>
        </group>
        <group position={[4.6, 9.8, 1]} scale={1.6}><WifiRings /></group>
      </group>
    </Clickable>
  );
}

function Delhi() {
  return (
    <PlaceFrame index={5}>
      <Ground w={30} d={26} z={-11} color="#a4b780" y={0.03} />
      <Ground w={3} d={7} z={-4.5} color="#d9cbb0" y={0.05} />
      <RemoteStudio />
      {[[-12, -3], [12, -3], [-12, -22], [12, -22], [9, -6]].map((p, k) => <RoundTree key={k} pos={p as [number, number]} s={1 + (k % 3) * 0.15} />)}
    </PlaceFrame>
  );
}

export function Places() {
  return (
    <group>
      <CityLOD index={0}><Una /><City i={0} /></CityLOD>
      <CityLOD index={1}><Junagadh /><City i={1} /></CityLOD>
      <CityLOD index={2}><Rajkot /><City i={2} /></CityLOD>
      <CityLOD index={3}><Ahmedabad /><City i={3} /></CityLOD>
      <CityLOD index={4}><Mumbai /><City i={4} /></CityLOD>
      <CityLOD index={5}><Delhi /><City i={5} /></CityLOD>
    </group>
  );
}
