import { useEffect } from 'react';
import { flyTo, skipFlight } from '../actions';
import { allPlaces, stops } from '../data/resume';
import { useGame } from '../store';
import { rich } from './rich';
import { SkillChip } from './SkillIcon';
import { click } from './sound';

type Slide = { key: string; render: () => React.ReactNode };

/** Transparent story card shown on arrival: Next / Back through overview, roles, skills, then onward. */
export function StopCard() {
  const card = useGame((s) => s.card);
  const slide = useGame((s) => s.cardSlide);
  const visited = useGame((s) => s.visited);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (useGame.getState().card === null || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'Enter') document.querySelector<HTMLButtonElement>('.card-next')?.click();
      if (e.key === 'Escape') useGame.getState().set({ card: null });
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  if (card === null) return null;
  const place = allPlaces[card];
  const isRemote = place.kind === 'Remote';
  const nextIdx = !isRemote && card + 1 < stops.length ? card + 1 : null;
  const unvisited = allPlaces.findIndex((p) => !visited.includes(p.id));

  const slides: Slide[] = [
    {
      key: 'intro',
      render: () => (
        <>
          <div className="card-eyebrow">{place.kind} · {place.year}</div>
          <h2>{place.headline}</h2>
          <div className="card-place">📍 {place.city}</div>
          <p className="card-intro">{rich(place.intro)}</p>
          <div className="card-stats">{place.highlights.map((h) => <div key={h.label}><b>{h.value}</b><span>{h.label}</span></div>)}</div>
        </>
      ),
    },
    ...place.entries.map((e, k) => ({
      key: `e${k}`,
      render: () => (
        <>
          <div className="card-eyebrow">{e.period}</div>
          <h2>{e.title}</h2>
          <div className="card-place">{e.link ? <a href={e.link} target="_blank" rel="noreferrer">{e.org} ↗</a> : e.org}</div>
          <ul>{e.points.map((p) => <li key={p}>{rich(p)}</li>)}</ul>
        </>
      ),
    })),
    ...(place.skills.length
      ? [{
          key: 'skills',
          render: () => (
            <>
              <div className="card-eyebrow">Skills used here</div>
              <h2>Toolbox</h2>
              <div className="card-skills">{place.skills.map((s, k) => <SkillChip key={s} name={s} delay={k * 40} />)}</div>
            </>
          ),
        }]
      : []),
    {
      key: 'next',
      render: () => (
        <>
          <div className="card-eyebrow">What's next</div>
          {nextIdx !== null ? (
            <>
              <h2>Next stop: {allPlaces[nextIdx].name}</h2>
              <p className="card-intro">{allPlaces[nextIdx].year} · {allPlaces[nextIdx].city}</p>
              <div className="card-actions">
                <button className="btn primary card-next" onClick={() => flyTo(nextIdx)}>🚀 Fly there</button>
                <button className="btn glass" onClick={() => { flyTo(nextIdx); skipFlight(); }}>⏭ Skip ride</button>
              </div>
            </>
          ) : (
            <>
              <h2>{isRemote ? 'Back to the map' : 'Journey complete 🎉'}</h2>
              <p className="card-intro">{unvisited >= 0 ? `You haven't visited ${allPlaces[unvisited].name} yet.` : 'You have seen everything. Thanks for flying by!'}</p>
              <div className="card-actions">
                {unvisited >= 0 && <button className="btn primary card-next" onClick={() => flyTo(unvisited)}>🚀 Visit {allPlaces[unvisited].name}</button>}
                <button className="btn glass" onClick={() => useGame.getState().set({ card: null })}>Explore freely</button>
                <button className="btn glass" onClick={() => useGame.getState().set({ card: null, recruiter: true })}>Résumé</button>
              </div>
            </>
          )}
        </>
      ),
    },
  ];
  const i = Math.min(slide, slides.length - 1);
  const go = (d: number) => { click(); useGame.getState().set({ cardSlide: Math.max(0, Math.min(slides.length - 1, i + d)) }); };
  return (
    <div className="card" style={{ ['--c' as string]: place.color }}>
      <button className="card-close" onClick={() => useGame.getState().set({ card: null })} aria-label="Close">×</button>
      <div className="card-body" key={`${card}-${i}`}>{slides[i].render()}</div>
      <div className="card-nav">
        <button className="btn ghost" disabled={i === 0} onClick={() => go(-1)}>← Back</button>
        <div className="dots">{slides.map((s, k) => <i key={s.key} className={k === i ? 'on' : ''} onClick={() => useGame.getState().set({ cardSlide: k })} />)}</div>
        {i < slides.length - 1 ? <button className="btn primary card-next" onClick={() => go(1)}>Next →</button> : <span className="nav-spacer" />}
      </div>
    </div>
  );
}
