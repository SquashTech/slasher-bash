import { useEffect, useState } from 'react';
import { CAST } from '../data/cast';
import { CARDS } from '../data/items';
import { KILLERS } from '../data/killers';
import { SKILLS } from '../data/skills';
import { aim, beatsOf, hitOf } from '../engine/battle';
import { act, apply, cantLearn, clock, film, friendAt, friends, isLive, member, offersAt, place, placeLeads, preview, spotLabel, travelCost } from '../engine/run';
import type { Command, GameEvent, Preview, RunState, SpotDef, Tag } from '../engine/types';
import { art } from './art';
import { sfx } from './audio';
import { Backdrop } from './Backdrop';
import { MuteButton } from './Front';
import { Card, ItemIcon } from './ItemIcon';
import { Face } from './Face';
import { Glyph, Lines, ROLES, RoleTag } from './Notation';

type Ready = Extract<Preview, { ok: true }>;
type Sheet =
  | { k: 'deck' }
  | { k: 'card'; index: number }
  | { k: 'pick'; spot: string }
  | { k: 'teach'; spot: string; option: number }
  | { k: 'trash'; spot: string }
  | { k: 'who'; who: string };

interface Toast { id: number; text: string; card?: string; long?: boolean }

let toastId = 0;

const a = (name: string) => (/^[aeiou]/i.test(name) ? 'an' : 'a');

function SkillPip() {
  return <i className="pip" aria-hidden="true" />;
}

function Blade() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M2 14 L11 5 L14 2 L13 6 L4 15 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

const TAG_WORDS: Record<Tag, string> = {
  blade: 'blades', blunt: 'clubs', light: 'lights', fire: 'fire',
  throw: 'things to throw', gear: 'protective gear', food: 'food', meds: 'medicine',
};

/** The hint before travelling: what the place most likely holds. */
function leadsLine(run: RunState, placeId: string): string | null {
  const l = placeLeads(run, place(run, placeId));
  const parts: string[] = [];
  if (l.tags.length) parts.push(`Likely ${l.tags.map((g) => TAG_WORDS[g]).join(' and ')}`);
  if (l.skill) parts.push('a skill to teach');
  if (l.friend) parts.push('someone to talk into joining');
  if (!parts.length) return 'Nothing left worth the trip.';
  const s = parts.join(', ');
  return `${s[0].toUpperCase()}${s.slice(1)}.`;
}

/** What a tap on this spot would cost, or null when it can't be done. */
function spotCost(run: RunState, s: SpotDef): { cost: number; warn: boolean } | null {
  const tries: Command[] = [];
  if (s.kind === 'pick') {
    offersAt(run, s).forEach((o, option) => {
      if ('card' in o) tries.push({ t: 'interact', spot: s.id, option });
      else for (const m of friends(run)) tries.push({ t: 'interact', spot: s.id, option, who: m.id });
    });
  } else if (s.kind === 'trash') tries.push({ t: 'interact', spot: s.id, option: 0 });
  else tries.push({ t: 'interact', spot: s.id });
  for (const c of tries) {
    const pv = preview(run, c);
    if (pv.ok) return { cost: pv.cost, warn: pv.attackAfter };
  }
  return null;
}

