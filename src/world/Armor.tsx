import * as THREE from 'three';

/**
 * An original powered flight suit: crimson armour, black plates, a cyan
 * chest core and visor, and thrusters in the boots and palms.
 * Feet at y = 0, facing +Z. Low-poly primitives only, so it costs almost nothing.
 */
const glowColor = new THREE.Color(0.55, 2.4, 3.2);
const mat = {
  armor: new THREE.MeshStandardMaterial({ color: '#a3141d', metalness: 0.5, roughness: 0.3, emissive: '#3a0508', emissiveIntensity: 0.7 }),
  plate: new THREE.MeshStandardMaterial({ color: '#1b1d23', metalness: 0.55, roughness: 0.3, emissive: '#0c0d10', emissiveIntensity: 0.5 }),
  joint: new THREE.MeshStandardMaterial({ color: '#2b2e35', metalness: 0.35, roughness: 0.45 }),
  accent: new THREE.MeshStandardMaterial({ color: '#9aa3ad', metalness: 0.6, roughness: 0.3 }),
  glow: new THREE.MeshBasicMaterial({ color: glowColor, toneMapped: false }),
  flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 2.2, 4), toneMapped: false, transparent: true, opacity: 0.85, depthWrite: false }),
  core: new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 5, 6), toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false }),
};

export type Rig = {
  root: THREE.Group | null; body: THREE.Group | null;
  legL: THREE.Group | null; legR: THREE.Group | null; kneeL: THREE.Group | null; kneeR: THREE.Group | null;
  armL: THREE.Group | null; armR: THREE.Group | null; elbowL: THREE.Group | null; elbowR: THREE.Group | null;
  head: THREE.Group | null; flames: THREE.Group[];
};
type RigRef = React.MutableRefObject<Rig>;

/** Thruster flame pointing down (-Y) from its origin. */
function Flame({ rig, slot, size = 1 }: { rig: RigRef; slot: number; size?: number }) {
  return (
    <group ref={(g) => { if (g) rig.current.flames[slot] = g; }}>
      <mesh position-y={-0.2 * size} rotation-x={Math.PI} material={mat.flame}><coneGeometry args={[0.055 * size, 0.4 * size, 12, 1, true]} /></mesh>
      <mesh position-y={-0.11 * size} rotation-x={Math.PI} material={mat.core}><coneGeometry args={[0.028 * size, 0.22 * size, 10, 1, true]} /></mesh>
    </group>
  );
}

function Leg({ side, rig }: { side: 1 | -1; rig: RigRef }) {
  return (
    <group position={[0.12 * side, 0.95, 0]} ref={(g) => { rig.current[side < 0 ? 'legL' : 'legR'] = g; }}>
      <mesh position-y={-0.2} material={mat.armor} castShadow><capsuleGeometry args={[0.095, 0.28, 4, 12]} /></mesh>
      <mesh position={[0, -0.2, 0.075]} material={mat.plate}><boxGeometry args={[0.13, 0.22, 0.05]} /></mesh>
      <group position-y={-0.45} ref={(g) => { rig.current[side < 0 ? 'kneeL' : 'kneeR'] = g; }}>
        <mesh position={[0, 0, 0.04]} material={mat.plate}><sphereGeometry args={[0.072, 14, 10]} /></mesh>
        <mesh position-y={-0.2} material={mat.armor} castShadow><cylinderGeometry args={[0.085, 0.068, 0.36, 14]} /></mesh>
        <mesh position={[0, -0.18, 0.07]} material={mat.plate}><boxGeometry args={[0.1, 0.26, 0.04]} /></mesh>
        <mesh position={[0.075 * side, -0.2, 0]} material={mat.glow}><boxGeometry args={[0.012, 0.2, 0.03]} /></mesh>
        <mesh position={[0, -0.43, 0.04]} material={mat.armor} castShadow><boxGeometry args={[0.15, 0.1, 0.28]} /></mesh>
        <mesh position={[0, -0.405, 0.165]} material={mat.plate}><boxGeometry args={[0.14, 0.06, 0.08]} /></mesh>
        <mesh position-y={-0.483} material={mat.glow}><cylinderGeometry args={[0.05, 0.05, 0.012, 16]} /></mesh>
        <group position-y={-0.49}><Flame rig={rig} slot={side < 0 ? 0 : 1} /></group>
      </group>
    </group>
  );
}

