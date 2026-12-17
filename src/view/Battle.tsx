import { useEffect, useRef, useState } from 'react';
import { CAST } from '../data/cast';
import { ITEMS } from '../data/items';
import { KILLERS } from '../data/killers';
import { SKILLS } from '../data/skills';
import { film } from '../engine/run';
import type { Effect, FighterSnap, GameEvent, RunState } from '../engine/types';
import { art } from './art';
import { sfx } from './audio';
import { Backdrop } from './Backdrop';
import { Face } from './Face';
import { ItemIcon } from './ItemIcon';
import { Glyph } from './Notation';

type End = Extract<GameEvent, { t: 'battleEnd' }>;
type Start = Extract<GameEvent, { t: 'battleStart' }>;
type Timed = Extract<GameEvent, { at: number }>;

interface Float { key: number; who: string; text: string; cls: string }
interface Pulse { kind: 'lunge' | 'hurt' | 'stun' | 'fire'; wall: number }
interface Line { key: number; source: string | null; text: string; bad: boolean }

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
  log: Line[];
  blind: number;
  burn: number;
  weak: number;
  flash: number;
  shake: number;
  end: End | null;
}

/** Real-time lead-in so the banner lands before the timers start. */
const PREROLL = 1300;
const PULSE_MS = 240;
const LOG_LINES = 3;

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
    case 'damageKiller': return `${n} catches him off guard.`;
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
    down: [], floats: [], pulse: {}, log: [], blind: 0, burn: 0, weak: 0, flash: 0, shake: 1, end: null,
  };
}

function step(v: View, e: Timed, loud: boolean): View {
  const float = (who: string, text: string, cls: string) => [...v.floats.slice(-10), { key: ++floatKey, who, text, cls }];
  const pulse = (who: string, kind: Pulse['kind']) => ({ ...v.pulse, [who]: { kind, wall: performance.now() } });
  const say = (text: string, source: string | null = null, bad = false) => [...v.log, { key: ++floatKey, source, text, bad }].slice(-LOG_LINES);
  switch (e.t) {
    case 'trigger': {
      const fx = e.effect;
      const status = {
        blind: v.blind + (fx.kind === 'blindKiller' ? fx.swings : 0),
        burn: v.burn + (fx.kind === 'burnKiller' ? fx.amount : 0),
        weak: v.weak + (fx.kind === 'weakenKiller' ? fx.amount : 0),
      };
      const text = effectText(fx, e.who);
      if (loud) (fx.kind === 'heal' || fx.kind === 'healParty' || fx.kind === 'healAlly' ? sfx.heal : fx.kind === 'burnKiller' ? sfx.burn : sfx.find)();
      return { ...v, ...status, pulse: pulse(`${e.who}:${e.source}`, 'fire'), log: text ? say(text, e.source) : v.log };
    }
    case 'burn':
      if (loud) sfx.burn();
      return { ...v, khp: e.killerHp, burn: Math.max(0, e.amount - 1), pulse: pulse('killer', 'hurt'), floats: float('killer', `-${e.amount}`, 'burn') };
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
        floats: float(e.target, e.amount ? `-${e.amount}` : 'BLOCKED', e.amount ? 'dmg' : 'note'), flash: v.flash + 1, shake: v.shake + 1,
        log: say(`He goes for ${CAST[e.target].name}.`, null, true),
      };
    case 'miss':
      if (loud) sfx.miss();
      return {
        ...v, blind: Math.max(0, v.blind - 1), last: { ...v.last, killer: e.at }, next: { ...v.next, killer: e.next },
        pulse: pulse('killer', 'lunge'), floats: float(e.target, 'MISS', 'note'), log: say(`He swings at ${CAST[e.target].name} and misses.`),
      };
    case 'stunned':
      return { ...v, next: { ...v.next, killer: e.next }, pulse: pulse('killer', 'stun') };
    case 'aim':
      return { ...v, target: e.target, log: say(`He turns to ${CAST[e.target].name}.`) };
    case 'healed':
      return { ...v, hp: { ...v.hp, [e.who]: e.hp }, floats: float(e.who, `+${e.amount}`, 'heal') };
    case 'down':
      if (loud) sfx.down();
      return { ...v, down: [...v.down, e.who], shake: v.shake + 1, log: say(`${CAST[e.who].name} is down.`, null, true) };
    case 'battleEnd':
      if (loud) (e.outcome === 'lost' ? sfx.down : sfx.win)();
      return { ...v, end: e };
    default:
      return v;
  }
}

