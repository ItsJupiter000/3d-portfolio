import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { communitySpots, type Spot } from '../data/resume';
import type { Info } from '../store';
import { spotPos } from '../ui/PlaceTags';
import { Clickable, M, Sign, arcadeGeometry, glowMat, registerWorldCollider } from './kit';

type At = { x: number; z: number; yaw: number };

/* ================================================================ Delhi landmarks */

/** India Gate: a sandstone triumphal arch on a wide lawn, with the long avenue in front. */
export function IndiaGate({ x, z, yaw }: At) {
  const stone = M('#d9bf94', 0.85), trim = M('#c9ab7c', 0.8);
  registerWorldCollider('indiagate', x, z, 8, 22);
  return (
    <group position={[x, 0, z]} rotation-y={yaw}>
      <mesh position-y={0.03} rotation-x={-Math.PI / 2} receiveShadow material={M('#aabb86')}><planeGeometry args={[34, 40]} /></mesh>
      <mesh position={[0, 0.05, 14]} rotation-x={-Math.PI / 2} receiveShadow material={M('#e3d6bd')}><planeGeometry args={[7, 26]} /></mesh>
      <mesh position-y={0.4} receiveShadow castShadow material={M('#cbb489')}><boxGeometry args={[16, 0.8, 7]} /></mesh>
      {/* arch: two faces + the piers between them */}
      <mesh position={[0, 0.8, 1.6]} castShadow material={stone} geometry={arcadeGeometry(13, 15, 1, 0.9)} />
      <mesh position={[0, 0.8, -2.5]} castShadow material={stone} geometry={arcadeGeometry(13, 15, 1, 0.9)} />
      {[-1, 1].map((s) => <mesh key={s} position={[s * 4.5, 8.3, -0.45]} castShadow material={stone}><boxGeometry args={[4, 15, 3.3]} /></mesh>)}
      {[5, 10.5].map((y) => <mesh key={y} position={[0, y, -0.45]} material={trim}><boxGeometry args={[13.4, 0.35, 5.4]} /></mesh>)}
      {/* attic with the inscription, stepped top and shallow bowl */}
      <mesh position={[0, 17.6, -0.45]} castShadow material={stone}><boxGeometry args={[13.6, 3.6, 5.6]} /></mesh>
      <Sign text="INDIA" size={[4.4, 1.2]} position={[0, 17.8, 2.36]} bg="#d9bf94" fg="#7c5a32" glow={0} />
      <mesh position={[0, 19.8, -0.45]} castShadow material={trim}><boxGeometry args={[11, 0.8, 4.4]} /></mesh>
      <mesh position={[0, 20.6, -0.45]} castShadow material={stone}><boxGeometry args={[8, 0.8, 3.6]} /></mesh>
      <mesh position={[0, 21.1, -0.45]} scale={[1, 0.45, 1]} material={trim}><sphereGeometry args={[1.5, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      {/* the canopy down the avenue */}
      <group position={[0, 0, 13]}>
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], k) => <mesh key={k} position={[sx * 1.5, 2.4, sz * 1.5]} castShadow material={stone}><boxGeometry args={[0.5, 4.8, 0.5]} /></mesh>)}
        <mesh position-y={5.1} castShadow material={stone}><boxGeometry args={[4, 0.6, 4]} /></mesh>
        <mesh position-y={6} material={trim}><coneGeometry args={[2.4, 2, 4]} /></mesh>
      </group>
    </group>
  );
}

/** Qutub Minar: a tapering, fluted red-sandstone tower with balconies, upper storeys in marble. */
export function QutubMinar({ x, z, yaw }: At) {
  registerWorldCollider('qutub', x, z, 3.2, 30);
  const storeys = [
    { h: 9, r0: 2.6, r1: 2.15, c: '#b4583c' },
    { h: 6.5, r0: 2.0, r1: 1.75, c: '#b9633f' },
    { h: 5, r0: 1.62, r1: 1.45, c: '#be6c45' },
    { h: 3.6, r0: 1.35, r1: 1.2, c: '#ece2d0' },
    { h: 3, r0: 1.1, r1: 0.95, c: '#e5d8c2' },
  ];
  let y = 0.6;
  return (
    <group position={[x, 0, z]} rotation-y={yaw}>
      <mesh position-y={0.3} receiveShadow castShadow material={M('#c9b79a')}><cylinderGeometry args={[4.4, 4.6, 0.6, 24]} /></mesh>
      {storeys.map((s, k) => {
        const base = y;
        y += s.h + 0.35;
        return (
          <group key={k} position-y={base}>
            {/* flatShading on a 16-sided cylinder reads as the tower's flutes */}
            <mesh position-y={s.h / 2} castShadow receiveShadow><cylinderGeometry args={[s.r1, s.r0, s.h, 16]} /><meshStandardMaterial color={s.c} roughness={0.85} flatShading /></mesh>
            <mesh position-y={s.h + 0.17} castShadow material={M('#d8c3a0', 0.8)}><cylinderGeometry args={[s.r1 + 0.55, s.r1 + 0.3, 0.35, 20]} /></mesh>
          </group>
        );
      })}
      <mesh position-y={y + 0.4} material={M('#e5d8c2')}><cylinderGeometry args={[0.6, 0.8, 0.8, 12]} /></mesh>
    </group>
  );
}

