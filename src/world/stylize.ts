import * as THREE from 'three';

/**
 * One art-direction pass for every lit material in the scene, done once at the
 * shader-chunk level so buildings, trees, props and instanced towns all share it:
 *
 *  - contact shading: walls darken softly where they meet the ground
 *    (a cheap "baked ambient occlusion" look, no extra render pass);
 *  - a gentle vertical gradient, so tall buildings get lighter towards the top.
 *
 * Up-facing surfaces (ground, roofs, roads) are left alone, so the floor stays clean.
 * The face normal comes from screen-space derivatives, so it works for any geometry.
 */
let done = false;
export function installStylize() {
  if (done) return;
  done = true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>;

  C.common = `${C.common}
#define STY_COMMON
varying vec3 vStyW;
`;

  C.project_vertex = `${C.project_vertex}
#ifdef STY_COMMON
{
  vec4 styW = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    styW = batchingMatrix * styW;
  #endif
  #ifdef USE_INSTANCING
    styW = instanceMatrix * styW;
  #endif
  vStyW = ( modelMatrix * styW ).xyz;
}
#endif
`;

  C.aomap_fragment = `${C.aomap_fragment}
#if defined( STY_COMMON ) && ( defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) || defined( TOON ) )
{
  vec3 styN = normalize( cross( dFdx( vStyW ), dFdy( vStyW ) ) );
  float wall = 1.0 - smoothstep( 0.55, 0.9, abs( styN.y ) );
  float h = vStyW.y;
  float contact = mix( 0.5, 1.0, smoothstep( 0.0, 3.2, h ) );
  float occl = mix( 1.0, contact, wall );
  float lift = mix( 0.94, 1.05, smoothstep( 0.0, 34.0, h ) );
  reflectedLight.indirectDiffuse *= occl * lift;
  reflectedLight.directDiffuse *= mix( 1.0, occl, 0.55 ) * lift;
}
#endif
`;
}