export function Prep({ run, onResult }: { run: RunState; onResult: (s: RunState, e: GameEvent[]) => void }) {
  const f = film(run);
  const attack = KILLERS[f.killer].attacks[run.act];
  const mark = f.marks[run.act];
  const [pending, setPending] = useState<{ cmd: Command; pv: Ready } | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [tick, setTick] = useState(0);
  const [alarm, setAlarm] = useState(false);
  const [card, setCard] = useState(true);

  useEffect(() => {
    const id = window.setTimeout(() => setCard(false), 3200);
    return () => window.clearTimeout(id);
  }, []);

  const toast = (text: string, c?: string, long = false) => {
    const id = ++toastId;
    setToasts((t) => [...t.slice(-2), { id, text, card: c, long }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), long ? 4200 : 2700);
  };

  const ask = (cmd: Command) => {
    setSheet(null);
    const pv = preview(run, cmd);
    if (pv.ok) {
      sfx.click();
      setPending({ cmd, pv });
      return;
    }
    setPending(null);
    if (cmd.t === 'interact') {
      const s = place(run).spots.find((x) => x.id === cmd.spot);
      if (pv.pick && s?.kind === 'trash') { sfx.click(); setSheet({ k: 'trash', spot: cmd.spot }); return; }
      if (pv.pick) { sfx.click(); setSheet({ k: 'pick', spot: cmd.spot }); return; }
      if (pv.who) { sfx.click(); setSheet({ k: 'teach', spot: cmd.spot, option: cmd.option! }); return; }
    }
    sfx.cancel();
    toast(pv.reason);
  };

  const name = (id: string) => CAST[id].name;
  const spotName = (id: string) => {
    for (const p of act(run).places) for (const s of p.spots) if (s.id === id) return s.name.toLowerCase();
    return 'spot';
  };

  const announce = (events: GameEvent[]) => {
    for (const e of events) {
      switch (e.t) {
        case 'searched': {
          if (!e.card) { sfx.nothing(); toast(`Nothing in the ${spotName(e.spot)}.`); break; }
          sfx.find();
          const n = CARDS[e.card].name.toLowerCase();
          toast(`Found ${a(n)} ${n}.`, e.card);
          break;
        }
        case 'took': sfx.find(); toast(`Took the ${CARDS[e.card].name.toLowerCase()}.`, e.card); break;
        case 'learned': sfx.recruit(); toast(`${name(e.who)} learned ${SKILLS[e.skill].name}.`); break;
        case 'recruited': sfx.recruit(); toast(`${name(e.friend)} sticks with you.`); break;
        case 'used': sfx.heal(); toast('That helps.', e.card); break;
        case 'set': sfx.confirm(); toast('Done. It will be waiting for him.'); break;
        case 'trashed': sfx.nothing(); toast(`Threw out the ${CARDS[e.card].name.toLowerCase()}.`, e.card); break;
        case 'traveled': sfx.step(); window.setTimeout(sfx.step, 140); window.setTimeout(sfx.step, 280); break;
        case 'left': sfx.nothing(); toast(e.text, undefined, true); break;
        default: break;
      }
    }
  };

  const perform = (cmd: Command) => {
    const r = apply(run, cmd);
    setPending(null);
    setSheet(null);
    if (!r.events.length) return;
    sfx.confirm();
    announce(r.events);
    if (r.events.some((e) => e.t === 'spent')) setTick((t) => t + 1);
    if (r.state.fight) {
      setBusy(true);
      sfx.stinger();
      setAlarm(true);
      window.setTimeout(() => { setAlarm(false); setBusy(false); onResult(r.state, r.events); }, 1100);
    } else {
      onResult(r.state, r.events);
    }
  };

  const here = place(run);
  const played = (f.runtime - run.time) / f.runtime;
  const target = aim(run);
  const pv = pending?.pv;
  const pendingSpot = pending?.cmd.t === 'interact' ? pending.cmd.spot : null;
  const traps = run.traps.length;

  const spotFace = (s: SpotDef) => {
    if (s.kind === 'friend') return <Face id={friendAt(run, s)} />;
    if (s.sprite) return <img className="px" src={art(s.sprite)} alt="" />;
    if (s.kind === 'item') return <ItemIcon id={s.item} />;
    return <span className="glyph" aria-hidden="true">?</span>;
  };

  const sheetMember = sheet?.k === 'who' ? member(run, sheet.who) : null;

  return (
    <div className={`screen prep${alarm ? ' alarm shake' : ''}`}>
      <div className="hud">
        <div className="hudrow">
          <div key={tick} className={`counter${tick ? ' tick' : ''}`} aria-label="Time left">{clock(run.time)}</div>
          <div className="scrub" aria-hidden="true">
            <div className="played" style={{ width: `${played * 100}%` }} />
            {f.marks.map((mk, i) => (
              <div key={i} className={`mark${i < run.act ? ' past' : ''}`} style={{ left: `${((f.runtime - mk) / f.runtime) * 100}%` }} />
            ))}
            <div className="head" style={{ left: `${played * 100}%` }} />
          </div>
          <button className="btn small danger" disabled={busy} onClick={() => ask({ t: 'wait' })}>Wait</button>
          <MuteButton />
        </div>
        <div className="tell">
          <Blade /><span><b>{clock(mark)}</b> {attack.tell}</span>
          <span className="waiting">
            {Array.from({ length: traps }, (_, i) => <span key={`t${i}`} className="w trap" aria-label="A trap is set"><Glyph k="trap" size={14} /></span>)}
            {Array.from({ length: run.dawnSooner }, (_, i) => <span key={`d${i}`} className="w sun" aria-label="Help comes sooner"><Glyph k="sun" size={14} /></span>)}
          </span>
        </div>
      </div>

      <nav className="places" aria-label="Places">
        {act(run).places.map((p) => (
          <button key={p.id} className={`place${p.id === run.place ? ' here' : ''}`} disabled={busy} onClick={() => (p.id === run.place ? undefined : ask({ t: 'travel', to: p.id }))}>
            <span className="pname">{p.name}</span>
            {p.id !== run.place && <span className="pcost">{clock(travelCost(run, p))}</span>}
            {p.spots.some((s) => isLive(run, s) && s.leaves && run.time > s.leaves.at && s.leaves.at >= mark) && <i className="leavingdot" aria-hidden="true" />}
          </button>
        ))}
      </nav>

      <div className="scene" key={run.place}>
        <Backdrop kind={here.backdrop} dark={attack.dark} />
        {here.spots.filter((s) => isLive(run, s)).map((s) => {
          const c = spotCost(run, s);
          const leaving = !!s.leaves && s.leaves.at >= mark;
          return (
            <button
              key={s.id}
              className={`spot k-${s.kind}${leaving ? ' leaving' : ''}${pendingSpot === s.id ? ' picked' : ''}`}
              style={{ left: `${s.at.x}%`, top: `${s.at.y}%` }}
              disabled={busy}
              onClick={() => ask({ t: 'interact', spot: s.id })}
            >
              {c && !pending && <span className={`tag${c.warn ? ' warn' : ''}`}>{clock(c.cost)}</span>}
              <span className="face">{spotFace(s)}</span>
              <span className="label">{s.kind === 'setup' ? s.verb : spotLabel(run, s)}</span>
            </button>
          );
        })}
        <div className="toasts">
          {toasts.map((t) => <div key={t.id} className={`toast${t.long ? ' long' : ''}`}>{t.card && <ItemIcon id={t.card} />}{t.text}</div>)}
        </div>
      </div>

      <div className="tray">
        <button className="deckbtn" disabled={busy} onClick={() => { sfx.click(); setSheet({ k: 'deck' }); }} aria-label="Her deck">
          <span className="stack"><i /><i /><i /></span>
          <b>{run.deck.length}</b>
        </button>
        {run.cast.filter((m) => m.alive).map((m) => (
          <button key={m.id} className="card" disabled={busy} onClick={() => { sfx.click(); setSheet({ k: 'who', who: m.id }); }}>
            <span className="cardhead">
              <span className="mug"><Face id={m.id} /></span>
              <span className="cname">{CAST[m.id].name.toUpperCase()}</span>
              {m.id === target && <span className="aim"><Glyph k="hit" size={12} /></span>}
            </span>
            <RoleTag id={m.id} />
            <span className="hp"><i style={{ width: `${(m.hp / m.maxHp) * 100}%` }} /></span>
            <span className="pips">{m.skills.map((s) => <SkillPip key={s} />)}</span>
          </button>
        ))}
      </div>

      {pending && pv && (
        <div className="confirm">
          <div className="what">{pv.label}</div>
          {pending.cmd.t === 'travel' && <div className="leads">{leadsLine(run, pending.cmd.to)}</div>}
          <div className="times">{clock(pv.timeBefore)} <b>→</b> {clock(pv.timeAfter)}</div>
          {pv.loses.length > 0 && <div className="warn">{pv.loses.join(' and ')} will be gone.</div>}
          {pv.attackAfter && <div className="warn">He comes for you once this is done.</div>}
          <div className="row">
            <button className="btn" onClick={() => { sfx.cancel(); setPending(null); }}>Cancel</button>
            <button className={`btn ${pv.attackAfter ? 'danger' : 'primary'}`} onClick={() => perform(pending.cmd)}>Confirm</button>
          </div>
        </div>
      )}

      {sheet && <div className="scrim" onClick={() => setSheet(null)} />}

      {sheet?.k === 'deck' && (
        <div className="sheet itemsheet">
          <h3>Her deck</h3>
          <div className="deckgrid">
            {run.deck.map((id, i) => <Card key={i} id={id} onClick={() => setSheet({ k: 'card', index: i })} />)}
          </div>
          <div className="acts"><button className="btn ghost" onClick={() => setSheet(null)}>Close</button></div>
        </div>
      )}

      {sheet?.k === 'card' && run.deck[sheet.index] && (() => {
        const id = run.deck[sheet.index];
        const c = CARDS[id];
        const canUse = c.hooks.some((h) => h.on === 'use');
        return (
          <div className="sheet itemsheet">
            <div className="head">
              <Card id={id} />
              <div>
                <h3>{c.name}</h3>
                <div className="sub">Costs {c.cost} · ready at beat {c.speed}{c.once ? ' · used up once played' : ''}</div>
              </div>
            </div>
            <Lines hooks={c.hooks} quick={c.quick} />
            <div className="acts">
              {canUse && <button className="btn primary" onClick={() => ask({ t: 'use', card: sheet.index })}>Use it now · {clock(f.costs.use)}</button>}
              <button className="btn ghost" onClick={() => setSheet({ k: 'deck' })}>Back</button>
            </div>
          </div>
        );
      })()}

      {sheetMember && (() => {
        const c = CAST[sheetMember.id];
        const r = ROLES[c.role];
        const lead = c.id === f.lead;
        return (
          <div className="sheet itemsheet">
            <div className="head">
              <Face id={c.id} className="portrait" />
              <div><h3>{c.name}</h3><div className="sub">{c.archetype}</div></div>
            </div>
            <div className={`roleline r-${c.role}`}><Glyph k={r.glyph} size={30} /><div><b>{r.name}</b><span>{r.line}</span></div></div>
            <div className="stats">
              <span className="f-heal">Health {sheetMember.hp}/{sheetMember.maxHp}</span>
              {!lead && <span className="f-hit">Hit {hitOf(sheetMember)}</span>}
              {!lead && <span className="f-friend">Acts on beat {beatsOf(run, sheetMember).join(', ')}</span>}
            </div>
            {sheetMember.id === target && <p className="stat">He goes for this one first.</p>}
            <div className="skills">
              {sheetMember.skills.map((k) => <div key={k} className="skill"><b>{SKILLS[k].name}</b><Lines hooks={SKILLS[k].hooks} /></div>)}
            </div>
            <div className="acts"><button className="btn ghost" onClick={() => setSheet(null)}>Close</button></div>
          </div>
        );
      })()}

      {sheet?.k === 'pick' && (() => {
        const s = here.spots.find((x) => x.id === sheet.spot);
        if (!s || s.kind !== 'pick') return null;
        return (
          <div className="sheet itemsheet">
            <h3>{s.name}</h3>
            <div className="offers">
              {offersAt(run, s).map((o, i) => (
                'card' in o ? (
                  <div key={i} className="offer">
                    <Card id={o.card} />
                    <div className="body"><b>{CARDS[o.card].name}</b><Lines hooks={CARDS[o.card].hooks} quick={CARDS[o.card].quick} /></div>
                    <button className="btn small" onClick={() => ask({ t: 'interact', spot: s.id, option: i })}>Take</button>
                  </div>
                ) : (
                  <div key={i} className="offer trait">
                    <span className="skillface"><SkillPip /></span>
                    <div className="body"><b>{SKILLS[o.skill].name}</b><Lines hooks={SKILLS[o.skill].hooks} /></div>
                    <button className="btn small" disabled={!friends(run).length} onClick={() => ask({ t: 'interact', spot: s.id, option: i })}>Teach</button>
                  </div>
                )
              ))}
            </div>
            <div className="acts"><button className="btn ghost" onClick={() => setSheet(null)}>Not now</button></div>
          </div>
        );
      })()}

      {sheet?.k === 'teach' && (() => {
        const s = here.spots.find((x) => x.id === sheet.spot);
        const o = s ? offersAt(run, s)[sheet.option] : undefined;
        if (!o || !('skill' in o)) return null;
        return (
          <div className="sheet itemsheet">
            <h3>Who learns {SKILLS[o.skill].name}?</h3>
            <Lines hooks={SKILLS[o.skill].hooks} />
            <div className="acts">
              {friends(run).map((m) => {
                const why = cantLearn(run, m.id, o.skill);
                return (
                  <button key={m.id} className="btn teach" disabled={!!why} onClick={() => ask({ t: 'interact', spot: sheet.spot, option: sheet.option, who: m.id })}>
                    <span className="mug"><Face id={m.id} /></span>
                    <span>{CAST[m.id].name}</span>
                    <span className="pips">{m.skills.map((k) => <SkillPip key={k} />)}</span>
                  </button>
                );
              })}
              <button className="btn ghost" onClick={() => setSheet({ k: 'pick', spot: sheet.spot })}>Back</button>
            </div>
          </div>
        );
      })()}

      {sheet?.k === 'trash' && (
        <div className="sheet itemsheet">
          <h3>Throw one out</h3>
          <div className="deckgrid">
            {run.deck.map((id, i) => <Card key={i} id={id} onClick={() => ask({ t: 'interact', spot: sheet.spot, option: i })} />)}
          </div>
          <div className="acts"><button className="btn ghost" onClick={() => setSheet(null)}>Not now</button></div>
        </div>
      )}

      {card && (
        <div className="actcard" onClick={() => setCard(false)}>
          <div className="n">ACT {run.act + 1}</div>
          <div className="t">{act(run).name.toUpperCase()}</div>
          <div className="w">{clock(mark)} · {attack.tell}</div>
        </div>
      )}
    </div>
  );
}
