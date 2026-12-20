import { arrive } from './actions';
import { startPresence } from './realtime/presence';
import { arrival, cam, flight, hero, useGame } from './store';
import { placePos } from './geo';
import { Home } from './ui/Home';
import { HUD } from './ui/HUD';
import { Recruiter } from './ui/Recruiter';
import { Experience } from './world/Experience';

export default function App() {
  const phase = useGame((s) => s.phase);

  const start = (guided: boolean) => {
    // Land the character at the first stop and pull the camera in behind him.
    hero.pos.copy(placePos[0]);
    hero.vel.set(0, 0, 0);
    hero.yaw = Math.PI;
    cam.yaw = 0;
    cam.dist = 13;
    cam.pitch = 0.3;
    cam.goal = null;
    flight.phase = 'idle';
    hero.teleported = true;
    hero.grounded = true;
    arrival.near = 0;
    useGame.getState().set({ phase: 'world', guided, at: 0 });
    startPresence();
    if (guided) setTimeout(() => arrive(0), 900);
  };

  return (
    <>
      <Experience />
      {phase === 'world' && <HUD />}
      <Home onStart={start} />
      <Recruiter />
    </>
  );
}
