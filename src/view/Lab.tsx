import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CAST } from '../data/cast';
import { apply, film, newMember, newRun } from '../engine/run';
import type { GameEvent, RunState } from '../engine/types';
import { Tape } from './Atmosphere';
import { Battle } from './Battle';
import './styles.css';

/** Dev-only page: real battles at phone size, side by side, for layout checks. */

const KITS: Record<string, string[]> = {
  nadia: ['pocket_knife', 'flashlight'], earl: ['trash_lid', 'frying_pan'], wendy: ['bandages', 'whistle'],
  moss: ['snack_bar'], rex: ['baseball_bat', 'letterman'], skip: ['firecrackers', 'slingshot'],
};
const ORDER = ['nadia', 'earl', 'wendy', 'moss', 'rex', 'skip'];

function battle(size: number, act: number, seed: number): { run: RunState; events: GameEvent[] } {
  const run = newRun('camp_bloodlake', seed);
  const f = film(run);
  run.act = act;
  run.place = f.acts[act].start;
  run.time = f.marks[act] + 1;
  run.cast = ORDER.slice(0, size).filter((id) => CAST[id]).map((id) => ({ ...newMember(id), items: KITS[id] ?? [] }));
  const out = apply(run, { t: 'wait' });
  const start = out.events.findIndex((e) => e.t === 'battleStart');
  const stop = out.events.findIndex((e) => e.t === 'battleEnd');
  return { run, events: out.events.slice(start, stop + 1) };
}

const only = Number(new URLSearchParams(location.search).get('n'));
const SIZES = only ? [only] : [1, 3, 4, 6];

function Lab() {
  const [act, setAct] = useState(1);
  const [w, setW] = useState(375);
  const [h, setH] = useState(740);
  const [gen, setGen] = useState(0);
  return (
    <div style={{ padding: 16, color: '#f3eee6', fontFamily: 'Chakra Petch, sans-serif' }}>
      <div style={{ display: 'flex', gap: 10, marginBottom: 12, alignItems: 'center' }}>
        {[0, 1, 2].map((a) => <button key={a} className="btn small" onClick={() => { setAct(a); setGen(gen + 1); }}>Attack {a + 1}</button>)}
        <button className="btn small" onClick={() => { setW(375); setH(667); setGen(gen + 1); }}>375×667</button>
        <button className="btn small" onClick={() => { setW(390); setH(740); setGen(gen + 1); }}>390×740</button>
        <button className="btn small" onClick={() => setGen(gen + 1)}>Replay</button>
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {SIZES.map((n) => {
          const b = battle(n, act, 7 + n);
          return (
            <div key={`${n}-${gen}`} className="app" style={{ width: w, height: h, margin: 0, flex: '0 0 auto' }}>
              <Battle run={b.run} events={b.events} onDone={() => setGen(gen + 1)} />
              <Tape />
            </div>
          );
        })}
      </div>
    </div>
  );
}

document.body.style.background = '#000';
document.body.style.margin = '0';
createRoot(document.getElementById('root')!).render(<Lab />);
