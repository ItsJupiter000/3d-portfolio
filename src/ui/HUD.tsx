import { useEffect, useRef, useState } from 'react';
import { flyTo, northUp, recenter, skipFlight, toggleTilt } from '../actions';
import { allPlaces, profile, stops } from '../data/resume';
import { indiaRings, placePos, SCALE, unproject } from '../geo';
import { usePresence } from '../realtime/presence';
import { cam, flight, hero, input, useGame, zoomBy, type TimeMode } from '../store';
import { istTime, sunState } from '../sun';
import { isMuted, setMuted } from './sound';
import { PlaceTags } from './PlaceTags';
import { Search } from './Search';
import { SidePanel, SideRail } from './Sections';
import { StopCard } from './StopCard';

/* ------------------------------------------------------------ Top bar */
function TopBar() {
  return (
    <div className="topbar">
      <button className="chip-brand" onClick={() => useGame.getState().set({ phase: 'home', card: null })} title="Home">
        <span>UG</span><b>{profile.name}</b>
      </button>
      <Search />
    </div>
  );
}

/** Live IST clock + sun/moon + visitors online (shown under the minimap). */
function LiveLine() {
  const timeMode = useGame((s) => s.timeMode);
  const [now, setNow] = useState(new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(id); }, []);
  const sun = sunState(timeMode, now);
  const presence = usePresence();
  return (
    <div className="liveline">
      <i className="live-dot" />
      <span>{istTime(now)} IST {sun.elevation > 0 ? '☀️' : '🌙'}</span>
      {presence.enabled && <span>· 👥 {presence.online}</span>}
    </div>
  );
}

/* ------------------------------------------------------------ Journey bar: previous · current · next */
const KIND_ICON: Record<string, string> = { Education: '🎓', Work: '💼', Project: '⚓', Remote: '🏠' };
function JourneyBar() {
  const at = useGame((s) => s.at);
  const flyingTo = useGame((s) => s.flyingTo);
  const visited = useGame((s) => s.visited);
  const last = stops.length - 1;
  const stepFrom = (i: number | null, d: 1 | -1) => {
    if (i === null) return null;
    if (allPlaces[i].kind === 'Remote') return d > 0 ? (() => { const u = stops.findIndex((p) => !visited.includes(p.id)); return u >= 0 ? u : null; })() : null;
    const j = i + d;
    return j >= 0 && j <= last ? j : null;
  };
  const flying = flyingTo !== null;
  const prev = flying ? flight.origin : stepFrom(at, -1);
  const cur = flying ? flyingTo : at;
  const next = flying ? stepFrom(flyingTo, 1) : stepFrom(at, 1);
  const side = (i: number | null, label: string, arrow: string) => (
    <button className={`j-side ${i === null ? 'none' : ''}`} disabled={i === null || flying} onClick={() => i !== null && flyTo(i)} style={{ ['--c' as string]: i !== null ? allPlaces[i].color : '#fff' }}>
      <small>{arrow === '‹' ? `‹ ${label}` : `${label} ›`}</small>
      <b>{i !== null ? allPlaces[i].name : '—'}</b>
    </button>
  );
  const p = cur !== null ? allPlaces[cur] : null;
  return (
    <div className={`journey ${flying ? 'flying' : ''}`} style={{ ['--c' as string]: p?.color ?? '#2ee6a6' }}>
      {side(prev, flying ? 'From' : 'Previous', '‹')}
      <div className="j-cur">
        <small>{flying ? '✈ Flying to' : 'You are here'}</small>
        <b>{p ? <><span>{KIND_ICON[p.kind]}</span>{p.name}</> : 'Free flight'}</b>
        {p && <em>{p.city} · {p.year}{flying && <FlightLeft />}</em>}
      </div>
      {side(next, 'Next stop', '›')}
    </div>
  );
}

/* ------------------------------------------------------------ Flight effects: letterbox, cloud veil */
function FlightFx({ hud }: { hud: React.RefObject<HTMLDivElement | null> }) {
  const veil = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const bump = (u: number, c: number) => Math.exp(-(((u - c) / 0.11) ** 2));
    const tick = () => {
      const take = flight.phase === 'takeoff';
      hud.current?.classList.toggle('cinematic', take);
      let op = 0;
      if (flight.phase === 'cruise') {
        const t = flight.t, u = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        op = Math.max(bump(u, 0.2), bump(u, 0.8));
      }
      if (veil.current) { veil.current.style.opacity = op.toFixed(3); veil.current.style.visibility = op > 0.01 ? 'visible' : 'hidden'; }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [hud]);
  return (
    <>
      <div className="cine-bars"><i /><i /></div>
      <div className="veil" ref={veil}>{Array.from({ length: 10 }, (_, k) => <i key={k} style={{ ['--k' as string]: k }} />)}</div>
    </>
  );
}

