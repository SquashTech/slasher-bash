import type React from 'react';
import { useState } from 'react';
import { newRun } from '../engine/run';
import type { GameEvent, RunState } from '../engine/types';
import { Tape } from './Atmosphere';
import { bed } from './audio';
import { Battle } from './Battle';
import { Ending } from './Ending';
import { Insert, Menu, Shelf } from './Front';
import { Prep } from './Prep';

type Screen =
  | { s: 'menu' }
  | { s: 'shelf' }
  | { s: 'insert'; film: string }
  | { s: 'prep' }
  | { s: 'battle'; events: GameEvent[] }
  | { s: 'end' };

export function App() {
  const [screen, setScreen] = useState<Screen>({ s: 'menu' });
  const [run, setRun] = useState<RunState | null>(null);

  const go = (next: Screen) => {
    if (next.s === 'menu' || next.s === 'shelf') bed('store');
    if (next.s === 'prep') bed('woods');
    if (next.s === 'battle') bed('attack');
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
      body = (
        <Insert
          film={screen.film}
          onDone={() => {
            setRun(newRun(screen.film, (Date.now() % 1e9) | 0));
            go({ s: 'prep' });
          }}
        />
      );
      break;
    case 'prep':
      body = (
        <Prep
          run={run!}
          onResult={(state, events) => {
            setRun(state);
            const start = events.findIndex((e) => e.t === 'battleStart');
            if (start >= 0) go({ s: 'battle', events: events.slice(start) });
          }}
        />
      );
      break;
    case 'battle':
      body = <Battle run={run!} events={screen.events} onDone={() => go(run!.outcome === 'playing' ? { s: 'prep' } : { s: 'end' })} />;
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
