/**
 * Live visitor presence via Supabase Realtime (broadcast + presence; no database tables needed).
 * Enabled only when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set (see .env.example).
 */
import { create } from 'zustand';
import { hero } from '../store';

export type Peer = { id: string; x: number; y: number; z: number; h: number; color: string; seen: number };

/** Mutable map of other visitors, read every frame by <Ghosts/>. */
export const peers = new Map<string, Peer>();

export const usePresence = create<{ enabled: boolean; online: number }>(() => ({ enabled: false, online: 0 }));

const PALETTE = ['#ff7aa2', '#ffd166', '#5b8cff', '#c46bff', '#ff8a5b', '#38bdf8', '#a3e635'];
const myId = Math.random().toString(36).slice(2, 10);
const myColor = PALETTE[Math.floor(Math.random() * PALETTE.length)];

let started = false;

export async function startPresence() {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (started || !url || !key) return;
  started = true;
  try {
    const { createClient } = await import('@supabase/supabase-js'); // loaded only when configured
    const sb = createClient(url, key, { auth: { persistSession: false } });
    const ch = sb.channel('uttam-journey', { config: { broadcast: { self: false }, presence: { key: myId } } });

    ch.on('broadcast', { event: 'pos' }, ({ payload }) => {
      const p = payload as Omit<Peer, 'seen'>;
      if (p.id === myId) return;
      peers.set(p.id, { ...p, seen: performance.now() });
    });
    ch.on('presence', { event: 'sync' }, () => {
      const ids = Object.keys(ch.presenceState());
      usePresence.setState({ online: ids.length });
      for (const id of peers.keys()) if (!ids.includes(id)) peers.delete(id);
    });

    ch.subscribe(async (status) => {
      if (status !== 'SUBSCRIBED') return;
      usePresence.setState({ enabled: true });
      await ch.track({ joined: Date.now() });
      let last = { x: NaN, y: NaN, z: NaN, h: NaN };
      let idle = 0;
      setInterval(() => {
        const { x, y, z } = hero.pos;
        const h = hero.yaw;
        const moved = Math.abs(x - last.x) > 0.05 || Math.abs(z - last.z) > 0.05 || Math.abs(h - last.h) > 0.01 || Math.abs(y - last.y) > 0.05;
        // ~5 Hz while moving, a heartbeat every ~3 s while parked.
        if (!moved && ++idle < 15) return;
        idle = 0;
        last = { x, y, z, h };
        ch.send({ type: 'broadcast', event: 'pos', payload: { id: myId, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), h: +h.toFixed(3), color: myColor } });
      }, 200);
    });

    // Drop peers we have not heard from for a while.
    setInterval(() => {
      const now = performance.now();
      for (const [id, p] of peers) if (now - p.seen > 12000) peers.delete(id);
    }, 3000);
  } catch (e) {
    console.warn('Presence unavailable', e);
  }
}

if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as Record<string, unknown>).__peers = peers;
