import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { peers } from '../realtime/presence';

const MAX = 40;
const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const up = new THREE.Vector3(0, 1, 0);
const scale = new THREE.Vector3();
const color = new THREE.Color();

/** Other live visitors, drawn as translucent glowing cars that glide between network updates. */
export function Ghosts() {
  const body = useRef<THREE.InstancedMesh>(null);
  const beacon = useRef<THREE.InstancedMesh>(null);
  const smooth = useRef(new Map<string, { x: number; y: number; z: number; h: number }>());

  useFrame((st, rawDt) => {
    if (!body.current || !beacon.current) return;
    const dt = Math.min(rawDt, 0.05);
    const k = 1 - Math.exp(-dt * 8);
    let i = 0;
    for (const [id, p] of peers) {
      if (i >= MAX) break;
      let s = smooth.current.get(id);
      if (!s) { s = { x: p.x, y: p.y ?? 0, z: p.z, h: p.h }; smooth.current.set(id, s); }
      s.x += (p.x - s.x) * k;
      s.z += (p.z - s.z) * k;
      s.y += ((p.y ?? 0) - s.y) * k;
      s.h += Math.atan2(Math.sin(p.h - s.h), Math.cos(p.h - s.h)) * k;
      q.setFromAxisAngle(up, s.h);
      m4.compose(new THREE.Vector3(s.x, s.y + 1.4, s.z), q, scale.setScalar(1.1));
      body.current.setMatrixAt(i, m4);
      body.current.setColorAt(i, color.set(p.color));
      m4.compose(new THREE.Vector3(s.x, s.y + 3.4 + Math.sin(st.clock.elapsedTime * 3 + i) * 0.3, s.z), q, scale.set(0.35, 0.6, 0.35));
      beacon.current.setMatrixAt(i, m4);
      beacon.current.setColorAt(i, color.set(p.color).multiplyScalar(2.5));
      i++;
    }
    for (const id of smooth.current.keys()) if (!peers.has(id)) smooth.current.delete(id);
    body.current.count = i;
    beacon.current.count = i;
    body.current.instanceMatrix.needsUpdate = true;
    beacon.current.instanceMatrix.needsUpdate = true;
    if (body.current.instanceColor) body.current.instanceColor.needsUpdate = true;
    if (beacon.current.instanceColor) beacon.current.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={body} args={[undefined, undefined, MAX]} count={0} frustumCulled={false}>
        <sphereGeometry args={[0.7, 20, 14]} />
        <meshStandardMaterial transparent opacity={0.6} emissive="#ffffff" emissiveIntensity={0.25} roughness={0.2} />
      </instancedMesh>
      {/* tall light beam so you can spot other explorers from far away */}
      <instancedMesh ref={beacon} args={[undefined, undefined, MAX]} count={0} frustumCulled={false}>
        <octahedronGeometry />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
