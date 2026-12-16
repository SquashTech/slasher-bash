import { useEffect, useRef, useState } from 'react';
import { CAST } from '../data/cast';
import { ITEMS } from '../data/items';
import { KILLERS } from '../data/killers';
import { SKILLS } from '../data/skills';
import { film } from '../engine/run';
import type { Effect, GameEvent, RunState } from '../engine/types';
import { art } from './art';
import { sfx } from './audio';
import { Face } from './Face';
import { ItemIcon } from './ItemIcon';

type End = Extract<GameEvent, { t: 'battleEnd' }>;
type Start = Extract<GameEvent, { t: 'battleStart' }>;
type Timed = Extract<GameEvent, { at: number }>;

interface Float { key: number; who: string; text: string; cls: string }
interface Pulse { kind: 'lunge' | 'hurt' | 'stun'; wall: number }

interface View {
  start: Start;
  hp: Record<string, number>;
  khp: number;
  last: Record<string, number>;
  next: Record<string, number>;
  target: string;
  down: string[];
  floats: Float[];
  pulse: Record<string, Pulse>;
  log: { source: string | null; text: string } | null;
  flash: number;
  shake: number;
  end: End | null;
}

/** Real-time lead-in so the banner lands before the timers start. */
const PREROLL = 1300;
const PULSE_MS = 240;

let floatKey = 0;

function sourceName(id: string): string {
  return ITEMS[id]?.name ?? SKILLS[id]?.name ?? id;
}

function effectText(e: Effect, who: string): string {
  const n = CAST[who].name;
  switch (e.kind) {
    case 'blindKiller': return 'His next swing goes wide.';
    case 'stunKiller': return 'He stumbles back.';
    case 'burnKiller': return "He's on fire.";
    case 'heal': return `${n} gets back up.`;
    case 'healParty': return `${n} patches everyone up.`;
    case 'healAlly': return `${n} patches someone up.`;
    case 'weakenKiller': return 'He hesitates.';
    default: return '';
  }
}

function init(start: Start): View {
  const last: Record<string, number> = { killer: 0 };
  const next: Record<string, number> = { killer: start.killer.next };
  for (const p of start.party) { last[p.id] = 0; next[p.id] = p.next; }
  return {
    start,
    hp: Object.fromEntries(start.party.map((p) => [p.id, p.hp])),
    khp: start.killer.hp,
    last, next,
    target: start.target,
    down: [], floats: [], pulse: {}, log: null, flash: 0, shake: 1, end: null,
  };
}

function step(v: View, e: Timed, loud: boolean): View {
  const float = (who: string, text: string, cls: string) => [...v.floats.slice(-10), { key: ++floatKey, who, text, cls }];
  const pulse = (who: string, kind: Pulse['kind']) => ({ ...v.pulse, [who]: { kind, wall: performance.now() } });
  switch (e.t) {
    case 'trigger':
      if (!loud) return v;
      (e.effect.kind === 'heal' || e.effect.kind === 'healParty' || e.effect.kind === 'healAlly' ? sfx.heal : e.effect.kind === 'burnKiller' ? sfx.burn : sfx.find)();
      return effectText(e.effect, e.who) ? { ...v, log: { source: e.source, text: effectText(e.effect, e.who) } } : v;
    case 'burn':
      if (loud) sfx.burn();
      return { ...v, khp: e.killerHp, pulse: pulse('killer', 'hurt'), floats: float('killer', `-${e.amount}`, 'burn') };
    case 'blast':
      if (loud) sfx.strike();
      return { ...v, khp: e.killerHp, pulse: pulse('killer', 'hurt'), floats: float('killer', `-${e.amount}`, 'dmg') };
    case 'strike':
      if (loud) sfx.strike();
      return {
        ...v, khp: e.killerHp, last: { ...v.last, [e.who]: e.at }, next: { ...v.next, [e.who]: e.next },
        pulse: { ...pulse(e.who, 'lunge'), killer: { kind: 'hurt', wall: performance.now() } },
        floats: float('killer', `-${e.amount}`, 'dmg'),
      };
    case 'slash':
      if (loud) sfx.slash();
      return {
        ...v, hp: { ...v.hp, [e.target]: e.hp }, last: { ...v.last, killer: e.at }, next: { ...v.next, killer: e.next },
        pulse: { ...pulse('killer', 'lunge'), [e.target]: { kind: 'hurt', wall: performance.now() } },
        floats: float(e.target, `-${e.amount}`, 'dmg'), flash: v.flash + 1, shake: v.shake + 1,
        log: { source: null, text: `He goes for ${CAST[e.target].name}.` },
      };
    case 'miss':
      if (loud) sfx.miss();
      return { ...v, last: { ...v.last, killer: e.at }, next: { ...v.next, killer: e.next }, pulse: pulse('killer', 'lunge'), floats: float(e.target, 'MISS', 'note') };
    case 'stunned':
      return { ...v, next: { ...v.next, killer: e.next }, pulse: pulse('killer', 'stun') };
    case 'aim':
      return { ...v, target: e.target, log: { source: null, text: `He turns to ${CAST[e.target].name}.` } };
    case 'healed':
      return { ...v, hp: { ...v.hp, [e.who]: e.hp }, floats: float(e.who, `+${e.amount}`, 'heal') };
    case 'down':
      if (loud) sfx.down();
      return { ...v, down: [...v.down, e.who], shake: v.shake + 1, log: { source: null, text: `${CAST[e.who].name} is down.` } };
    case 'battleEnd':
      if (loud) (e.outcome === 'lost' ? sfx.down : sfx.win)();
      return { ...v, end: e, log: null };
    default:
      return v;
  }
}