function fill(v: View, id: string, now: number): number {
  const span = v.next[id] - v.last[id];
  if (span <= 0) return 0;
  return Math.max(0, Math.min(1, (now - v.last[id]) / span));
}

/** Up to four stand in one line; five or six split into a back rank and a front rank. */
function ranks(party: FighterSnap[]): FighterSnap[][] {
  if (party.length <= 4) return [party];
  const front = Math.ceil(party.length / 2);
  return [party.slice(front), party.slice(0, front)];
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
  const pulsing = (id: string, kind: Pulse['kind'], ms = PULSE_MS) => view.pulse[id]?.kind === kind && wall - view.pulse[id].wall < ms;
  const fallen = end?.fallen.map((id) => CAST[id].name) ?? [];
  const lostLine = fallen.length ? `${fallen.join(' and ')} didn't make it.` : 'Everyone made it.';
  const floatsFor = (who: string) => view.floats.filter((x) => x.who === who).map((x) => <span key={x.key} className={`float ${x.cls}`}>{x.text}</span>);
  const left = Math.max(0, Math.ceil((start.lasts - t) / 1000));
  const kfill = end ? 0 : fill(view, 'killer', t);
  const near = kfill > 0.7;
  const unlit = start.dark && !start.lit;
  const kdmg = Math.max(0, start.killer.damage - view.weak);
  const lines = ranks(start.party);
  const big = lines.length === 1 && start.party.length <= 3;

  const fighter = (p: FighterSnap, i: number) => {
    const down = view.down.includes(p.id);
    const hp = view.hp[p.id] ?? 0;
    const aimed = view.target === p.id && !down && !end;
    return (
      <div key={p.id} style={{ ['--i' as string]: i }} className={`fighter${pulsing(p.id, 'lunge') ? ' lunge' : ''}${pulsing(p.id, 'hurt') ? ' hurt' : ''}${down ? ' down' : ''}${aimed ? ' aimed' : ''}`}>
        {floatsFor(p.id)}
        <div className="aimslot">
          {aimed && (
            <svg className="aim" viewBox="0 0 16 16" aria-label="He goes for this one">
              <circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 0v4M8 12v4M0 8h4M12 8h4" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          )}
        </div>
        <div className="body">
          <Face id={p.id} />
          {pulsing(p.id, 'hurt', 320) && <i className="slashfx" />}
        </div>
        <div className="fname">
          {p.loud && <span className="mark loud" aria-label="Loud"><Glyph k="loud" size={11} /></span>}
          {CAST[p.id].name.toUpperCase()}
        </div>
        <div className="stat">
          <div className={`bar hp${hp * 2 <= p.maxHp ? ' low' : ''}`}><i style={{ width: `${(hp / p.maxHp) * 100}%` }} /></div>
          <b>{hp}</b>
          {p.armor > 0 && <span className="mark guard" aria-label={`Guard ${p.armor}`}><Glyph k="guard" size={11} /></span>}
        </div>
        <div className="stat">
          <div className="pclock"><i style={{ width: `${down || end ? 0 : fill(view, p.id, t) * 100}%` }} /></div>
          <b className="dmg">{p.damage}</b>
        </div>
        <div className="kit">
          {p.items.map((id, k) => (
            <span key={k} className={pulsing(`${p.id}:${id}`, 'fire', 600) ? 'fire' : ''}><ItemIcon id={id} /></span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div ref={screenRef} className={`screen battle${unlit ? ' unlit' : ''}${start.dark && start.lit ? ' lit' : ''}${near && !end && now >= 0 ? ' near' : ''}`}>
      <div className="bhead">
        <div className="act">{start.finale ? 'FINALE' : `ATTACK ${start.attack + 1} OF ${f.marks.length}`}</div>
        <div style={{ display: 'flex', gap: 8 }}>
          {!card && <button className="btn small" onClick={() => setSpeed(speed === 1 ? 2 : speed === 2 ? 4 : 1)}>{speed}×</button>}
          {!card && <button className="btn small" onClick={skip}>Skip</button>}
        </div>
      </div>
      <div className="lasts">
        <span>{start.finale ? 'Sunrise in' : 'He gives up in'} <b>{left}s</b></span>
        <div className="lbar"><i style={{ width: `${Math.min(100, (t / start.lasts) * 100)}%` }} /></div>
      </div>

      <div className="stage">
        <Backdrop kind={start.backdrop} dark />
        <div className="fog" aria-hidden="true"><i /><i /></div>

        <div className="kplate">
          <div className="krow">
            <span className="fname">{killer.name.toUpperCase()}</span>
            <span className="kstatus">
              {view.burn > 0 && <span className="mark burn" aria-label={`Burning ${view.burn}`}><Glyph k="burn" size={13} />{view.burn}</span>}
              {view.blind > 0 && <span className="mark blind" aria-label={`Misses ${view.blind}`}><Glyph k="blind" size={13} />{view.blind}</span>}
              {start.killer.armor > 0 && <span className="mark guard" aria-label={`Guard ${start.killer.armor}`}><Glyph k="guard" size={13} />{start.killer.armor}</span>}
            </span>
          </div>
          <div className="stat">
            <div className="bar khp"><i style={{ width: `${(view.khp / start.killer.maxHp) * 100}%` }} /></div>
            <b>{view.khp}</b>
          </div>
        </div>

        <div className={`foe${pulsing('killer', 'lunge') ? ' lunge' : ''}${pulsing('killer', 'hurt') ? ' hurt' : ''}${pulsing('killer', 'stun') ? ' stun' : ''}${end && end.outcome !== 'lost' ? ' gone' : ''}`}>
          <img className="px" src={art(killer.sprite)} alt={killer.name} />
          {floatsFor('killer')}
        </div>

        <div className={`kclock${near ? ' near' : ''}`}>
          <span className={`kdmg${view.weak ? ' weak' : ''}`} aria-label={`Each slash takes ${kdmg}`}><Glyph k="hit" size={14} />{kdmg}</span>
          <div className="kbar"><i style={{ width: `${kfill * 100}%` }} /></div>
        </div>

        <div className={`cast${big ? ' big' : ''}${lines.length > 1 ? ' two' : ''}`}>
          {lines.map((line, r) => (
            <div key={r} className={`rank${lines.length > 1 && r === 0 ? ' back' : ''}`}>
              {line.map((p) => fighter(p, start.party.indexOf(p)))}
            </div>
          ))}
        </div>

        {now < 0 && <div className="banner">{start.finale ? 'THE FINAL ACT' : "HE'S HERE"}</div>}
        <div key={view.flash} className={`flash${view.flash ? ' on' : ''}`} />
      </div>

      <div className="blog">
        {now < 0 && start.dark && <div className="ln">{start.lit ? 'Someone brought a light.' : "The power's out, and nobody has a light."}</div>}
        {now >= 0 && view.log.map((l, k) => (
          <div key={l.key} className={`ln${k === view.log.length - 1 ? ' new' : ''}${l.bad ? ' bad' : ''}${l.source ? ' src' : ''}`}>
            {l.source && ITEMS[l.source] && <ItemIcon id={l.source} />}
            <span>{l.source ? `${sourceName(l.source)}: ` : ''}{l.text}</span>
          </div>
        ))}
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
