// Preprocesses official India boundaries (datameet/maps, Survey-of-India aligned)
// into a compact lon/lat JSON used by the app. Usage: node scripts/build-geo.mjs <dir-with-geo-files>
import fs from 'node:fs';
import path from 'node:path';
import shapefile from 'shapefile';
import simplify from 'simplify-js';
import * as topo from 'topojson-client';

const dir = process.argv[2];
const r = (n) => Math.round(n * 1000) / 1000;
const simp = (ring, tol) =>
  simplify(ring.map(([x, y]) => ({ x, y })), tol, true).map((p) => [r(p.x), r(p.y)]);
const area = (ring) => {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  return Math.abs(a / 2);
};
const polysOf = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);

// Country outline: keep outer rings larger than a small threshold.
const composite = JSON.parse(fs.readFileSync(path.join(dir, 'india-composite.geojson'), 'utf8'));
const india = [];
for (const f of composite.features)
  for (const poly of polysOf(f.geometry)) {
    const outer = poly[0];
    if (area(outer) > 0.05) india.push(simp(outer, 0.03));
  }
india.sort((a, b) => area(b) - area(a));

// States: borders as lines, plus labels.
const states = [];
const src = await shapefile.open(path.join(dir, 'Admin2.shp'), path.join(dir, 'Admin2.dbf'));
for (;;) {
  const { done, value } = await src.read();
  if (done) break;
  const name = value.properties.ST_NM;
  const rings = polysOf(value.geometry)
    .map((p) => p[0])
    .filter((ring) => area(ring) > 0.02)
    .map((ring) => simp(ring, name === 'Gujarat' ? 0.012 : 0.04));
  if (rings.length) states.push({ name, rings });
}

// Neighbouring land (context only) from Natural Earth 50m.
const world = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8'));
const fc = topo.feature(world, world.objects.countries);
const neighbours = [];
for (const f of fc.features) {
  if (f.properties.name === 'India') continue;
  for (const poly of polysOf(f.geometry)) {
    const ring = poly[0];
    const inBox = ring.some(([x, y]) => x > 55 && x < 105 && y > 0 && y < 42);
    if (inBox && area(ring) > 0.1) neighbours.push(simp(ring, 0.05));
  }
}

const out = { india, states, neighbours };
fs.writeFileSync('src/data/geo.json', JSON.stringify(out));
console.log('india rings', india.length, 'pts', india.reduce((s, x) => s + x.length, 0));
console.log('states', states.length, 'pts', states.reduce((s, x) => s + x.rings.reduce((a, b) => a + b.length, 0), 0));
console.log('neighbours', neighbours.length, 'size', (JSON.stringify(out).length / 1024).toFixed(0), 'KB');