/* ------------------------------------------------------------ Minimap */
function Minimap() {
  const ref = useRef<HTMLCanvasElement>(null);
  const needle = useRef<HTMLElement>(null);
  const tilt = useRef<HTMLSpanElement>(null);
  const coords = useRef<HTMLSpanElement>(null);
  const scaleBar = useRef<HTMLElement>(null);
  const scaleTxt = useRef<HTMLElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    const S = c.width;
    const cx = (Math.min(...placePos.map((p) => p.x)) + Math.max(...placePos.map((p) => p.x))) / 2;
    const cz = (Math.min(...placePos.map((p) => p.z)) + Math.max(...placePos.map((p) => p.z))) / 2;
    const span = Math.max(Math.max(...placePos.map((p) => p.x)) - Math.min(...placePos.map((p) => p.x)), Math.max(...placePos.map((p) => p.z)) - Math.min(...placePos.map((p) => p.z))) * 1.3;
    const tx = (x: number) => ((x - cx) / span + 0.5) * S;
    const tz = (z: number) => ((z - cz) / span + 0.5) * S;
    let raf = 0;
    const draw = () => {
      g.clearRect(0, 0, S, S);
      g.fillStyle = 'rgba(30,80,120,0.55)'; g.fillRect(0, 0, S, S);
      g.fillStyle = 'rgba(170,205,140,0.85)';
      for (const r of indiaRings) { g.beginPath(); r.forEach(([x, z], i) => (i ? g.lineTo(tx(x), tz(z)) : g.moveTo(tx(x), tz(z)))); g.closePath(); g.fill(); }
      const visited = useGame.getState().visited;
      allPlaces.forEach((p, i) => {
        const x = tx(placePos[i].x), y = tz(placePos[i].z);
        g.fillStyle = visited.includes(p.id) ? p.color : '#fff';
        g.beginPath(); g.arc(x, y, i === allPlaces.length - 1 ? 3.5 : 4, 0, Math.PI * 2); g.fill();
        if (i === allPlaces.length - 1) { g.strokeStyle = p.color; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 6.5, 0, Math.PI * 2); g.stroke(); }
      });
      const px = tx(hero.pos.x), pz = tz(hero.pos.z);
      g.save(); g.translate(px, pz); g.rotate(Math.PI - hero.yaw);
      g.fillStyle = '#2ee6a6'; g.strokeStyle = '#06131f'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(0, 2.5); g.lineTo(-5, 5); g.closePath(); g.fill(); g.stroke();
      g.restore();
      // Compass needle, coordinates and scale bar (direct DOM writes, no React re-render per frame).
      if (needle.current) needle.current.style.transform = `rotate(${cam.yaw}rad)`;
      if (tilt.current) tilt.current.textContent = useGame.getState().mapMode ? '3D' : '2D';
      if (coords.current) {
        const [lon, lat] = unproject(hero.pos.x, hero.pos.z);
        coords.current.textContent = `${lat.toFixed(2)}°N  ${lon.toFixed(2)}°E`;
      }
      if (scaleBar.current && scaleTxt.current) {
        const pxPerUnit = window.innerHeight / 2 / (cam.dist * Math.tan((25 * Math.PI) / 180));
        const kmPerUnit = 111.32 / SCALE;
        const maxKm = (70 / pxPerUnit) * kmPerUnit;
        const nice = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].filter((k) => k <= maxKm).pop() ?? 0.5;
        scaleBar.current.style.width = `${Math.round((nice / kmPerUnit) * pxPerUnit)}px`;
        scaleTxt.current.textContent = nice < 1 ? `${nice * 1000} m` : `${nice} km`;
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    // Click the minimap to fly to the nearest place.
    const onClick = (e: MouseEvent) => {
      const r = c.getBoundingClientRect();
      const mx = ((e.clientX - r.left) / r.width) * S, my = ((e.clientY - r.top) / r.height) * S;
      let best = -1, bd = 18;
      placePos.forEach((p, i) => { const d = Math.hypot(tx(p.x) - mx, tz(p.z) - my); if (d < bd) { bd = d; best = i; } });
      if (best >= 0) flyTo(best);
    };
    c.addEventListener('click', onClick);
    return () => { cancelAnimationFrame(raf); c.removeEventListener('click', onClick); };
  }, []);
  return (
    <div className="mapbox">
      <div className="minimap"><canvas ref={ref} width={150} height={150} title="Click a place to fly there" /></div>
      <div className="maptools">
        <button onClick={northUp} title="North up (N)" className="compass"><i ref={needle}><b /></i></button>
        <button onClick={toggleTilt} title="Toggle 2D map / 3D view (M)"><span ref={tilt}>2D</span></button>
        <button onClick={recenter} title="Back to the character (L)">◎</button>
      </div>
      <LiveLine />
      <div className="mapmeta">
        <span ref={coords} />
        <span className="scale"><i ref={scaleBar} /><em ref={scaleTxt} /></span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Destination dock */
function FlightLeft() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (ref.current && flight.phase !== 'idle') {
        const units = flight.curve ? flight.curve.getLength() * (1 - flight.t) : hero.pos.distanceTo(placePos[flight.target]);
        ref.current.textContent = ` · ${Math.max(0, Math.round(units * (111.32 / SCALE)))} km`;
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <span ref={ref} className="km" />;
}

function Dock() {
  const visited = useGame((s) => s.visited);
  const flyingTo = useGame((s) => s.flyingTo);
  const card = useGame((s) => s.card);
  if (flyingTo !== null) {
    const p = allPlaces[flyingTo];
    return (
      <div className="dock flying" style={{ ['--c' as string]: p.color }}>
        <span className="fly-label">🚀 Flying to <b>{p.name}</b><FlightLeft /></span>
        <button className="btn primary small" onClick={skipFlight}>⏭ Skip ride</button>
      </div>
    );
  }
  return (
    <div className={`dock ${card !== null ? 'dim' : ''}`}>
      {allPlaces.map((p, i) => (
        <button key={p.id} className={`dest ${visited.includes(p.id) ? 'done' : ''} ${p.kind === 'Remote' ? 'remote' : ''}`} style={{ ['--c' as string]: p.color }} onClick={() => flyTo(i)} title={`Fly to ${p.name} · ${p.sub}`}>
          <i />{p.name}{p.kind === 'Remote' && <small>remote</small>}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ Movement pad */
function HoldButton({ label, title, set, className = '' }: { label: string; title: string; set: (on: boolean) => void; className?: string }) {
  const on = (e: React.PointerEvent) => { e.preventDefault(); (e.target as HTMLElement).setPointerCapture(e.pointerId); set(true); };
  const off = () => set(false);
  return <button className={`pad-btn ${className}`} title={title} onPointerDown={on} onPointerUp={off} onPointerCancel={off} onLostPointerCapture={off} onContextMenu={(e) => e.preventDefault()}>{label}</button>;
}

function Pad() {
  const axis = (k: 'x' | 'z' | 'up', v: number) => (on: boolean) => {
    if (on) { input[k] = v; if (useGame.getState().flyingTo === null) useGame.getState().set({ card: null }); }
    else if (input[k] === v) input[k] = 0;
  };
  return (
    <div className="pad">
      <div className="dpad">
        <HoldButton label="▲" title="Forward (W)" set={axis('z', 1)} className="u" />
        <HoldButton label="◀" title="Left (A)" set={axis('x', -1)} className="l" />
        <HoldButton label="▶" title="Right (D)" set={axis('x', 1)} className="r" />
        <HoldButton label="▼" title="Back (S)" set={axis('z', -1)} className="d" />
      </div>
      <div className="vpad">
        <HoldButton label="⤒" title="Fly up (Space / E)" set={axis('up', 1)} />
        <HoldButton label="⚡" title="Boost (Shift)" set={(on) => { input.boost = on; }} className="boost" />
        <HoldButton label="⤓" title="Go down (Q)" set={axis('up', -1)} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Zoom + settings */
function Corner() {
  const { timeMode, quality } = useGame();
  const [open, setOpen] = useState(false);
  const [muted, setM] = useState(isMuted());
  const zoomHold = useRef<number>(0);
  const startZoom = (f: number) => { zoomBy(f); clearInterval(zoomHold.current); zoomHold.current = window.setInterval(() => zoomBy(f), 60); };
  const stopZoom = () => clearInterval(zoomHold.current);
  const times: [TimeMode, string][] = [['live', 'Live'], ['dawn', '🌅'], ['noon', '☀️'], ['sunset', '🌇'], ['night', '🌙']];
  return (
    <div className="corner">
      <div className="zoom">
        <button onPointerDown={() => startZoom(0.93)} onPointerUp={stopZoom} onPointerLeave={stopZoom} title="Zoom in (+ / pinch)">+</button>
        <button onPointerDown={() => startZoom(1.08)} onPointerUp={stopZoom} onPointerLeave={stopZoom} title="Zoom out (− / pinch)">−</button>
      </div>
      <button className="round" onClick={() => setOpen(!open)} title="Settings">⚙</button>
      <button className="round wide" onClick={() => useGame.getState().set({ recruiter: true })}>Résumé</button>
      {open && (
        <div className="settings">
          <label>Time of day</label>
          <div className="seg">{times.map(([t, l]) => <button key={t} className={timeMode === t ? 'on' : ''} onClick={() => useGame.getState().set({ timeMode: t })}>{l}</button>)}</div>
          <label>Graphics</label>
          <div className="seg">
            <button className={quality === 'high' ? 'on' : ''} onClick={() => useGame.getState().set({ quality: 'high' })}>High</button>
            <button className={quality === 'low' ? 'on' : ''} onClick={() => useGame.getState().set({ quality: 'low' })}>Smooth</button>
          </div>
          <label>Sound</label>
          <div className="seg"><button className={!muted ? 'on' : ''} onClick={() => { setMuted(false); setM(false); }}>On</button><button className={muted ? 'on' : ''} onClick={() => { setMuted(true); setM(true); }}>Off</button></div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ Clicked building */
function InfoCard() {
  const info = useGame((s) => s.info);
  if (!info) return null;
  return (
    <div className="info" onClick={() => useGame.getState().set({ info: null })}>
      <div className="info-card" onClick={(e) => e.stopPropagation()}>
        <button className="card-close" onClick={() => useGame.getState().set({ info: null })}>×</button>
        {info.subtitle && <div className="card-eyebrow">{info.subtitle}</div>}
        <h2>{info.title}</h2>
        <ul>{info.body.map((b) => <li key={b}>{b}</li>)}</ul>
        {info.tech && <div className="card-skills">{info.tech.map((t) => <span key={t}>{t}</span>)}</div>}
        {info.link && <a className="btn glass" href={info.link} target="_blank" rel="noreferrer">Open link ↗</a>}
      </div>
    </div>
  );
}

const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
const GUIDE: [string, string][] = touch
  ? [['Drag', 'Look'], ['Pinch', 'Zoom'], ['⤒ ⤓', 'Fly up / down']]
  : [['W A S D', 'Move'], ['Space / Q', 'Up / down'], ['Shift', 'Boost'], ['Drag', 'Look'], ['Scroll', 'Zoom'], ['N', 'North up'], ['M', '2D / 3D'], ['Enter', 'Next']];

/** The controls guide, always visible at the bottom. */
function Guide() {
  return (
    <div className="guide" aria-label="Controls">
      {GUIDE.map(([k, v]) => <span key={v}><kbd>{k}</kbd>{v}</span>)}
    </div>
  );
}

/** Map hotkeys: N north-up, M 2D/3D, L recenter. */
function useMapKeys() {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const key = e.key.toLowerCase();
      if (key === 'n') northUp();
      if (key === 'm') toggleTilt();
      if (key === 'l') recenter();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
}

/** Banner over the 2D journey map. */
function MapBanner() {
  const mapMode = useGame((s) => s.mapMode);
  if (!mapMode) return null;
  return (
    <div className="map-banner">
      <b>Journey map</b>
      <span>Tap a city to fly there</span>
      <button onClick={toggleTilt}>Back to 3D</button>
    </div>
  );
}

export function HUD() {
  useMapKeys();
  const hudRef = useRef<HTMLDivElement>(null);
  const cardOpen = useGame((s) => s.card !== null);
  const panelOpen = useGame((s) => s.panel !== null);
  const flying = useGame((s) => s.flyingTo !== null);
  const mapMode = useGame((s) => s.mapMode);
  return (
    <div ref={hudRef} className={`hud ${cardOpen ? 'card-open' : ''} ${panelOpen ? 'panel-open' : ''} ${flying ? 'flying' : ''} ${mapMode ? 'map-mode' : ''}`}>
      <PlaceTags />
      <FlightFx hud={hudRef} />
      <TopBar />
      <JourneyBar />
      <MapBanner />
      <SideRail />
      <SidePanel />
      <Minimap />
      <StopCard />
      <Dock />
      <Pad />
      <Corner />
      <InfoCard />
      <Guide />
    </div>
  );
}
