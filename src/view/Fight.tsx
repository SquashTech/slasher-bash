import { useEffect, useMemo, useRef, useState, type PointerEvent as PE } from 'react';
import { CAST } from '../data/cast';
import { CARDS } from '../data/items';
import { KILLERS } from '../data/killers';
import { BEATS, attackOf, beatsOf, hitOf, inDark, isLoud, readyAt } from '../engine/battle';
import { apply, film, friends } from '../engine/run';
import type { FightEnd, GameEvent, Member, Play, RunState } from '../engine/types';
import { art } from './art';
import { sfx } from './audio';
import { Backdrop } from './Backdrop';
import { Face } from './Face';
import { Card, ItemIcon } from './ItemIcon';
import { Glyph } from './Notation';

type Beat = Extract<GameEvent, { beat: number }>;

/** What the round as planned would do to each of his marks, the cast and his bar. */
interface Ghost {
  khp: number;
  hp: Record<string, number>;
  marks: Record<number, { amount?: number; miss?: boolean; to?: number | null }>;
  end: FightEnd | null;
}

interface Float { key: number; who: string; text: string; cls: string }
interface Show { hp: Record<string, number>; khp: number; floats: Float[]; hit: string | null; lunge: boolean; beat: number }

const BEAT_MS = 560;
let floatKey = 0;

function ghostOf(run: RunState, plays: Play[]): Ghost {
  const g: Ghost = { khp: run.killerHp, hp: Object.fromEntries(run.cast.map((m) => [m.id, m.hp])), marks: {}, end: null };
  const { events } = apply(run, { t: 'commit', plays });
  for (const e of events) {
    switch (e.t) {
      case 'strike': case 'burn': g.khp = e.killerHp; break;
      case 'slash': g.hp[e.target] = e.hp; g.marks[e.mark] = { ...g.marks[e.mark], amount: e.amount }; break;
      case 'healed': g.hp[e.who] = e.hp; break;
      case 'miss': g.marks[e.mark] = { ...g.marks[e.mark], miss: true }; break;
      case 'staggered': g.marks[e.mark] = { ...g.marks[e.mark], to: e.to }; break;
      case 'fightEnd': g.end = e.outcome; break;
      default: break;
    }
  }
  return g;
}

function Bar({ now, after, max, notch, kind }: { now: number; after?: number; max: number; notch?: number; kind: 'khp' | 'hp' }) {
  const a = after ?? now;
  const lo = Math.min(now, a);
  return (
    <div className={`fbar ${kind}${kind === 'hp' && now * 2 <= max ? ' low' : ''}`}>
      <i style={{ width: `${(lo / max) * 100}%` }} />
      {a !== now && <i className={a < now ? 'loss' : 'gain'} style={{ left: `${(lo / max) * 100}%`, width: `${(Math.abs(now - a) / max) * 100}%` }} />}
      {notch !== undefined && notch > 0 && <b className="notch" style={{ left: `${(notch / max) * 100}%` }} />}
    </div>
  );
}

function Mug({ id }: { id: string }) {
  return <span className="tmug"><Face id={id} /></span>;
}

