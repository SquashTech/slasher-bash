import { useEffect, useRef, useState } from 'react';
import { CAST } from '../data/cast';
import { ITEMS } from '../data/items';
import { KILLERS } from '../data/killers';
import { film } from '../engine/run';
import type { Effect, GameEvent, RunState } from '../engine/types';
import { art } from './art';
import { sfx } from './audio';
import { ItemIcon } from './ItemIcon';

type End = Extract<GameEvent, { t: 'battleEnd' }>;

interface Float { key: number; who: string; text: string; cls: string }

interface View {
  order: string[];
  hp: Record<string, number>;
  max: Record<string, number>;
  killer: string;
  khp: number;
  kmax: number;
  finale: boolean;
  attack: number;
  lunge: string | null;
  hurt: string | null;
  stun: boolean;
  down: string[];
  floats: Float[];
  banner: string | null;
  log: { who: string; item: string | null; text: string } | string | null;
  flash: number;
  shake: number;
  end: End | null;
}

const EMPTY: View = {
  order: [], hp: {}, max: {}, killer: '', khp: 0, kmax: 1, finale: false, attack: 0,
  lunge: null, hurt: null, stun: false, down: [], floats: [], banner: null, log: null, flash: 0, shake: 0, end: null,
};

const BASE_MS: Record<GameEvent['t'], number> = {
  battleStart: 1500, round: 120, trigger: 950, burn: 650, strike: 520, slash: 700, miss: 650, stunned: 700,
  healed: 550, down: 1100, battleEnd: 700,
  moved: 0, spent: 0, searched: 0, took: 0, recruited: 0, sent: 0, retrieved: 0, used: 0, handed: 0, grew: 0,
};

function effectText(e: Effect, who: string): string {
  const n = CAST[who].name;
  switch (e.kind) {
    case 'blindKiller': return 'His next swing goes wide.';
    case 'stunKiller': return "He's tangled up.";
    case 'burnKiller': return "He's on fire.";
    case 'heal': return `${n} patches up.`;
    case 'healParty': return `${n} patches everyone up.`;
    default: return '';
  }
}

let floatKey = 0;

function step(v: View, e: GameEvent, loud: boolean): View {
  const float = (who: string, text: string, cls: string) => [...v.floats.slice(-8), { key: ++floatKey, who, text, cls }];
  const base = { ...v, lunge: null, hurt: null, stun: false };
  switch (e.t) {
    case 'battleStart':
      if (loud) sfx.stinger();
      return {
        ...EMPTY,
        order: e.party.map((p) => p.id),
        hp: Object.fromEntries(e.party.map((p) => [p.id, p.hp])),
        max: Object.fromEntries(e.party.map((p) => [p.id, p.maxHp])),
        killer: e.killer.id, khp: e.killer.hp, kmax: e.killer.maxHp, finale: e.finale, attack: e.attack,
        banner: e.finale ? 'THE FINAL ACT' : "HE'S HERE", shake: v.shake + 1,
      };
    case 'round':
      return { ...base, banner: null };
    case 'trigger':
      if (loud) (e.effect.kind === 'heal' || e.effect.kind === 'healParty' ? sfx.heal : sfx.find)();
      return { ...base, log: { who: e.who, item: e.item, text: effectText(e.effect, e.who) } };
    case 'burn':
      if (loud) sfx.burn();
      return { ...base, khp: e.killerHp, hurt: 'killer', floats: float('killer', `-${e.amount}`, 'dmg'), log: 'He burns.' };
    case 'strike':
      if (loud) sfx.strike();
      return { ...base, khp: e.killerHp, lunge: e.who, hurt: 'killer', floats: float('killer', `-${e.amount}`, 'dmg'), log: `${CAST[e.who].name} hits him.` };
    case 'slash':
      if (loud) sfx.slash();
      return { ...base, hp: { ...v.hp, [e.target]: e.hp }, lunge: 'killer', hurt: e.target, floats: float(e.target, `-${e.amount}`, 'dmg'), flash: v.flash + 1, shake: v.shake + 1, log: `He goes for ${CAST[e.target].name}.` };
    case 'miss':
      if (loud) sfx.miss();
      return { ...base, lunge: 'killer', floats: float(e.target, 'MISS', 'note'), log: `He swings at ${CAST[e.target].name} and misses.` };
    case 'stunned':
      return { ...base, stun: true, floats: float('killer', 'STUCK', 'note'), log: "He can't move." };
    case 'healed':
      return { ...base, hp: { ...v.hp, [e.who]: e.hp }, floats: float(e.who, `+${e.amount}`, 'heal') };
    case 'down':
      if (loud) sfx.down();
      return { ...base, down: [...v.down, e.who], log: `${CAST[e.who].name} is down.`, shake: v.shake + 1 };
    case 'battleEnd':
      if (loud) (e.outcome === 'lost' ? sfx.down : sfx.win)();
      return { ...base, end: e, log: null };
    default:
      return v;
  }
}

