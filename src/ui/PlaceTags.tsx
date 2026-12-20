import * as THREE from 'three';
import { flyTo } from '../actions';
import { allPlaces, communitySpots } from '../data/resume';
import { useGame } from '../store';

/** DOM nodes of the floating place-name tags; positioned every frame by world/Markers. */
export const tagEls: (HTMLDivElement | null)[] = [];
/** Community spots (iHub, eChai…): their DOM tags and world positions (set when the city is built). */
export const spotEls: Record<string, HTMLDivElement | null> = {};
export const spotPos: Record<string, THREE.Vector3> = {};

const KIND_ICON: Record<string, string> = { Education: '🎓', Work: '💼', Project: '⚓', Remote: '🏠' };

/** Name tags floating above each place (one plain DOM layer, no extra React roots). */
export function PlaceTags() {
  const mapMode = useGame((s) => s.mapMode);
  return (
    <div className={`tags ${mapMode ? 'map' : ''}`}>
      {allPlaces.map((p, i) => (
        <div key={p.id} ref={(el) => { tagEls[i] = el; }} className={`place-tag ${p.kind === 'Remote' ? 'remote' : ''}`} style={{ ['--c' as string]: p.color, opacity: 0 }} onClick={() => flyTo(i)}>
          <i>{KIND_ICON[p.kind]}</i>
          <span>
            <b>{p.name}{p.kind === 'Remote' && <u>Remote</u>}</b>
            <small>{p.sub}</small>
          </span>
          <em>✓</em>
        </div>
      ))}
      {communitySpots.map((s) => (
        <div key={s.id} ref={(el) => { spotEls[s.id] = el; }} className="spot-tag" style={{ ['--c' as string]: s.color, opacity: 0 }}
          onClick={() => useGame.getState().set({ info: { title: s.name, subtitle: s.sub, body: s.text, link: s.link } })}>
          <i>{s.icon}</i><span><b>{s.name}</b><small>{s.sub}</small></span>
        </div>
      ))}
    </div>
  );
}
