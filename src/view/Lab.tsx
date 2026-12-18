import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CAST } from '../data/cast';
import { apply, film, newMember, newRun } from '../engine/run';
import type { RunState } from '../engine/types';
import { Tape } from './Atmosphere';
import { Fight } from './Fight';
import './styles.css';

/** Dev-only page: real fights at phone size, side by side, for layout checks. */

const DECK = ['shove', 'duck', 'scream', 'machete', 'flashlight', 'trash_lid', 'whistle', 'chainsaw'];
const ORDER = ['nadia', 'earl', 'wendy', 'penny', 'rex', 'skip'];

function fightOf(size: number, act: number, seed: number): RunState {
  const run = newRun('camp_bloodlake', seed);
  const f = film(run);
  run.act = act;
  run.place = f.acts[act].start;
  run.time = f.marks[act] + 1;
  run.deck = act === 1 ? DECK.filter((c) => c !== 'flashlight') : DECK;
  run.cast = ORDER.slice(0, size).filter((id) => CAST[id]).map((id) => newMember(id));
  return apply(run, { t: 'wait' }).state;
}

function Slot({ n, act, w, h }: { n: number; act: number; w: number; h: number }) {
  const [run, setRun] = useState(() => fightOf(n, act, 7 + n));
  return (
    <div className="app" style={{ width: w, height: h, margin: 0, flex: '0 0 auto' }}>
      {run.fight ? <Fight key={run.act} run={run} onRun={setRun} onDone={() => setRun(fightOf(n, act, 7 + n))} /> : null}
      <Tape />
    </div>
  );
}

const only = Number(new URLSearchParams(location.search).get('n'));
const SIZES = only ? [only] : [1, 3, 6];

function Lab() {
  const [act, setAct] = useState(0);
  const [w, setW] = useState(375);
  const [h, setH] = useState(740);
  const [gen, setGen] = useState(0);
  return (
    <div style={{ padding: 16, color: '#f3eee6', fontFamily: 'Chakra Petch, sans-serif' }}>
      <div style={{ display: 'flex', gap: 10, marginBottom: 12, alignItems: 'center' }}>
        {[0, 1, 2].map((a) => <button key={a} className="btn small" onClick={() => { setAct(a); setGen(gen + 1); }}>Attack {a + 1}</button>)}
        <button className="btn small" onClick={() => { setW(375); setH(667); setGen(gen + 1); }}>375×667</button>
        <button className="btn small" onClick={() => { setW(390); setH(740); setGen(gen + 1); }}>390×740</button>
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {SIZES.map((n) => <Slot key={`${n}-${gen}`} n={n} act={act} w={w} h={h} />)}
      </div>
    </div>
  );
}

document.body.style.background = '#000';
document.body.style.margin = '0';
createRoot(document.getElementById('root')!).render(<Lab />);
