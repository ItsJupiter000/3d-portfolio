import { useEffect, useState } from 'react';
import { flyTo } from '../actions';
import { educationItems, placesForSkill, projectItems, work } from '../data/derived';
import { allPlaces, project, skillGroups } from '../data/resume';
import { useGame, type Panel } from '../store';
import { useLiveGithub } from './github';
import { rich } from './rich';
import { SkillChip } from './SkillIcon';
import { click } from './sound';

export const TABS: { id: Panel; icon: string; label: string }[] = [
  { id: 'experience', icon: '💼', label: 'Experience' },
  { id: 'projects', icon: '🚀', label: 'Projects' },
  { id: 'skills', icon: '🧠', label: 'Skills' },
  { id: 'education', icon: '🎓', label: 'Education' },
];

const go = (place: number) => {
  if (place < 0) return;
  // On phones the panel covers the map, so close it before flying.
  if (window.innerWidth <= 760) useGame.getState().set({ panel: null });
  flyTo(place);
};

function PlaceChip({ place }: { place: number }) {
  if (place < 0) return null;
  const p = allPlaces[place];
  return (
    <button className="pin" style={{ ['--c' as string]: p.color }} onClick={() => go(place)} title={`Fly to ${p.name}`}>
      📍 {p.name}
    </button>
  );
}

function Experience() {
  return (
    <>
      <p className="panel-sub">{work.length} roles · newest first</p>
      <div className="timeline">
        {work.map((e) => (
          <article key={e.title + e.period} className="t-item" style={{ ['--c' as string]: e.color }}>
            <div className="t-head">
              <span className="t-period">{e.period}</span>
              <PlaceChip place={e.place} />
            </div>
            <h3>{e.title}</h3>
            <div className="t-org">{e.link ? <a href={e.link} target="_blank" rel="noreferrer">{e.org} ↗</a> : e.org} · {e.city}</div>
            <ul>{e.points.map((p) => <li key={p}>{rich(p)}</li>)}</ul>
          </article>
        ))}
      </div>
    </>
  );
}

function Projects() {
  const gh = useLiveGithub();
  return (
    <>
      <p className="panel-sub">Shipped in production, plus one personal build</p>
      {gh && <a className="gh-live" href={gh.url} target="_blank" rel="noreferrer"><i className="live-dot" /> Live on GitHub: {gh.text} ↗</a>}
      <div className="p-grid">
        {projectItems.map((p) => (
          <article key={p.title} className="p-card" style={{ ['--c' as string]: allPlaces[p.place]?.color }}>
            <h3>{p.title}</h3>
            <p>{rich(p.text)}</p>
            <div className="chips">{p.tech.split(' · ').map((t) => <SkillChip key={t} name={t} />)}</div>
            <PlaceChip place={p.place} />
          </article>
        ))}
        <article className="p-card wide" style={{ ['--c' as string]: '#c7a6ff' }}>
          <div className="t-head"><span className="t-period">Personal project</span><a className="pin" href={project.link} target="_blank" rel="noreferrer">GitHub ↗</a></div>
          <h3>{project.title}</h3>
          <ul>{project.points.map((p) => <li key={p}>{rich(p)}</li>)}</ul>
          <div className="chips">{project.tech.map((t) => <SkillChip key={t} name={t} />)}</div>
        </article>
      </div>
    </>
  );
}

function Skills() {
  const total = skillGroups.reduce((a, g) => a + g.items.length, 0);
  return (
    <>
      <p className="panel-sub">{total} skills in {skillGroups.length} groups · <b>✈</b> = fly to where it was used</p>
      {skillGroups.map((g) => (
        <section key={g.group} className="s-group">
          <h4>{g.group} <small>{g.items.length}</small></h4>
          <div className="chips big">
            {g.items.map((s) => {
              const where = placesForSkill(s);
              return <SkillChip key={s} name={s} onClick={where.length ? () => go(where[0]) : undefined} title={where.length ? `Used at ${where.map((i) => allPlaces[i].name).join(', ')}` : undefined} />;
            })}
          </div>
        </section>
      ))}
    </>
  );
}

function Education() {
  return (
    <>
      <p className="panel-sub">From Una to an engineering degree</p>
      <div className="timeline">
        {educationItems.map((e) => {
          const degree = /B\.E\.|Bachelor|Engineering/.test(e.title);
          const subjects = degree && e.place >= 0 ? allPlaces[e.place].skills : [];
          return (
            <article key={e.title} className="t-item edu-item" style={{ ['--c' as string]: e.color }}>
              <div className="edu-badge" aria-hidden="true">{degree ? '🎓' : e.title.startsWith('Higher') ? '🔬' : '🏫'}</div>
              <div className="edu-main">
                <span className="t-period">{e.period}</span>
                <h3>{e.title}</h3>
                <div className="t-org">{e.org}</div>
                <div className="score">{e.score}</div>
                {subjects.length > 0 && (
                  <div className="chips">{subjects.map((x) => <SkillChip key={x} name={x} />)}</div>
                )}
              </div>
              {e.place >= 0 && <button className="fly-ico" onClick={() => go(e.place)} title={`Fly to ${allPlaces[e.place].name}`}>✈</button>}
            </article>
          );
        })}
      </div>
    </>
  );
}

const BODY: Record<Panel, () => React.ReactNode> = { experience: Experience, projects: Projects, skills: Skills, education: Education };

/** Always-visible section tabs stuck to the left edge. */
export function SideRail() {
  const panel = useGame((s) => s.panel);
  return (
    <nav className="rail" aria-label="Sections">
      {TABS.map((t) => (
        <button key={t.id} className={panel === t.id ? 'on' : ''} onClick={() => { click(); useGame.getState().set({ panel: panel === t.id ? null : t.id, ...(window.innerWidth <= 760 ? { card: null } : {}) }); }} title={t.label}>
          <span>{t.icon}</span><b>{t.label}</b>
        </button>
      ))}
    </nav>
  );
}

/** The section popup on the left, styled like the place card. */
export function SidePanel() {
  const panel = useGame((s) => s.panel);
  const [shown, setShown] = useState(panel);
  useEffect(() => { if (panel) setShown(panel); }, [panel]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && useGame.getState().panel) useGame.getState().set({ panel: null }); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  if (!panel || !shown) return null;
  const tab = TABS.find((t) => t.id === shown)!;
  const Body = BODY[shown];
  return (
    <aside className="panel" key={shown}>
      <header className="panel-head">
        <h2><span>{tab.icon}</span>{tab.label}</h2>
        <button className="card-close" onClick={() => useGame.getState().set({ panel: null })} aria-label="Close">×</button>
      </header>
      <div className="panel-body"><Body /></div>
    </aside>
  );
}
