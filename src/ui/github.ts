import { useEffect, useState } from 'react';
import { profile } from '../data/resume';

/** Latest public GitHub event, refreshed every 5 minutes. */
export function useLiveGithub() {
  const [ev, setEv] = useState<{ text: string; url: string } | null>(null);
  useEffect(() => {
    const load = () =>
      fetch(`https://api.github.com/users/${profile.githubUser}/events/public?per_page=10`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((list: { type: string; repo: { name: string }; created_at: string }[]) => {
          const e = list[0];
          if (!e) return;
          const m = Math.round((Date.now() - new Date(e.created_at).getTime()) / 60000);
          const ago = m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`;
          const verb: Record<string, string> = { PushEvent: 'pushed to', CreateEvent: 'created', PullRequestEvent: 'PR on', WatchEvent: 'starred', ForkEvent: 'forked' };
          setEv({ text: `${verb[e.type] ?? 'active on'} ${e.repo.name.split('/')[1]} · ${ago} ago`, url: `https://github.com/${e.repo.name}` });
        })
        .catch(() => setEv(null));
    load();
    const id = setInterval(load, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, []);
  return ev;
}
