import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { MAP_K, project } from '../geo';
import { cam } from '../store';

/**
 * Google-Maps-style ground labels: states and seas when zoomed out, towns
 * (with a dot) at mid zoom. They lie flat and read north-up, and fade with
 * zoom so close-ups stay clean. ~20 textured quads in total.
 */
type Label = { text: string; lon: number; lat: number; kind: 'state' | 'sea' | 'city' };
const LABELS: Label[] = [
  { text: 'GUJARAT', lon: 71.9, lat: 22.75, kind: 'state' },
  { text: 'RAJASTHAN', lon: 73.6, lat: 26.3, kind: 'state' },
  { text: 'MAHARASHTRA', lon: 75.6, lat: 19.6, kind: 'state' },
  { text: 'MADHYA PRADESH', lon: 77.6, lat: 23.4, kind: 'state' },
  { text: 'KARNATAKA', lon: 75.8, lat: 14.6, kind: 'state' },
  { text: 'Arabian Sea', lon: 66.8, lat: 18.2, kind: 'sea' },
  { text: 'Gulf of Kutch', lon: 69.7, lat: 22.72, kind: 'sea' },
  { text: 'Gulf of Khambhat', lon: 72.45, lat: 21.35, kind: 'sea' },
  { text: 'Surat', lon: 72.83, lat: 21.17, kind: 'city' },
  { text: 'Vadodara', lon: 73.18, lat: 22.31, kind: 'city' },
  { text: 'Bhavnagar', lon: 72.15, lat: 21.76, kind: 'city' },
  { text: 'Jamnagar', lon: 70.07, lat: 22.47, kind: 'city' },
  { text: 'Porbandar', lon: 69.61, lat: 21.64, kind: 'city' },
  { text: 'Dwarka', lon: 68.97, lat: 22.24, kind: 'city' },
  { text: 'Bhuj', lon: 69.67, lat: 23.25, kind: 'city' },
  { text: 'Udaipur', lon: 73.71, lat: 24.58, kind: 'city' },
  { text: 'Nashik', lon: 73.79, lat: 20.0, kind: 'city' },
  { text: 'Pune', lon: 73.86, lat: 18.52, kind: 'city' },
];

function labelTexture(l: Label) {
  const state = l.kind === 'state';
  const sea = l.kind === 'sea';
  const c = document.createElement('canvas');
  const h = 128;
  const g = c.getContext('2d')!;
  const font = `${state ? 800 : sea ? 500 : 700} ${state ? 72 : 64}px 'Bricolage Grotesque Variable', 'Plus Jakarta Sans Variable', Segoe UI, Arial, sans-serif`;
  const spacing = state ? 18 : sea ? 6 : 1;
  g.font = font;
  (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${spacing}px`;
  const dot = l.kind === 'city' ? 70 : 0;
  const w = Math.ceil(g.measureText(l.text).width + 40 + dot);
  c.width = w; c.height = h;
  g.font = font;
  (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${spacing}px`;
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  if (sea) g.font = `italic ${font}`;
  // halo like map labels
  g.strokeStyle = sea ? 'rgba(6,30,60,0.55)' : 'rgba(10,20,30,0.6)';
  g.lineWidth = 10;
  g.strokeText(l.text, 20 + dot, h / 2);
  g.fillStyle = sea ? '#bfe3ff' : state ? '#ffffff' : '#fff8e8';
  g.fillText(l.text, 20 + dot, h / 2);
  if (dot) {
    g.fillStyle = '#ffffff'; g.strokeStyle = '#2a3442'; g.lineWidth = 8;
    g.beginPath(); g.arc(46, h / 2, 18, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { t, aspect: w / h, dotFrac: dot ? 46 / w : 0 };
}

export function MapLabels() {
  const [ready, setReady] = useState(false);
  useEffect(() => { document.fonts.load("800 72px 'Bricolage Grotesque Variable'").finally(() => setReady(true)); }, []);
  const items = useMemo(() => {
    if (!ready) return [];
    return LABELS.map((l) => {
      const { t, aspect, dotFrac } = labelTexture(l);
      const height = (l.kind === 'state' ? 9 : l.kind === 'sea' ? 7 : 2.6) * MAP_K;
      const width = height * aspect;
      const [x, z] = project(l.lon, l.lat);
      const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0, fog: false });
      // Towns are anchored on their dot, area labels on their centre.
      const cx = dotFrac ? x + width * (0.5 - dotFrac) : x;
      return { l, m, width, height, pos: [cx, l.kind === 'sea' ? 0.2 : 0.45, z] as [number, number, number] };
    });
  }, [ready]);
  useFrame(() => {
    const d = cam.dist;
    const area = THREE.MathUtils.smoothstep(d, 110, 320) * 0.75;
    const town = THREE.MathUtils.smoothstep(d, 30, 90) * 0.95;
    for (const it of items) it.m.opacity = it.l.kind === 'city' ? town : area;
  });
  return (
    <group>
      {items.map((it) => (
        <mesh key={it.l.text} position={it.pos} rotation-x={-Math.PI / 2} material={it.m} renderOrder={2}>
          <planeGeometry args={[it.width, it.height]} />
        </mesh>
      ))}
    </group>
  );
}
