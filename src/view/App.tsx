import type React from 'react';
import { useState } from 'react';
import { newRun } from '../engine/run';
import type { RunState } from '../engine/types';
import { Tape } from './Atmosphere';
import { bed } from './audio';
import { Ending } from './Ending';
import { Fight } from './Fight';
import { Insert, Menu, Shelf } from './Front';
import { Prep } from './Prep';

type Screen = { s: 'menu' } | { s: 'shelf' } | { s: 'insert'; film: string } | { s: 'prep' } | { s: 'fight' } | { s: 'end' };

export function App() {
  const [screen, setScreen] = useState<Screen>({ s: 'menu' });
  const [run, setRun] = useState<RunState | null>(null);

  const go = (next: Screen) => {
    if (next.s === 'menu' || next.s === 'shelf') bed('store');
    if (next.s === 'prep') bed('woods');
    if (next.s === 'fight') bed('attack');
    if (next.s === 'end' || next.s === 'insert') bed('none');
    setScreen(next);
  };

  let body: React.JSX.Element;
  switch (screen.s) {
    case 'menu':
      body = <Menu onEnter={() => go({ s: 'shelf' })} />;
      break;
    case 'shelf':
      body = <Shelf onBack={() => go({ s: 'menu' })} onRent={(film) => go({ s: 'insert', film })} />;
      break;
    case 'insert':
      body = <Insert film={screen.film} onDone={() => { setRun(newRun(screen.film, (Date.now() % 1e9) | 0)); go({ s: 'prep' }); }} />;
      break;
    case 'prep':
      body = <Prep run={run!} onResult={(state) => { setRun(state); if (state.fight) go({ s: 'fight' }); }} />;
      break;
    case 'fight':
      body = (
        <Fight
          key={`${run!.act}`}
          run={run!}
          onRun={setRun}
          onDone={(next) => { setRun(next); go(next.outcome === 'playing' ? { s: 'prep' } : { s: 'end' }); }}
        />
      );
      break;
    case 'end':
      body = <Ending run={run!} onRewind={() => { setRun(null); go({ s: 'menu' }); }} onShelf={() => { setRun(null); go({ s: 'shelf' }); }} />;
      break;
  }

  return (
    <div className="app">
      {body}
      <Tape />
    </div>
  );
}
