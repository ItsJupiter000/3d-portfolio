import { work } from '../data/derived';
import { education, productionWork, profile, project, skillGroups } from '../data/resume';
import { useGame } from '../store';

/** Fast, plain résumé for recruiters. */
export function Recruiter() {
  const open = useGame((s) => s.recruiter);
  if (!open) return null;
  return (
    <div className="recruiter">
      <div className="resume">
        <header>
          <div>
            <h1>{profile.name}</h1>
            <p>{profile.role} · {profile.location}</p>
          </div>
          <div className="r-actions">
            <a className="btn primary" href={profile.resume} target="_blank" rel="noreferrer">⬇ Download résumé</a>
            <button className="btn glass" onClick={() => useGame.getState().set({ recruiter: false })}>← Back</button>
          </div>
        </header>
        <div className="links">
          <a href={`mailto:${profile.email}`}>✉ {profile.email}</a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
          <a href={profile.x} target="_blank" rel="noreferrer">X</a>
        </div>
        <p className="summary">{profile.tagline}</p>
        <div className="kpis">
          {[['50,000+', 'properties managed'], ['2,500+', 'real-time users (RBAC)'], ['45→78%', 'test coverage'], ['7-stage', 'CI/CD pipeline'], ['−40%', 'server load (S3)'], ['8.70', 'CGPA']].map(([v, l]) => (
            <div key={l}><b>{v}</b><span>{l}</span></div>
          ))}
        </div>
        <h2>Experience</h2>
        {work.map((e) => (
          <div key={e.title + e.period} className="r-entry">
            <div className="entry-head"><h3>{e.title} · <span>{e.org}</span></h3><span>{e.period}</span></div>
            <ul>{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        ))}
        <h2>Production work</h2>
        <div className="grid">{productionWork.map((p) => <div key={p.title} className="r-card"><h3>{p.title}</h3><p>{p.text}</p><small>{p.tech}</small></div>)}</div>
        <h2>Project</h2>
        <div className="r-entry">
          <div className="entry-head"><h3>{project.title}</h3><a href={project.link} target="_blank" rel="noreferrer">GitHub ↗</a></div>
          <ul>{project.points.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
        <h2>Education</h2>
        {education.map((e) => <div key={e.title} className="edu"><b>{e.title}</b><span>{e.org}</span><span>{e.period}</span><b>{e.score}</b></div>)}
        <h2>Skills</h2>
        {skillGroups.map((g) => <div key={g.group} className="r-skills"><small>{g.group}</small><div className="card-skills">{g.items.map((s) => <span key={s}>{s}</span>)}</div></div>)}
      </div>
    </div>
  );
}