/** Lotus Temple: two rings of white marble petals on a nine-sided platform with pools. */
export function LotusTemple({ x, z, yaw }: At) {
  registerWorldCollider('lotus', x, z, 9, 11);
  const petal = useMemo(() => new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), []);
  const marble = M('#f5f2ea', 0.55);
  return (
    <group position={[x, 0, z]} rotation-y={yaw}>
      <mesh position-y={0.4} receiveShadow castShadow material={M('#e6e0d4')}><cylinderGeometry args={[13, 13.5, 0.8, 9]} /></mesh>
      {Array.from({ length: 9 }, (_, k) => {
        const a = (k / 9) * Math.PI * 2 + Math.PI / 9;
        return <mesh key={`p${k}`} position={[Math.cos(a) * 10.4, 0.85, Math.sin(a) * 10.4]} rotation-y={-a} receiveShadow><boxGeometry args={[3.2, 0.12, 4.6]} /><meshStandardMaterial color="#7fb6cc" roughness={0.25} /></mesh>;
      })}
      <mesh position-y={1.2} castShadow material={marble}><cylinderGeometry args={[7, 7.4, 0.8, 9]} /></mesh>
      {/* outer petals open outwards, inner petals close into a bud */}
      {Array.from({ length: 9 }, (_, k) => {
        const a = (k / 9) * Math.PI * 2;
        return (
          <group key={`o${k}`} position={[Math.cos(a) * 4.6, 1.6, Math.sin(a) * 4.6]} rotation-y={-a + Math.PI / 2}>
            <mesh rotation-x={0.55} scale={[1.9, 4.8, 1.25]} castShadow geometry={petal} material={marble} />
          </group>
        );
      })}
      {Array.from({ length: 9 }, (_, k) => {
        const a = (k / 9) * Math.PI * 2 + Math.PI / 9;
        return (
          <group key={`i${k}`} position={[Math.cos(a) * 2.2, 1.6, Math.sin(a) * 2.2]} rotation-y={-a + Math.PI / 2}>
            <mesh rotation-x={-0.22} scale={[1.6, 8, 1.2]} castShadow geometry={petal} material={marble} />
          </group>
        );
      })}
    </group>
  );
}

/* ================================================================ Ahmedabad community */

const spotInfo = (s: Spot): Info => ({ title: s.name, subtitle: s.sub, body: s.text, link: s.link });
const spot = (id: string) => communitySpots.find((s) => s.id === id)!;

/** Remember where a spot stands, so its floating tag can follow it. */
function useSpotTag(id: string, x: number, z: number, h: number) {
  useMemo(() => { spotPos[id] = new THREE.Vector3(x, h, z); }, [id, x, z, h]);
}

/** iHub Gujarat: a white, finned innovation building with a glass base. */
export function IHub({ x, z, yaw }: At) {
  const s = spot('ihub');
  useSpotTag(s.id, x, z, 15);
  registerWorldCollider('ihub', x, z, 10, 13);
  const glass = useMemo(() => glowMat({ color: '#9fc2d4', roughness: 0.1, metalness: 0.2, emissive: '#ffe2b8' }, 0.7), []);
  return (
    <Clickable info={spotInfo(s)}>
      <group position={[x, 0, z]} rotation-y={yaw}>
        <mesh position-y={0.25} receiveShadow material={M('#dcd5c6')}><boxGeometry args={[22, 0.5, 15]} /></mesh>
        <mesh position-y={2} material={glass}><boxGeometry args={[17, 3.2, 9.4]} /></mesh>
        <mesh position-y={7.4} castShadow receiveShadow material={M('#f6f4ef')}><boxGeometry args={[18.4, 7.6, 10.4]} /></mesh>
        {Array.from({ length: 19 }, (_, k) => <mesh key={k} position={[-9 + k, 7.4, 5.35]} castShadow material={M('#ffffff', 0.7)}><boxGeometry args={[0.18, 7.6, 0.7]} /></mesh>)}
        <mesh position={[0, 7.4, 5.15]} material={glass}><boxGeometry args={[17.8, 6.8, 0.06]} /></mesh>
        <mesh position-y={11.4} castShadow material={M('#e7e2d8')}><boxGeometry args={[19, 0.4, 11]} /></mesh>
        <Sign text="iHUB GUJARAT" size={[7, 0.95]} position={[-4.6, 12.3, 3.2]} bg="#ffffff" fg="#be185d" glow={0.5} />
        <mesh position={[-4.6, 12.3, 3.15]} material={M('#ffffff')}><boxGeometry args={[7.2, 1.1, 0.1]} /></mesh>
      </group>
    </Clickable>
  );
}

