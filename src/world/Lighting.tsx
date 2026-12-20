import { Stars } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { sunState } from '../sun';
import { cam, hero, useGame } from '../store';
import { nightGlow } from './kit';

// Painted sky: a soft gradient from a warm, hazy horizon to a calm blue zenith.
const SKY = {
  day: { top: new THREE.Color('#79acd8'), hor: new THREE.Color('#f1e5d1') },
  dusk: { top: new THREE.Color('#7f8fc0'), hor: new THREE.Color('#f5c193') },
  night: { top: new THREE.Color('#070b22'), hor: new THREE.Color('#1e2a52') },
};
const top = new THREE.Color(), hor = new THREE.Color();

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  fog: false,
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, glow: { value: 1 } },
  vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`,
  fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sun; uniform float glow; varying vec3 vDir;
    void main() {
      float y = vDir.y;
      vec3 c = mix(hor, top, pow(smoothstep(-0.02, 0.62, y), 0.75));
      c = mix(c, hor * 0.92, smoothstep(0.0, -0.25, y));
      float s = max(dot(normalize(vDir), normalize(sun)), 0.0);
      c += vec3(1.0, 0.86, 0.66) * (pow(s, 10.0) * 0.18 + pow(s, 400.0) * 0.7) * glow;
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
});

function SkyDome() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => { ref.current?.position.copy(camera.position); });
  return (
    <mesh ref={ref} material={skyMat} frustumCulled={false} renderOrder={-1}>
      <sphereGeometry args={[8000, 32, 16]} />
    </mesh>
  );
}

/** Real-time sun over Ahmedabad drives the sky, light colour and night glow. */
export function Lighting() {
  const timeMode = useGame((s) => s.timeMode);
  const quality = useGame((s) => s.quality);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id); }, []);
  const sun = useMemo(() => sunState(timeMode, now), [timeMode, now]);

  const light = useRef<THREE.DirectionalLight>(null);
  const moon = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const { scene, gl } = useThree();

  // A soft studio environment so glass and metal reflect something instead of turning black.
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.35;
    return () => { scene.environment = null; env.dispose(); pm.dispose(); };
  }, [scene, gl]);
  const anim = useRef({ day: sun.day, golden: sun.golden });

  useEffect(() => {
    scene.fog = new THREE.Fog('#f1e5d1', 300, 1400);
    return () => { scene.fog = null; };
  }, [scene]);

  useFrame((_, dt) => {
    const a = anim.current;
    a.day = THREE.MathUtils.damp(a.day, sun.day, 2, dt);
    a.golden = THREE.MathUtils.damp(a.golden, sun.golden, 2, dt);
    const night = 1 - a.day;
    const c = hero.pos;
    if (light.current) {
      // Keep the sun's shadow frustum centred on the character (sharp shadows, cheap).
      light.current.position.set(c.x + sun.dir.x * 120, c.y + Math.max(14, sun.dir.y * 120), c.z + sun.dir.z * 120);
      light.current.target.position.copy(c);
      light.current.target.updateMatrixWorld();
      light.current.intensity = 2.7 * a.day;
      light.current.color.setRGB(1, 0.93 - a.golden * 0.2, 0.84 - a.golden * 0.36);
    }
    if (moon.current) {
      moon.current.position.set(c.x - 50, c.y + 100, c.z + 30);
      moon.current.target.position.copy(c);
      moon.current.target.updateMatrixWorld();
      moon.current.intensity = 0.9 * night;
    }
    if (hemi.current) hemi.current.intensity = 0.7 + 0.55 * a.day;
    top.copy(SKY.day.top).lerp(SKY.dusk.top, a.golden * 0.7).lerp(SKY.night.top, night);
    hor.copy(SKY.day.hor).lerp(SKY.dusk.hor, a.golden * 0.75).lerp(SKY.night.hor, night);
    skyMat.uniforms.top.value.copy(top);
    skyMat.uniforms.hor.value.copy(hor);
    skyMat.uniforms.sun.value.copy(sun.dir);
    skyMat.uniforms.glow.value = a.day;
    const sky = hor;
    scene.background = null;
    if (scene.fog) {
      const f = scene.fog as THREE.Fog;
      f.color.copy(sky);
      // Fog recedes as you zoom out, so the whole map stays readable.
      f.far = 1100 + cam.dist * 6;
      f.near = f.far * 0.25;
    }
    scene.environmentIntensity = 0.08 + 0.2 * a.day;
    for (const g of nightGlow) g.mat.emissiveIntensity = 0.04 + g.max * night;
  });

  const shadows = quality === 'high';
  return (
    <>
      <SkyDome />
      <hemisphereLight ref={hemi} args={['#dce8f7', '#b3a585', 1]} />
      <directionalLight
        ref={light}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
        shadow-camera-near={1}
        shadow-camera-far={320}
        shadow-bias={-0.0003}
        shadow-normalBias={0.03}
      />
      <directionalLight ref={moon} color="#9db8ff" />
      {sun.day < 0.7 && <Stars radius={1600} depth={300} count={3000} factor={40} fade speed={0.4} />}
    </>
  );
}