export function Fight({ run, onRun, onDone }: { run: RunState; onRun: (s: RunState) => void; onDone: (s: RunState) => void }) {
  const f = run.fight!;
  const killer = KILLERS[film(run).killer];
  const attack = attackOf(run);
  const lead = film(run).lead;
  const [plays, setPlays] = useState<Play[]>([]);
  const [show, setShow] = useState<Show | null>(null);
  const [result, setResult] = useState<{ outcome: FightEnd; fallen: string[]; next: RunState } | null>(null);
  const [banner, setBanner] = useState(f.round === 1);
  const [fast, setFast] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ card: number; moved: boolean } | null>(null);
  const timer = useRef<number>(0);

  useEffect(() => {
    if (f.round !== 1) return;
    sfx.stinger();
    const id = window.setTimeout(() => setBanner(false), 1400);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => () => window.clearInterval(timer.current), []);

  const ghost = useMemo(() => ghostOf(run, plays), [run, plays]);
  const spent = plays.reduce((n, p) => n + CARDS[f.hand[p.card]].cost, 0);
  const dark = inDark(run);
  const alive = run.cast.filter((m) => m.alive);
  const crew = friends(run);
  const max = killer.hp;
  const playing = show !== null;

  const toggle = (card: number) => {
    if (playing) return;
    const at = plays.findIndex((p) => p.card === card);
    if (at >= 0) { sfx.cancel(); setPlays(plays.filter((_, i) => i !== at)); return; }
    const id = f.hand[card];
    if (spent + CARDS[id].cost > f.energy) { sfx.cancel(); return; }
    sfx.click();
    setPlays([...plays, { card, beat: readyAt(run, id) }]);
  };

  const beatAt = (x: number): number => {
    const r = strip.current!.getBoundingClientRect();
    return Math.max(1, Math.min(BEATS, Math.floor(((x - r.left) / r.width) * BEATS) + 1));
  };

  const down = (card: number) => (e: PE) => {
    if (playing) return;
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { card, moved: false };
  };
  const move = (e: PE) => {
    const d = drag.current;
    if (!d) return;
    const beat = Math.max(readyAt(run, f.hand[d.card]), beatAt(e.clientX));
    const p = plays.find((x) => x.card === d.card);
    if (p && p.beat !== beat) {
      d.moved = true;
      setPlays(plays.map((x) => (x.card === d.card ? { ...x, beat } : x)));
    }
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved) toggle(d.card);
  };

  const commit = () => {
    if (playing) return;
    sfx.confirm();
    const r = apply(run, { t: 'commit', plays });
    const beats = r.events.filter((e): e is Beat => 'beat' in e);
    const end = r.events.find((e) => e.t === 'fightEnd');
    let s: Show = { hp: Object.fromEntries(run.cast.map((m) => [m.id, m.hp])), khp: run.killerHp, floats: [], hit: null, lunge: false, beat: 0 };
    setShow(s);
    let beat = 0;
    const last = end && end.t === 'fightEnd' ? end.beat : BEATS + 1;
    const tick = () => {
      const float = (who: string, text: string, cls: string) => [...s.floats.slice(-8), { key: ++floatKey, who, text, cls }];
      s = { ...s, beat, hit: null, lunge: false };
      for (const e of beats.filter((x) => x.beat === beat)) {
        switch (e.t) {
          case 'strike': sfx.strike(); s = { ...s, khp: e.killerHp, hit: 'killer', floats: float('killer', `-${e.amount}`, 'dmg') }; break;
          case 'burn': sfx.burn(); s = { ...s, khp: e.killerHp, hit: 'killer', floats: float('killer', `-${e.amount}`, 'burn') }; break;
          case 'slash': sfx.slash(); s = { ...s, lunge: true, hit: e.target, hp: { ...s.hp, [e.target]: e.hp }, floats: float(e.target, e.amount ? `-${e.amount}` : 'BLOCKED', e.amount ? 'dmg' : 'note') }; break;
          case 'miss': sfx.miss(); s = { ...s, lunge: true, floats: float(e.target, 'MISS', 'note') }; break;
          case 'healed': sfx.heal(); s = { ...s, hp: { ...s.hp, [e.who]: e.hp }, floats: float(e.who, `+${e.amount}`, 'heal') }; break;
          case 'down': sfx.down(); break;
          case 'staggered': s = { ...s, floats: float('killer', e.to === null ? 'LOST' : 'STAGGER', 'note') }; break;
          default: break;
        }
      }
      setShow(s);
      if (beat >= last) {
        window.clearInterval(timer.current);
        window.setTimeout(() => {
          if (end && end.t === 'fightEnd') {
            (end.outcome === 'lost' ? sfx.down : sfx.win)();
            setResult({ outcome: end.outcome, fallen: end.fallen, next: r.state });
          } else {
            setShow(null);
            setPlays([]);
            onRun(r.state);
          }
        }, 500);
      }
      beat += 1;
    };
    tick();
    timer.current = window.setInterval(tick, fast ? BEAT_MS / 2 : BEAT_MS);
  };

  const hp = (m: Member) => show?.hp[m.id] ?? m.hp;
  const khp = show?.khp ?? run.killerHp;
  const target = f.marks[0]?.target;
  const placedAt = (beat: number) => plays.filter((p) => p.beat === beat);
  const used = new Set(plays.map((p) => p.card));
  const dawnTotal = attack.finale ? Math.max(2, film(run).dawn - run.dawnSooner) : 0;
  const floatsFor = (who: string) => show?.floats.filter((x) => x.who === who).map((x) => <span key={x.key} className={`float ${x.cls}`}>{x.text}</span>);
  const fallen = result?.fallen.map((id) => CAST[id].name) ?? [];
  const lostLine = fallen.length ? `${fallen.join(' and ')} didn't make it.` : 'Everyone made it.';

  return (
    <div className={`screen fight${dark ? ' unlit' : ''}`}>
      <div className="fhead">
        <span className="act">{attack.finale ? 'FINALE' : `ATTACK ${run.act + 1} OF ${film(run).marks.length}`}</span>
        <span className="round">ROUND {f.round}</span>
        {playing && !result && <button className="btn small" onClick={() => setFast(!fast)}>{fast ? '2×' : '1×'}</button>}
      </div>

      <div className="kplate">
        <div className="krow">
          <span className="fname">{killer.name.toUpperCase()}</span>
          <span className="kstatus">
            {f.burn > 0 && <span className="mark burn"><Glyph k="burn" size={13} />{f.burn}</span>}
            {f.blind > 0 && <span className="mark blind"><Glyph k="blind" size={13} />{f.blind}</span>}
            {f.weak > 0 && <span className="mark weak"><Glyph k="weaken" size={13} />{f.weak}</span>}
            {attack.armor > 0 && <span className="mark guard"><Glyph k="guard" size={13} />{attack.armor}</span>}
          </span>
          <b className="khp">{khp}</b>
        </div>
        <Bar now={khp} after={playing ? undefined : ghost.khp} max={max} notch={f.notch} kind="khp" />
        {attack.finale && (
          <div className="dawn" aria-label="Rounds until sunrise">
            {Array.from({ length: dawnTotal }, (_, i) => <i key={i} className={i < dawnTotal - (f.dawnIn ?? 0) ? 'lit' : ''} style={{ ['--k' as string]: i / dawnTotal }} />)}
            <Glyph k="sun" size={14} />
          </div>
        )}
      </div>

      <div className="fstage">
        <Backdrop kind={film(run).acts[run.act].places.find((p) => p.id === run.place)?.backdrop ?? 'woods'} dark />
        <div className={`foe${show?.lunge ? ' lunge' : ''}${show?.hit === 'killer' ? ' hurt' : ''}${result && result.outcome !== 'lost' ? ' gone' : ''}`}>
          <img className="px" src={art(killer.sprite)} alt={killer.name} />
          {floatsFor('killer')}
        </div>
        <div className="fcast">
          {alive.map((m) => (
            <div key={m.id} className={`who${show?.hit === m.id ? ' hurt' : ''}${hp(m) <= 0 ? ' down' : ''}`}>
              {floatsFor(m.id)}
              <div className="aimslot">{!playing && target === m.id && <Glyph k="hit" size={12} />}</div>
              <div className="body"><Face id={m.id} /></div>
              <Bar now={hp(m)} after={playing ? undefined : ghost.hp[m.id]} max={m.maxHp} kind="hp" />
              <span className="n">{CAST[m.id].name}{isLoud(m) && <Glyph k="loud" size={10} />}</span>
            </div>
          ))}
        </div>
        {banner && <div className="banner">{attack.finale ? 'THE FINAL ACT' : "HE'S HERE"}</div>}
      </div>

      <div className="timeline">
        <div className="trow head">
          <span className="lab" />
          <div className="cells">{Array.from({ length: BEATS }, (_, i) => <span key={i} className={`cell${show && show.beat === i + 1 ? ' now' : ''}`}>{i + 1}</span>)}</div>
        </div>
        <div className="trow him">
          <span className="lab"><img className="px" src={art(killer.sprite)} alt="" /></span>
          <div className="cells">
            {Array.from({ length: BEATS }, (_, i) => (
              <span key={i} className={`cell${show && show.beat === i + 1 ? ' now' : ''}`}>
                {f.marks.map((m, k) => {
                  if (m.beat !== i + 1) return null;
                  const g = playing ? undefined : ghost.marks[k];
                  const lost = g?.to === null;
                  const fx = !g ? null : lost ? <em className="gfx lost">✕</em> : g.miss ? <em className="gfx miss">MISS</em>
                    : g.to ? <em className="gfx moved">→{g.to}</em> : g.amount !== undefined && g.amount < m.damage ? <em className="gfx soft">{g.amount}</em> : null;
                  return (
                    <span key={k} className={`chip${lost || g?.miss ? ' void' : ''}`}>
                      <b>{m.damage}</b><Mug id={m.target} />{fx}
                    </span>
                  );
                })}
              </span>
            ))}
          </div>
        </div>
        {crew.map((m) => {
          const beats = beatsOf(run, m);
          return (
            <div key={m.id} className="trow pal">
              <span className="lab"><Mug id={m.id} /></span>
              <div className="cells">
                {Array.from({ length: BEATS }, (_, i) => (
                  <span key={i} className={`cell${show && show.beat === i + 1 ? ' now' : ''}`}>{beats.includes(i + 1) && <span className="dot">{hitOf(m)}</span>}</span>
                ))}
              </div>
            </div>
          );
        })}
        <div className="trow her">
          <span className="lab"><Mug id={lead} /></span>
          <div className="cells" ref={strip} onPointerMove={move} onPointerUp={up}>
            {Array.from({ length: BEATS }, (_, i) => (
              <span key={i} className={`cell${show && show.beat === i + 1 ? ' now' : ''}`}>
                {placedAt(i + 1).map((p) => (
                  <span key={p.card} className={`placed l-${CARDS[f.hand[p.card]].lean}`} onPointerDown={down(p.card)}>
                    <ItemIcon id={f.hand[p.card]} />
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="handbar">
        <div className="energy" aria-label={`${f.energy - spent} energy left`}>
          {Array.from({ length: f.energy }, (_, i) => <i key={i} className={i < f.energy - spent ? 'on' : ''} />)}
        </div>
        <button className={`btn ${ghost.end === 'lost' ? 'danger' : 'primary'} go`} disabled={playing} onClick={commit}>{plays.length ? 'Go' : 'Brace for it'}</button>
      </div>
      <div className={`hand${playing ? ' off' : ''}`}>
        {f.hand.map((id, i) => (
          <Card key={`${f.round}-${i}`} id={id} ready={readyAt(run, id)} className={used.has(i) ? 'placed' : ''}
            dim={!used.has(i) && spent + CARDS[id].cost > f.energy} onClick={() => toggle(i)} />
        ))}
      </div>

      {result && (
        <>
          <div className="scrim light" />
          <div className="sheet result">
            {result.outcome === 'fled' && <><h2>HE'S GONE. FOR NOW.</h2><p>{lostLine}</p></>}
            {result.outcome === 'killed' && <><h2>HE STAYS DOWN.</h2><p>{lostLine}</p></>}
            {result.outcome === 'dawn' && <><h2>THE SUN COMES UP.</h2><p>{lostLine}</p></>}
            {result.outcome === 'lost' && <><h2 className="bad">CUT.</h2><p>{lostLine}</p></>}
            <div className="row">
              <button className={`btn ${result.outcome === 'lost' ? 'danger' : 'primary'}`} onClick={() => { sfx.confirm(); onDone(result.next); }}>
                {result.outcome === 'fled' ? 'Keep going' : result.outcome === 'lost' ? 'Continue' : 'Roll credits'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
