import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { flyTo } from '../actions';
import { allPlaces } from '../data/resume';
import { CITY_R, flightCurve, layoutAngle, placePos, ROUTE_N } from '../geo';
import { hero, useGame } from '../store';
import { spotEls, spotPos, tagEls } from '../ui/PlaceTags';

const wp = new THREE.Vector3();
/** A soft light shaft that fades out with height (no hard-edged neon tube). */
const beamMat = (color: string) =>
  new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { color: { value: new THREE.Color(color) }, opacity: { value: 0.16 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 color; uniform float opacity; varying vec2 vUv; void main() { float a = pow(1.0 - vUv.y, 3.0) * opacity; gl_FragColor = vec4(color * a, a); }',
  });

/** Height of each place's name tag: just above its tallest building. */
const TAG_Y = [12.5, 13, 21, 45, 23, 16];
/** How far behind the landing pad the main building stands (PlaceFrame local -Z). */
const BUILDING_D = [14, 14, 18, 20, 16, 14];

/** Light beam + landing ring + a clean HTML tag for every place. */
function Marker({ i }: { i: number }) {
  const place = allPlaces[i];
  const p = placePos[i];
  const ring = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => beamMat(place.color), [place.color]);
  const borderMat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(place.color).multiplyScalar(1.5), transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }), [place.color]);
  const fillMat = useMemo(() => new THREE.MeshBasicMaterial({ color: place.color, transparent: true, opacity: 0.07, depthWrite: false }), [place.color]);
  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(place.color).multiplyScalar(2), transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false }), [place.color]);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (ring.current) { const k = 1 + ((t * 0.6) % 1) * 0.6; ring.current.scale.setScalar(k); ringMat.opacity = 0.9 * (1 - ((t * 0.6) % 1)); }
    const tag = tagEls[i];
    if (tag) {
      const g = useGame.getState();
      if (g.mapMode) wp.set(p.x, p.y, p.z);
      else wp.set(p.x + tagPos[0], p.y + tagPos[1], p.z + tagPos[2]);
      const far = wp.distanceTo(s.camera.position);
      wp.project(s.camera);
      // Hide tags behind the camera, under the top HUD bar, or very far away.
      // On the 2D journey map every place shows as a pin, however far away.
      const map = g.mapMode;
      const hide = g.phase !== 'world' || wp.z > 1 || (!map && ((-wp.y * 0.5 + 0.5) * s.size.height < 150 || far > 900));
      if (!hide) {
        const x = (wp.x * 0.5 + 0.5) * s.size.width, y = (-wp.y * 0.5 + 0.5) * s.size.height;
        const k = map ? 1 : THREE.MathUtils.clamp(140 / far, 0.62, 1);
        tag.style.transform = map ? `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-17px, -50%)` : `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%) scale(${k.toFixed(3)})`;
        tag.style.zIndex = String(1000 - Math.round(far));
      }
      tag.classList.toggle('visited', g.visited.includes(place.id));
      tag.classList.toggle('target', g.flyingTo === i);
      tag.style.opacity = hide ? '0' : '1';
      tag.style.pointerEvents = hide ? 'none' : 'auto';
    }
    // Fade the beam out when you are right next to it, so it never cuts through the character.
    const d = Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z);
    mat.uniforms.opacity.value = 0.16 * THREE.MathUtils.smoothstep(d, 10, 40);
  });
  const tagPos = useMemo(() => {
    const d = BUILDING_D[i] ?? 0;
    const a = layoutAngle(i);
    const th = Math.atan2(-Math.cos(a), -Math.sin(a));
    return [-d * Math.sin(th), TAG_Y[i] ?? 20, -d * Math.cos(th)] as [number, number, number];
  }, [i]);
  return (
    <group position={[p.x, p.y, p.z]}>
      <mesh position-y={210} material={mat}><cylinderGeometry args={[0.7, 1.4, 400, 12, 1, true]} /></mesh>
      {/* round city border: the whole circle counts as arriving */}
      {(
        <>
          <mesh rotation-x={-Math.PI / 2} position-y={0.13} material={borderMat}><ringGeometry args={[CITY_R[i] - 0.9, CITY_R[i] + 0.9, 160]} /></mesh>
          <mesh rotation-x={-Math.PI / 2} position-y={0.02} material={fillMat}><circleGeometry args={[CITY_R[i], 96]} /></mesh>
        </>
      )}
      {/* landing pad */}
      {(
        <>
          <mesh rotation-x={-Math.PI / 2} position-y={0.07} receiveShadow><circleGeometry args={[3.4, 40]} /><meshStandardMaterial color="#e8e4dc" roughness={0.7} /></mesh>
          <mesh rotation-x={-Math.PI / 2} position-y={0.09}><ringGeometry args={[2.9, 3.3, 48]} /><meshBasicMaterial color={new THREE.Color(place.color).multiplyScalar(1.4)} toneMapped={false} /></mesh>
        </>
      )}
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.11} material={ringMat}><ringGeometry args={[3.3, 3.5, 48]} /></mesh>
    </group>
  );
}

/** Hairline dashed arcs showing the route between consecutive stops (1px, never clutters close-ups). */
function RouteLines() {
  const lines = useMemo(() => placePos.slice(0, ROUTE_N - 1).map((a, i) => {
    const g = new THREE.BufferGeometry().setFromPoints(flightCurve(a, placePos[i + 1]).getPoints(64));
    const l = new THREE.Line(g, new THREE.LineDashedMaterial({ color: '#cfe6ff', dashSize: 7, gapSize: 5, transparent: true, opacity: 0.4, depthWrite: false }));
    l.computeLineDistances();
    return l;
  }), []);
  return <>{lines.map((l, i) => <primitive key={i} object={l} />)}</>;
}

/** Small tags over the community spots (iHub, eChai…), only when you are close to them. */
function SpotTags() {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame((s) => {
    const g = useGame.getState();
    for (const id in spotEls) {
      const el = spotEls[id], p = spotPos[id];
      if (!el) continue;
      let show = !!p && g.phase === 'world' && !g.mapMode;
      if (show && p) {
        const far = p.distanceTo(s.camera.position);
        v.copy(p).project(s.camera);
        const y = (-v.y * 0.5 + 0.5) * s.size.height;
        show = v.z < 1 && far < 260 && y > 150;
        if (show) {
          const x = (v.x * 0.5 + 0.5) * s.size.width;
          const k = THREE.MathUtils.clamp(110 / far, 0.6, 1);
          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%) scale(${k.toFixed(3)})`;
          el.style.zIndex = String(900 - Math.round(far));
        }
      }
      el.style.opacity = show ? '1' : '0';
      el.style.pointerEvents = show ? 'auto' : 'none';
    }
  });
  return null;
}

export function Markers() {
  return (
    <group>
      {allPlaces.map((_, i) => <Marker key={i} i={i} />)}
      <RouteLines />
      <SpotTags />
    </group>
  );
}
