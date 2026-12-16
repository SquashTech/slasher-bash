import { useEffect } from 'react';
import { CAST } from '../data/cast';
import { KILLERS } from '../data/killers';
import { film } from '../engine/run';
import type { RunState } from '../engine/types';
import { Static } from './Atmosphere';
import { sfx } from './audio';

export function Ending({ run, onRewind, onShelf }: { run: RunState; onRewind: () => void; onShelf: () => void }) {
  const f = film(run);
  const lead = CAST[f.lead].name;

  useEffect(() => {
    if (run.outcome === 'won') sfx.win();
  }, [run.outcome]);

  if (run.outcome === 'lost') {
    return (
      <div className="screen ending">
        <Static />
        <h1>THE END</h1>
        <p>{lead} didn't make it to the credits.</p>
        <button className="btn danger" onClick={() => { sfx.vcr(); onRewind(); }}>Be kind, rewind</button>
      </div>
    );
  }

  const alive = run.cast.filter((m) => m.alive);
  const lost = run.cast.filter((m) => !m.alive);
  return (
    <div className="screen ending">
      <div className="credits">
        <div className="c-title">{f.title.toUpperCase()}</div>
        <div className="c-role">starring</div>
        {alive.map((m) => <div key={m.id} className="c-name">{CAST[m.id].name.toUpperCase()}</div>)}
        {lost.length > 0 && <div className="c-role">in memory of</div>}
        {lost.map((m) => <div key={m.id} className="c-name lost">{CAST[m.id].name.toUpperCase()}</div>)}
        <div className="c-role">and</div>
        <div className="c-name">{KILLERS[f.killer].name.toUpperCase()}</div>
        <div className="c-role">as himself</div>
        <div className="c-role" style={{ marginTop: 60 }}>Rented from Reel Time Video</div>
      </div>
      <div className="stay"><button className="btn primary" onClick={() => { sfx.confirm(); onShelf(); }}>Return the tape</button></div>
    </div>
  );
}
