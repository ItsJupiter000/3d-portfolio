import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer, N8AO, SMAA, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useGame } from '../store';
import { Birds, Clouds } from './Ambient';
import { Ghosts } from './Ghosts';
import { Hero } from './Hero';
import { Lighting } from './Lighting';
import { MapLabels } from './MapLabels';
import { Markers } from './Markers';
import { Places } from './Places';
import { Terrain } from './Terrain';
import { installStylize } from './stylize';

installStylize();

/**
 * One persistent scene for both the home screen and the game, so nothing is
 * re-mounted (no flashing) when you press Start.
 */
export function Experience() {
  const quality = useGame((s) => s.quality);
  const high = quality === 'high';
  return (
    <Canvas
      shadows={high}
      dpr={high ? [1, 1.6] : [0.8, 1.25]}
      gl={{ antialias: !high, powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: 50, near: 0.3, far: 12000, position: [0, 60, 60] }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0; }}
    >
      <Lighting />
      <Terrain />
      <Places />
      <Markers />
      <MapLabels />
      <Clouds />
      <Birds />
      <Ghosts />
      <Hero />
      {high && (
        <EffectComposer multisampling={0}>
          <N8AO halfRes quality="performance" aoRadius={2.5} distanceFalloff={1.2} intensity={2.4} color="#4a3a30" />
          <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.35} />
          <SMAA />
          <Vignette offset={0.35} darkness={0.32} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