function Arm({ side, rig }: { side: 1 | -1; rig: RigRef }) {
  return (
    <group position={[0.29 * side, 1.46, 0]} ref={(g) => { rig.current[side < 0 ? 'armL' : 'armR'] = g; }}>
      <mesh position={[0.02 * side, 0.02, 0]} scale={[1.1, 0.8, 1]} material={mat.armor} castShadow><sphereGeometry args={[0.11, 16, 12]} /></mesh>
      <mesh position={[0.06 * side, 0.03, 0]} rotation-z={side * 0.5} material={mat.accent}><boxGeometry args={[0.02, 0.1, 0.16]} /></mesh>
      <mesh position-y={-0.16} material={mat.armor} castShadow><capsuleGeometry args={[0.07, 0.22, 4, 12]} /></mesh>
      <group position-y={-0.32} ref={(g) => { rig.current[side < 0 ? 'elbowL' : 'elbowR'] = g; }}>
        <mesh material={mat.joint}><sphereGeometry args={[0.06, 12, 10]} /></mesh>
        <mesh position-y={-0.14} material={mat.plate} castShadow><cylinderGeometry args={[0.076, 0.064, 0.24, 14]} /></mesh>
        <mesh position={[0, -0.14, 0.07]} material={mat.glow}><boxGeometry args={[0.03, 0.12, 0.01]} /></mesh>
        <mesh position-y={-0.31} material={mat.armor} castShadow><boxGeometry args={[0.09, 0.1, 0.065]} /></mesh>
        <mesh position-y={-0.362} material={mat.glow}><cylinderGeometry args={[0.03, 0.03, 0.008, 14]} /></mesh>
        <group position-y={-0.37}><Flame rig={rig} slot={side < 0 ? 2 : 3} size={0.6} /></group>
      </group>
    </group>
  );
}

export function Character({ rig }: { rig: RigRef }) {
  return (
    <group ref={(g) => { rig.current.body = g; }}>
      <Leg side={-1} rig={rig} />
      <Leg side={1} rig={rig} />
      {/* pelvis, belt, abdomen */}
      <mesh position-y={0.98} material={mat.joint} castShadow><boxGeometry args={[0.34, 0.14, 0.22]} /></mesh>
      <mesh position-y={1.06} material={mat.plate}><boxGeometry args={[0.36, 0.05, 0.23]} /></mesh>
      <mesh position-y={1.13} material={mat.joint}><cylinderGeometry args={[0.135, 0.15, 0.14, 14]} /></mesh>
      {[0, 1].map((k) => <mesh key={k} position={[0, 1.1 + k * 0.05, 0.13]} material={mat.plate}><boxGeometry args={[0.14, 0.03, 0.03]} /></mesh>)}
      {/* chest */}
      <mesh position-y={1.3} scale={[1.2, 1, 0.82]} material={mat.armor} castShadow><capsuleGeometry args={[0.19, 0.2, 6, 16]} /></mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.095 * s, 1.35, 0.125]} rotation-y={0.28 * s} material={mat.plate}><boxGeometry args={[0.15, 0.13, 0.04]} /></mesh>
      ))}
      <mesh position={[0, 1.27, 0.162]} rotation-x={Math.PI / 2} material={mat.joint}><torusGeometry args={[0.055, 0.014, 8, 20]} /></mesh>
      <mesh position={[0, 1.27, 0.165]} rotation-x={Math.PI / 2} material={mat.glow}><cylinderGeometry args={[0.045, 0.045, 0.02, 20]} /></mesh>
      <mesh position-y={1.5} rotation-x={Math.PI / 2} material={mat.joint}><torusGeometry args={[0.11, 0.04, 8, 18]} /></mesh>
      {/* back flight pack with two glowing vents */}
      <mesh position={[0, 1.3, -0.17]} material={mat.armor} castShadow><boxGeometry args={[0.28, 0.32, 0.1]} /></mesh>
      <mesh position={[0, 1.3, -0.222]} material={mat.plate}><boxGeometry args={[0.2, 0.24, 0.01]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[0.06 * s, 1.29, -0.23]} material={mat.glow}><boxGeometry args={[0.022, 0.18, 0.01]} /></mesh>)}
      <mesh position={[0, 1.42, -0.23]} material={mat.accent}><boxGeometry args={[0.2, 0.025, 0.01]} /></mesh>
      <Arm side={-1} rig={rig} />
      <Arm side={1} rig={rig} />
      {/* helmet: navy shell, silver face mask, a single cyan visor band and a crest fin */}
      <group position-y={1.56} ref={(g) => { rig.current.head = g; }}>
        <mesh position-y={0.02} material={mat.joint}><cylinderGeometry args={[0.055, 0.065, 0.08, 12]} /></mesh>
        <mesh position-y={0.17} scale={[0.96, 1.1, 1.04]} material={mat.armor} castShadow><sphereGeometry args={[0.13, 22, 16]} /></mesh>
        <mesh position={[0, 0.15, 0.055]} scale={[0.86, 0.95, 0.62]} material={mat.plate}><sphereGeometry args={[0.12, 20, 14]} /></mesh>
        <mesh position={[0, 0.185, 0.128]} material={mat.glow}><boxGeometry args={[0.16, 0.026, 0.02]} /></mesh>
        <mesh position={[0, 0.3, -0.01]} material={mat.plate}><boxGeometry args={[0.028, 0.05, 0.2]} /></mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[0.128 * s, 0.17, 0]} rotation-z={Math.PI / 2}>
            <mesh material={mat.joint}><cylinderGeometry args={[0.04, 0.04, 0.03, 14]} /></mesh>
            <mesh position-y={-0.016 * s} material={mat.glow}><cylinderGeometry args={[0.018, 0.018, 0.005, 10]} /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
