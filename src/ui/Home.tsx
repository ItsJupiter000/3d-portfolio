import { heroStats, profile, skillGroups } from '../data/resume';
import { useGame } from '../store';
import { chime } from './sound';

const ticker = skillGroups.flatMap((g) => g.items);

/** Landing screen, drawn over the live 3D world (the character hovers behind it). */
export function Home({ onStart }: { onStart: (guided: boolean) => void }) {
  const phase = useGame((s) => s.phase);
  if (phase !== 'home') return null;
  return (
    <div className="home">
      <nav className="home-nav">
        <div className="mark"><span>UG</span>{profile.name}</div>
        <div className="nav-links">
          <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a href={`mailto:${profile.email}`}>Contact</a>
          <a className="pill" href={profile.resume} target="_blank" rel="noreferrer">Résumé ↗</a>
        </div>
      </nav>

      <section className="home-hero">
        <div className="badge"><i /> Software Engineer · {profile.location}</div>
        <h1>
          Hi, I'm {profile.first}.
          <span>I build software that ships.</span>
        </h1>
        <p>{profile.tagline}</p>
        <div className="home-cta">
          <button className="btn primary big" onClick={() => { chime(); onStart(true); }}>Start the journey <b>→</b></button>
          <button className="btn glass big" onClick={() => { chime(); onStart(false); }}>Fly around freely</button>
          <button className="btn link" onClick={() => useGame.getState().set({ recruiter: true })}>Quick résumé view</button>
        </div>
        <div className="home-stats">
          {heroStats.map((s) => <div key={s.label}><b>{s.value}</b><span>{s.label}</span></div>)}
        </div>
      </section>

      <div className="home-foot">
        <div className="ticker"><div>{[...ticker, ...ticker].map((t, i) => <span key={i}>{t}</span>)}</div></div>
        <small>A real 3D map of India · day, sunset &amp; night modes · fly with a jetpack</small>
      </div>
    </div>
  );
}
