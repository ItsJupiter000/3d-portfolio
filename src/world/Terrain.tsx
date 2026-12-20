import { useMemo } from 'react';
import * as THREE from 'three';
import { SCALE, bounds, geo, indiaRings, mountains, onLand, placePos, project, rng } from '../geo';
import { useGame } from '../store';
import { Ocean } from './Ambient';

const LAND_DEPTH = 3;

function shapeFrom(ring: [number, number][]) {
  // Shape in the XY plane; rotated -90° about X so shape y -> world -z.
  const s = new THREE.Shape();
  ring.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  return s;
}

/** Soft painted land texture with real biomes (Thar, Rann of Kutch, Deccan, Himalaya) and rivers. */
function paintIndia(size: number) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const W = bounds.maxX - bounds.minX, H = bounds.maxZ - bounds.minZ;
  const tx = (x: number) => ((x - bounds.minX) / W) * size;
  const tz = (z: number) => ((z - bounds.minZ) / H) * size;
  const ll = (lon: number, lat: number) => { const [x, z] = project(lon, lat); return [tx(x), tz(z)] as const; };
  const px = size / W;

  g.fillStyle = '#b8c48f';
  g.fillRect(0, 0, size, size);
  // Fine painterly grain so large flat areas don't look like plastic.
  { const rg = rng(5); const n = size * 40; for (let i = 0; i < n; i++) { const r = rg(); g.fillStyle = r < 0.5 ? 'rgba(255,250,235,0.05)' : 'rgba(70,80,40,0.05)'; g.fillRect(rg() * size, rg() * size, 2 + rg() * 5, 2 + rg() * 5); } }
  const blob = (lon: number, lat: number, rDeg: number, rgb: string, a: number) => {
    const [x, y] = ll(lon, lat);
    const r = rDeg * SCALE * px;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, `rgba(${rgb},${a})`);
    grd.addColorStop(0.6, `rgba(${rgb},${a * 0.6})`);
    grd.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grd;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  };
  blob(77, 18, 6, '205,192,140', 0.55);        // Deccan plateau
  blob(75, 21.5, 3.5, '200,190,138', 0.4);
  blob(71.5, 27, 3.6, '234,214,170', 1);      // Thar
  blob(73, 26, 3, '230,210,168', 0.85);
  blob(70.2, 25.3, 2, '238,220,178', 0.9);
  blob(70.2, 23.9, 1.2, '244,240,230', 0.95); // Rann of Kutch
  blob(71.2, 23.7, 0.8, '240,236,226', 0.9);
  blob(70.8, 21.8, 1.6, '190,196,140', 0.45); // Saurashtra
  blob(80, 26.5, 5, '160,186,124', 0.6);       // Gangetic plain
  blob(75.5, 12, 2.6, '124,160,110', 0.75);      // Western Ghats / Kerala
  blob(73.6, 18.5, 1.4, '130,164,112', 0.55);
  blob(93, 26, 3.2, '118,156,108', 0.8);       // North-east
  blob(77, 34, 4, '190,176,156', 1);          // Ladakh
  blob(77.5, 32.4, 1.8, '246,248,251', 0.95); // snow
  blob(76, 34.8, 1.8, '246,248,251', 0.95);
  blob(79.5, 30.8, 1.4, '242,246,251', 0.9);

  const river = (pts: [number, number][], w: number) => {
    g.strokeStyle = 'rgba(104,166,196,0.85)';
    g.lineWidth = w * px;
    g.lineJoin = g.lineCap = 'round';
    g.beginPath();
    pts.forEach(([lon, lat], i) => { const [x, y] = ll(lon, lat); i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.stroke();
  };
  river([[78.2, 29.9], [78.6, 28.9], [80.3, 26.5], [81.9, 25.4], [83.2, 25.3], [85.1, 25.6], [87.3, 25.2], [88.1, 24.2], [88.4, 22.2]], 1.4);
  river([[81.6, 22.7], [79.9, 23.1], [77.7, 22.6], [75.6, 22.1], [73.7, 21.9], [72.8, 21.65]], 1.1);
  river([[73.2, 24.2], [72.8, 23.6], [72.58, 23.05], [72.4, 22.3]], 0.8);
  river([[77.6, 30.4], [77.3, 28.8], [77.6, 27.2], [78.4, 26.8], [80.0, 25.9], [81.9, 25.4]], 0.9);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function useIndiaGeometry() {
  return useMemo(() => {
    const geom = new THREE.ExtrudeGeometry(indiaRings.map(shapeFrom), { depth: LAND_DEPTH, bevelEnabled: false, curveSegments: 1 });
    const pos = geom.attributes.position, uv = geom.attributes.uv;
    const W = bounds.maxX - bounds.minX, H = bounds.maxZ - bounds.minZ;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = -pos.getY(i);
      uv.setXY(i, (x - bounds.minX) / W, 1 - (z - bounds.minZ) / H);
    }
    uv.needsUpdate = true;
    geom.computeVertexNormals();
    return geom;
  }, []);
}

function Neighbours() {
  const geom = useMemo(() => new THREE.ExtrudeGeometry(geo.neighbours.map((r) => shapeFrom(r.map(([lon, lat]) => project(lon, lat)))), { depth: LAND_DEPTH, bevelEnabled: false, curveSegments: 1 }), []);
  return (
    <mesh geometry={geom} rotation-x={-Math.PI / 2} position-y={-LAND_DEPTH - 0.3} receiveShadow>
      <meshStandardMaterial color="#dcd3bd" roughness={1} />
    </mesh>
  );
}

function StateBorders() {
  const geom = useMemo(() => {
    const pts: number[] = [];
    for (const s of geo.states)
      for (const r of s.rings)
        for (let i = 0; i < r.length; i++) {
          const a = project(...r[i]), b = project(...r[(i + 1) % r.length]);
          pts.push(a[0], 0.06, a[1], b[0], 0.06, b[1]);
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <lineSegments geometry={geom}>
      <lineBasicMaterial color="#ffffff" transparent opacity={0.28} />
    </lineSegments>
  );
}

function Mountains() {
  return (
    <instancedMesh
      args={[undefined, undefined, mountains.length]}
      castShadow
      receiveShadow
      ref={(im) => {
        if (!im) return;
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
        const rand = rng(11);
        mountains.forEach((k, i) => {
          q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * Math.PI);
          m.compose(new THREE.Vector3(k.x, k.h / 2 - 0.1, k.z), q, new THREE.Vector3(k.r * 2, k.h, k.r * 2));
          im.setMatrixAt(i, m);
          im.setColorAt(i, c.set(k.snow ? '#f4f3ef' : k.h > 8 ? '#bcaa90' : '#a3ad80').offsetHSL(0, 0, (rand() - 0.5) * 0.06));
        });
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.computeBoundingSphere();
      }}
    >
      <coneGeometry args={[0.5, 1, 7, 1]} />
      <meshStandardMaterial flatShading roughness={1} />
    </instancedMesh>
  );
}

export function Terrain() {
  const quality = useGame((s) => s.quality);
  const geom = useIndiaGeometry();
  const tex = useMemo(() => paintIndia(quality === 'high' ? 4096 : 2048), [quality]);
  return (
    <group>
      <mesh geometry={geom} rotation-x={-Math.PI / 2} position-y={-LAND_DEPTH} receiveShadow>
        <meshStandardMaterial map={tex} roughness={1} />
      </mesh>
      <Neighbours />
      <StateBorders />
      <Mountains />
      <Ocean />
    </group>
  );
}
