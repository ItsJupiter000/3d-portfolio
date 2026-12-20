import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { bounds, placePos, rng, stopPos } from '../geo';
import { cam, useGame } from '../store';

const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const up = new THREE.Vector3(0, 1, 0);
const v = new THREE.Vector3();
const s3 = new THREE.Vector3();

/* ------------------------------------------------------------------- Clouds */
export function Clouds() {
  const quality = useGame((s) => s.quality);
  const n = quality === 'high' ? 46 : 24;
  const clouds = useMemo(() => {
    const rand = rng(21);
    return Array.from({ length: n }, (_, i) => {
      const p = placePos[i % placePos.length];
      return {
        x: p.x + (rand() - 0.5) * 900,
        z: p.z + (rand() - 0.5) * 900,
        y: 60 + rand() * 50,
        s: 6 + rand() * 9,
        puffs: Array.from({ length: 4 + Math.floor(rand() * 3) }, (_, k) => [(k - 2) * 0.9 + rand() * 0.4, rand() * 0.5, (rand() - 0.5) * 0.8, 0.8 + rand() * 0.7] as const),
      };
    });
  }, [n]);
  const total = clouds.reduce((a, c) => a + c.puffs.length, 0);
  const ref = useRef<THREE.InstancedMesh>(null);
  useFrame((st) => {
    if (!ref.current) return;
    // Clear the sky for the 2D journey map.
    const fade = 1 - THREE.MathUtils.smoothstep(cam.dist, 700, 1300);
    ref.current.visible = fade > 0.01;
    (ref.current.material as THREE.MeshStandardMaterial).opacity = 0.92 * fade;
    const t = st.clock.elapsedTime;
    let i = 0;
    for (const c of clouds) {
      // Slow drift with the westerly wind, wrapping around the route area.
      const span = 1800;
      const cx = ((c.x + t * 1.6 - bounds.minX) % span + span) % span + bounds.minX;
      for (const [px, py, pz, ps] of c.puffs) {
        m4.compose(v.set(cx + px * c.s, c.y + py * c.s, c.z + pz * c.s), q.identity(), s3.set(ps * c.s, ps * c.s * 0.6, ps * c.s));
        ref.current.setMatrixAt(i++, m4);
      }
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh key={total} ref={ref} args={[undefined, undefined, total]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 3]} />
      <meshStandardMaterial color="#ffffff" emissive="#e9eef7" emissiveIntensity={0.35} roughness={1} transparent opacity={0.92} fog />
    </instancedMesh>
  );
}

/* -------------------------------------------------------------------- Birds */
/** Small flocks circling over each city. */
export function Birds() {
  const flocks = useMemo(() => stopPos.flatMap((p, i) => Array.from({ length: 6 }, (_, k) => ({ c: p, r: 22 + (k % 3) * 4, h: 26 + (k % 4) * 2, ph: k * 0.5 + i, sp: 0.25 + (k % 2) * 0.05 }))), []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const geom = useMemo(() => {
    // A simple "V" wing shape.
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.3, -1, 0.3, -0.2, 0, 0, -0.3, 0, 0, 0.3, 0, 0, -0.3, 1, 0.3, -0.2], 3));
    g.computeVertexNormals();
    return g;
  }, []);
  useFrame((st) => {
    if (!ref.current) return;
    const t = st.clock.elapsedTime;
    flocks.forEach((b, i) => {
      const a = t * b.sp + b.ph;
      const flap = 0.6 + Math.abs(Math.sin(t * 8 + i)) * 0.9;
      q.setFromAxisAngle(up, -a);
      m4.compose(v.set(b.c.x + Math.cos(a) * b.r, b.h + Math.sin(t + i) * 1.5, b.c.z + Math.sin(a) * b.r), q, s3.set(0.9, flap, 0.9));
      ref.current!.setMatrixAt(i, m4);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geom, undefined, flocks.length]} frustumCulled={false}>
      <meshStandardMaterial color="#1f2937" side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

/* -------------------------------------------------------------------- Ocean */
function waterNormals() {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const img = g.createImageData(S, S);
  // Sum of a few tileable sine waves -> height field -> normal map.
  const h = (x: number, y: number) => {
    const k = (2 * Math.PI) / S;
    return Math.sin(x * k * 3 + y * k * 2) + 0.6 * Math.sin(x * k * -5 + y * k * 7) + 0.4 * Math.sin(x * k * 11 + y * k * -4) + 0.25 * Math.sin(x * k * 17 + y * k * 13);
  };
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1);
      const n = v.set(-dx, -dy, 2.2).normalize();
      const o = (y * S + x) * 4;
      img.data[o] = (n.x * 0.5 + 0.5) * 255; img.data[o + 1] = (n.y * 0.5 + 0.5) * 255; img.data[o + 2] = (n.z * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(600, 600);
  return t;
}

export function Ocean() {
  const normal = useMemo(waterNormals, []);
  const normal2 = useMemo(() => { const t = normal.clone(); t.repeat.set(350, 350); return t; }, [normal]);
  useFrame((_, dt) => {
    normal.offset.x += dt * 0.012; normal.offset.y += dt * 0.007;
    normal2.offset.x -= dt * 0.006; normal2.offset.y += dt * 0.01;
  });
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-1.4} receiveShadow>
        <circleGeometry args={[12000, 64]} />
        <meshStandardMaterial color="#4c93b3" roughness={0.38} metalness={0} normalMap={normal} normalScale={new THREE.Vector2(0.25, 0.25)} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={-1.05}>
        <circleGeometry args={[12000, 64]} />
        <meshStandardMaterial color="#9fd3e0" roughness={0.5} metalness={0} normalMap={normal2} transparent opacity={0.16} depthWrite={false} />
      </mesh>
    </group>
  );
}