export function Battle({ run, events, onDone }: { run: RunState; events: GameEvent[]; onDone: () => void }) {
  const [view, setView] = useState<View>(() => step(EMPTY, events[0], true));
  const [i, setI] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [card, setCard] = useState(false);
  const viewRef = useRef(view);
  viewRef.current = view;
  const screenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = screenRef.current;
    if (!el || !view.shake) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }, [view.shake]);

  useEffect(() => {
    if (card) return;
    const prev = events[i - 1];
    const wait = BASE_MS[prev.t] / speed;
    const id = window.setTimeout(() => {
      if (i >= events.length) { setCard(true); return; }
      setView((v) => step(v, events[i], true));
      setI(i + 1);
    }, wait);
    return () => window.clearTimeout(id);
  }, [i, speed, card, events]);

  const skip = () => {
    let v = viewRef.current;
    for (let k = i; k < events.length; k++) v = step(v, events[k], false);
    setView({ ...v, floats: [], banner: null });
    setI(events.length);
    setCard(true);
  };

  const killer = KILLERS[view.killer];
  const f = film(run);
  const end = view.end;
  const fallen = end?.fallen.map((id) => CAST[id].name) ?? [];
  const lostLine = fallen.length ? `${fallen.join(' and ')} didn't make it.` : 'Everyone made it.';
  const floatsFor = (who: string) => view.floats.filter((x) => x.who === who).map((x) => <span key={x.key} className={`float ${x.cls}`}>{x.text}</span>);

  return (
    <div ref={screenRef} className="screen battle">
      <div className="bhead">
        <div className="act">{view.finale ? 'FINALE' : `ATTACK ${view.attack + 1} OF ${f.marks.length}`}</div>
        <div style={{ display: 'flex', gap: 8 }}>
          {!card && <button className="btn small" onClick={() => setSpeed(speed === 1 ? 2 : speed === 2 ? 4 : 1)}>{speed}×</button>}
          {!card && <button className="btn small" onClick={skip}>Skip</button>}
        </div>
      </div>
      <div className="stage">
        {killer && (
          <div className={`foe${view.lunge === 'killer' ? ' lunge' : ''}${view.hurt === 'killer' ? ' hurt' : ''}${view.stun ? ' stun' : ''}${end && end.outcome !== 'lost' ? ' gone' : ''}`}>
            <div className="fname">{killer.name.toUpperCase()}</div>
            <div className="bar"><i style={{ width: `${(view.khp / view.kmax) * 100}%` }} /></div>
            <img className="px" src={art(killer.sprite)} alt={killer.name} />
            {floatsFor('killer')}
          </div>
        )}
        <div className="party">
          {view.order.map((id) => (
            <div key={id} className={`fighter${view.lunge === id ? ' lunge' : ''}${view.hurt === id ? ' hurt' : ''}${view.down.includes(id) ? ' down' : ''}`}>
              {floatsFor(id)}
              <img className="px" src={art(CAST[id].sprite)} alt={CAST[id].name} />
              <div className="bar party"><i style={{ width: `${((view.hp[id] ?? 0) / (view.max[id] ?? 1)) * 100}%` }} /></div>
              <div className="fname">{CAST[id].name.toUpperCase()}</div>
            </div>
          ))}
        </div>
        {view.banner && <div key={view.banner + view.attack} className="banner">{view.banner}</div>}
        <div key={view.flash} className={`flash${view.flash ? ' on' : ''}`} />
      </div>
      <div className="blog">
        {typeof view.log === 'string' && view.log}
        {view.log && typeof view.log === 'object' && (
          <span className="trig">{view.log.item && <ItemIcon id={view.log.item} />}{view.log.item ? `${CAST[view.log.who].name}'s ${ITEMS[view.log.item].name.toLowerCase()}: ` : ''}{view.log.text}</span>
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