function fill(v: View, id: string, now: number): number {
  const span = v.next[id] - v.last[id];
  if (span <= 0) return 0;
  return Math.max(0, Math.min(1, (now - v.last[id]) / span));
}

export function Battle({ run, events, onDone }: { run: RunState; events: GameEvent[]; onDone: () => void }) {
  const start = events[0] as Start;
  const timed = events.filter((e): e is Timed => 'at' in e && e.t !== 'battleStart');
  const [view, setView] = useState<View>(() => init(start));
  const [now, setNow] = useState(-PREROLL);
  const [speed, setSpeed] = useState(1);
  const [card, setCard] = useState(false);
  const state = useRef({ now: -PREROLL, i: 0, view, speed: 1, beat: -1, done: false });
  const screenRef = useRef<HTMLDivElement>(null);
  state.current.speed = speed;

  useEffect(() => { sfx.stinger(); }, []);

  useEffect(() => {
    const el = screenRef.current;
    if (!el || !view.shake) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }, [view.shake]);

  useEffect(() => {
    let raf = 0;
    let prev = performance.now();
    const frame = (wall: number) => {
      const s = state.current;
      const dt = Math.min(100, wall - prev);
      prev = wall;
      s.now += s.now < 0 ? dt : dt * s.speed;
      let v = s.view;
      while (s.i < timed.length && timed[s.i].at <= s.now) {
        v = step(v, timed[s.i], true);
        s.i += 1;
      }
      if (!v.end) {
        const f = fill(v, 'killer', Math.max(0, s.now));
        const cycle = v.last.killer;
        if (f > 0.7 && s.beat !== cycle) { s.beat = cycle; sfx.heart(); }
      }
      if (v !== s.view) { s.view = v; setView(v); }
      setNow(s.now);
      if (v.end && !s.done) {
        s.done = true;
        window.setTimeout(() => setCard(true), 900);
      }
      if (!s.done) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const skip = () => {
    const s = state.current;
    let v = s.view;
    for (; s.i < timed.length; s.i++) v = step(v, timed[s.i], false);
    s.view = { ...v, floats: [] };
    s.done = true;
    s.now = v.end?.at ?? s.now;
    setView(s.view);
    setNow(s.now);
    setCard(true);
  };

  const f = film(run);
  const killer = KILLERS[start.killer.id];
  const t = Math.max(0, now);
  const end = view.end;
  const wall = performance.now();
  const pulsing = (id: string, kind: Pulse['kind']) => view.pulse[id]?.kind === kind && wall - view.pulse[id].wall < PULSE_MS;
  const fallen = end?.fallen.map((id) => CAST[id].name) ?? [];
  const lostLine = fallen.length ? `${fallen.join(' and ')} didn't make it.` : 'Everyone made it.';
  const floatsFor = (who: string) => view.floats.filter((x) => x.who === who).map((x) => <span key={x.key} className={`float ${x.cls}`}>{x.text}</span>);
  const left = Math.max(0, Math.ceil((start.lasts - t) / 1000));
  const kfill = end ? 0 : fill(view, 'killer', t);
  const unlit = start.dark && !start.lit;

  return (
    <div ref={screenRef} className={`screen battle${unlit ? ' unlit' : ''}${start.dark && start.lit ? ' lit' : ''}`}>
      <div className="bhead">
        <div className="act">{start.finale ? 'FINALE' : `ATTACK ${start.attack + 1} OF ${f.marks.length}`}</div>
        <div style={{ display: 'flex', gap: 8 }}>
          {!card && <button className="btn small" onClick={() => setSpeed(speed === 1 ? 2 : speed === 2 ? 4 : 1)}>{speed}×</button>}
          {!card && <button className="btn small" onClick={skip}>Skip</button>}
        </div>
      </div>
      <div className="lasts">
        <span>{start.finale ? `Sunrise in ${left}s` : `He gives up in ${left}s`}</span>
        <div className="lbar"><i style={{ width: `${Math.min(100, (t / start.lasts) * 100)}%` }} /></div>
      </div>

      <div className="stage">
        <div className={`foe${pulsing('killer', 'lunge') ? ' lunge' : ''}${pulsing('killer', 'hurt') ? ' hurt' : ''}${pulsing('killer', 'stun') ? ' stun' : ''}${end && end.outcome !== 'lost' ? ' gone' : ''}`}>
          <div className="fname">{killer.name.toUpperCase()}</div>
          <div className="bar"><i style={{ width: `${(view.khp / start.killer.maxHp) * 100}%` }} /></div>
          <img className="px" src={art(killer.sprite)} alt={killer.name} />
          <div className={`kclock${kfill > 0.7 ? ' near' : ''}`}><i style={{ width: `${kfill * 100}%` }} /></div>
          {floatsFor('killer')}
        </div>

        <div className="party">
          {start.party.map((p) => {
            const down = view.down.includes(p.id);
            return (
              <div key={p.id} className={`fighter${pulsing(p.id, 'lunge') ? ' lunge' : ''}${pulsing(p.id, 'hurt') ? ' hurt' : ''}${down ? ' down' : ''}`}>
                {floatsFor(p.id)}
                <div className="aimslot">
                  {view.target === p.id && !down && !end && (
                    <svg className="aim" viewBox="0 0 16 16" aria-label="He goes for this one">
                      <circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M8 0v4M8 12v4M0 8h4M12 8h4" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  )}
                </div>
                <Face id={p.id} />
                <div className="bar party"><i style={{ width: `${((view.hp[p.id] ?? 0) / p.maxHp) * 100}%` }} /></div>
                <div className="pclock"><i style={{ width: `${down || end ? 0 : fill(view, p.id, t) * 100}%` }} /></div>
                <div className="fname">{CAST[p.id].name.toUpperCase()}</div>
              </div>
            );
          })}
        </div>
        {now < 0 && <div className="banner">{start.finale ? 'THE FINAL ACT' : "HE'S HERE"}</div>}
        <div key={view.flash} className={`flash${view.flash ? ' on' : ''}`} />
      </div>

      <div className="blog">
        {now < 0 && start.dark && <span>{start.lit ? 'Someone brought a light.' : "The power's out, and nobody has a light."}</span>}
        {now >= 0 && view.log && (
          <span className={view.log.source ? 'trig' : ''}>
            {view.log.source && ITEMS[view.log.source] && <ItemIcon id={view.log.source} />}
            {view.log.source ? `${sourceName(view.log.source)}: ` : ''}{view.log.text}
          </span>
        )}
      </div>

      {card && end && (
        <>
          <div className="scrim light" />
          <div className="sheet result">
            {end.outcome === 'fled' && <><h2>HE'S GONE. FOR NOW.</h2><p>{lostLine}</p></>}
            {end.outcome === 'killed' && <><h2>HE STAYS DOWN.</h2><p>{lostLine}</p></>}
            {end.outcome === 'dawn' && <><h2>THE SUN COMES UP.</h2><p>{lostLine}</p></>}
            {end.outcome === 'lost' && <><h2 className="bad">CUT.</h2><p>{lostLine}</p></>}
            <div className="row">
              <button className={`btn ${end.outcome === 'lost' ? 'danger' : 'primary'}`} onClick={() => { sfx.confirm(); onDone(); }}>
                {end.outcome === 'fled' ? 'Keep going' : end.outcome === 'lost' ? 'Continue' : 'Roll credits'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
