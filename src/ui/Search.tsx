import { useMemo, useState } from 'react';
import { flyTo } from '../actions';
import { allSkills, placesForSkill, work } from '../data/derived';
import { allPlaces, communitySpots } from '../data/resume';
import { useGame, type Panel } from '../store';
import { TABS } from './Sections';

type Hit = { key: string; icon: string; title: string; sub: string; run: () => void };

const openPanel = (p: Panel) => useGame.getState().set({ panel: p });

/** A Google-Maps-style search box: places, roles, skills and sections. */
export function Search() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const index = useMemo<Hit[]>(() => [
    ...allPlaces.map((p, i) => ({ key: `p${i}`, icon: '📍', title: `${p.name} · ${p.sub}`, sub: `${p.city} · ${p.headline}`, run: () => flyTo(i) })),
    ...communitySpots.map((c) => ({ key: `c${c.id}`, icon: c.icon, title: c.name, sub: `Ahmedabad · ${c.sub}`, run: () => flyTo(allPlaces.findIndex((p) => p.id === 'ahmedabad')) })),
    ...work.map((w) => ({ key: `w${w.title}${w.period}`, icon: '💼', title: w.title, sub: `${w.org} · ${w.period}`, run: () => flyTo(w.place) })),
    ...allSkills.map((s) => {
      const where = placesForSkill(s);
      return { key: `s${s}`, icon: '🧠', title: s, sub: where.length ? `Used at ${where.map((i) => allPlaces[i].name).join(', ')}` : 'Skill', run: () => (where.length ? flyTo(where[0]) : openPanel('skills')) };
    }),
    ...TABS.map((t) => ({ key: `t${t.id}`, icon: t.icon, title: t.label, sub: 'Open section', run: () => openPanel(t.id) })),
  ], []);
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return index.filter((h) => h.key.startsWith('p'));
    return index.filter((h) => `${h.title} ${h.sub}`.toLowerCase().includes(s)).slice(0, 7);
  }, [q, index]);
  const pick = (h?: Hit) => { if (!h) return; h.run(); setQ(''); setOpen(false); (document.activeElement as HTMLElement)?.blur(); };
  return (
    <div className="search">
      <span className="search-icon">⌕</span>
      <input
        value={q}
        placeholder="Search places, roles, skills…"
        onChange={(e) => { setQ(e.target.value); setSel(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(hits.length - 1, s + 1)); }
          if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
          if (e.key === 'Enter') pick(hits[sel]);
          if (e.key === 'Escape') (e.target as HTMLInputElement).blur();
        }}
        aria-label="Search"
      />
      {open && hits.length > 0 && (
        <ul className="search-list">
          {hits.map((h, k) => (
            <li key={h.key} className={k === sel ? 'on' : ''} onMouseDown={(e) => { e.preventDefault(); pick(h); }} onMouseEnter={() => setSel(k)}>
              <span>{h.icon}</span>
              <div><b>{h.title}</b><small>{h.sub}</small></div>
            </li>
          ))}
        </ul>
      )}
      {open && hits.length === 0 && <ul className="search-list"><li className="empty">No matches</li></ul>}
    </div>
  );
}