/** eChai meetup: an open pavilion with rows of chairs, a small stage and a big cutting-chai glass. */
export function EChaiMeetup({ x, z, yaw }: At) {
  const s = spot('echai');
  useSpotTag(s.id, x, z, 10);
  registerWorldCollider('echai', x, z, 7, 6);
  const tea = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c08442', roughness: 0.4 }), []);
  const glassMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e8f4f8', roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false }), []);
  const chairs = useMemo(() => {
    const out: [number, number][] = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) out.push([-3.75 + c * 1.5, 0.5 + r * 1.5]);
    return out;
  }, []);
  return (
    <Clickable info={spotInfo(s)}>
      <group position={[x, 0, z]} rotation-y={yaw}>
        <mesh position-y={0.15} receiveShadow material={M('#e4d6bd')}><boxGeometry args={[14, 0.3, 12]} /></mesh>
        {[[-6, -5], [6, -5], [-6, 5], [6, 5]].map(([px, pz], k) => <mesh key={k} position={[px, 2.6, pz]} castShadow material={M('#5b4636')}><cylinderGeometry args={[0.15, 0.15, 5, 8]} /></mesh>)}
        <mesh position-y={5.2} rotation-z={0.06} castShadow receiveShadow material={M('#f3ead8', 0.9)}><boxGeometry args={[14, 0.25, 12]} /></mesh>
        {/* stage + screen */}
        <mesh position={[0, 0.55, -4]} castShadow material={M('#3f3a36')}><boxGeometry args={[8, 0.5, 2.6]} /></mesh>
        <Sign text="eChai · STARTUP MEETUP" size={[6.4, 1.6]} position={[0, 2.8, -4.9]} bg="#1c1917" fg="#fbbf24" glow={0.9} />
        {chairs.map(([cx, cz], k) => <mesh key={k} position={[cx, 0.7, cz]} castShadow material={M('#c2410c', 0.8)}><boxGeometry args={[0.8, 0.8, 0.8]} /></mesh>)}
        {/* giant cutting-chai glass outside the pavilion */}
        <group position={[8.6, 0.3, 3]}>
          <mesh position-y={1.7} material={tea}><cylinderGeometry args={[1.15, 0.85, 3.1, 20]} /></mesh>
          <mesh position-y={2} material={glassMat}><cylinderGeometry args={[1.35, 1.0, 4, 20, 1, true]} /></mesh>
          <mesh position-y={3.3} material={M('#f1e3c6')}><cylinderGeometry args={[1.18, 1.18, 0.12, 20]} /></mesh>
        </group>
      </group>
    </Clickable>
  );
}

/** Tech events: a stage with an LED screen under a light truss. */
export function TechStage({ x, z, yaw }: At) {
  const s = spot('tech-events');
  useSpotTag(s.id, x, z, 11);
  registerWorldCollider('techstage', x, z, 7, 8);
  const led = useMemo(() => new THREE.MeshBasicMaterial({ color: '#60a5fa', toneMapped: false }), []);
  useFrame(({ clock }) => { led.color.setHSL(0.6 + Math.sin(clock.elapsedTime * 0.6) * 0.06, 0.8, 0.6); });
  return (
    <Clickable info={spotInfo(s)}>
      <group position={[x, 0, z]} rotation-y={yaw}>
        <mesh position-y={0.15} receiveShadow material={M('#d6d0c4')}><boxGeometry args={[14, 0.3, 11]} /></mesh>
        <mesh position={[0, 0.7, -3]} castShadow material={M('#27272a')}><boxGeometry args={[10, 1, 4]} /></mesh>
        {[-5, 5].map((px) => <mesh key={px} position={[px, 4, -3.6]} castShadow material={M('#a1a1aa', 0.5, 0.4)}><boxGeometry args={[0.35, 8, 0.35]} /></mesh>)}
        <mesh position={[0, 8, -3.6]} castShadow material={M('#a1a1aa', 0.5, 0.4)}><boxGeometry args={[10.4, 0.35, 0.35]} /></mesh>
        <mesh position={[0, 4.6, -3.7]} material={M('#18181b')}><boxGeometry args={[8.6, 4.6, 0.2]} /></mesh>
        <Sign text="TECH MEETUP" size={[7.6, 1.5]} position={[0, 5.4, -3.58]} bg="#0b1220" fg="#93c5fd" glow={1} />
        <mesh position={[0, 3.6, -3.58]} material={led}><planeGeometry args={[7.6, 0.25]} /></mesh>
        {Array.from({ length: 18 }, (_, k) => <mesh key={k} position={[-4 + (k % 6) * 1.6, 0.65, 0.5 + Math.floor(k / 6) * 1.6]} castShadow material={M('#3b82f6', 0.8)}><boxGeometry args={[0.8, 0.7, 0.8]} /></mesh>)}
      </group>
    </Clickable>
  );
}
