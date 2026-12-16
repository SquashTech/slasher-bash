import { useEffect, useState } from 'react';
import { CAST } from '../data/cast';
import { ITEMS } from '../data/items';
import { KILLERS } from '../data/killers';
import { SKILLS } from '../data/skills';
import { swingOf } from '../engine/battle';
import { act, aimAt, apply, clock, film, friendAt, hasRoom, isLive, member, offersAt, place, placeLeads, preview, spotLabel, travelCost } from '../engine/run';
import type { Command, GameEvent, Member, Preview, RunState, SpotDef, Tag } from '../engine/types';
import { art } from './art';
import { sfx } from './audio';
import { Backdrop } from './Backdrop';
import { MuteButton } from './Front';
import { ItemIcon } from './ItemIcon';
import { Face } from './Face';
import { Delta, Glyph, Lines, ROLES, RoleTag, secs } from './Notation';

type Ready = Extract<Preview, { ok: true }>;
type Interact = Extract<Command, { t: 'interact' }>;
type Hand = Extract<Command, { t: 'hand' }>;
type Sheet =
  | { k: 'item'; who: string; slot: number }
  | { k: 'pick'; spot: string }
  | { k: 'drop'; cmd: Interact }
  | { k: 'swap'; cmd: Hand }
  | { k: 'who'; who: string };

interface Toast { id: number; text: string; item?: string; long?: boolean }

let toastId = 0;

const a = (name: string) => (/^[aeiou]/i.test(name) ? 'an' : 'a');

function SkillPip() {
  return <i className="pip" aria-hidden="true" />;
}

function Crosshair() {
  return (
    <svg className="aim" viewBox="0 0 16 16" aria-label="He goes for this one first">
      <circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 0v4M8 12v4M0 8h4M12 8h4" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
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
  if (l.skill) parts.push('a skill to learn');
  if (l.friend) parts.push('someone to talk into joining');
  if (!parts.length) return 'Nothing left worth the trip.';
  const s = parts.join(', ');
  return `${s[0].toUpperCase()}${s.slice(1)}.`;
}

/** The item an interaction would hand over, when it is known before the tap. */
function incoming(run: RunState, cmd: Interact): string | null {
  for (const p of act(run).places) for (const s of p.spots) {
    if (s.id !== cmd.spot) continue;
    const floor = run.spots[s.id].floor;
    if (floor.length) return floor[0];
    if (s.kind === 'pick' && cmd.option !== undefined) { const o = offersAt(run, s)[cmd.option]; return o && 'item' in o ? o.item : null; }
  }
  return null;
}

function holding(run: RunState, m: Member, item: string, drop?: number): string[] {
  if (!hasRoom(run, m) && drop !== undefined) return m.items.map((x, i) => (i === drop ? item : x));
  return [...m.items, item];
}

/** What a tap on this spot would cost the focused character, or null when it can't be done. */
function spotCost(run: RunState, who: string, s: SpotDef): { cost: number; warn: boolean } | null {
  const m = member(run, who);
  if (!m) return null;
  const drop = hasRoom(run, m) ? undefined : 0;
  const options = s.kind === 'pick' && !run.spots[s.id].floor.length ? offersAt(run, s).map((_, i) => i) : [undefined];
  for (const option of options) {
    const pv = preview(run, { t: 'interact', who, spot: s.id, option, drop });
    if (pv.ok) return { cost: pv.cost, warn: pv.attackAfter };
  }
  return null;
}

export function Prep({ run, onResult }: { run: RunState; onResult: (s: RunState, e: GameEvent[]) => void }) {
  const f = film(run);
  const attack = KILLERS[f.killer].attacks[run.act];
  const mark = f.marks[run.act];
  const [focusId, setFocus] = useState(f.lead);
  const focus = member(run, focusId) ?? member(run, f.lead)!;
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

  const toast = (text: string, item?: string, long = false) => {
    const id = ++toastId;
    setToasts((t) => [...t.slice(-2), { id, text, item, long }]);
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
    if (pv.full && cmd.t === 'interact') { sfx.click(); setSheet({ k: 'drop', cmd }); return; }
    if (pv.full && cmd.t === 'hand') { sfx.click(); setSheet({ k: 'swap', cmd }); return; }
    if (pv.reason === 'Pick one.' && cmd.t === 'interact') { sfx.click(); setSheet({ k: 'pick', spot: cmd.spot }); return; }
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
          if (!e.item) { sfx.nothing(); toast(`Nothing in the ${spotName(e.spot)}.`); break; }
          sfx.find();
          const n = ITEMS[e.item].name.toLowerCase();
          if (!e.to) toast(`Found ${a(n)} ${n}. No free hands, so it's left here.`, e.item);
          else if (e.to === e.who) toast(`${name(e.who)} found ${a(n)} ${n}.`, e.item);
          else toast(`Found ${a(n)} ${n}. ${name(e.to)} carries it.`, e.item);
          break;
        }
        case 'took':
          sfx.find();
          toast(`${name(e.who)} takes the ${ITEMS[e.item].name.toLowerCase()}.${e.dropped ? ` The ${ITEMS[e.dropped].name.toLowerCase()} stays here.` : ''}`, e.item);
          break;
        case 'learned': sfx.recruit(); toast(`${name(e.who)} learned ${SKILLS[e.skill].name}.`); break;
        case 'recruited': sfx.recruit(); toast(`${name(e.friend)} sticks with you.`); break;
        case 'used': sfx.heal(); toast(`${name(e.who)} feels better.`, e.item); break;
        case 'handed': sfx.click(); break;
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
    if (cmd.t !== 'hand') sfx.confirm();
    announce(r.events);
    if (r.events.some((e) => e.t === 'spent')) setTick((t) => t + 1);
    if (r.events.some((e) => e.t === 'battleStart')) {
      setBusy(true);
      sfx.stinger();
      setAlarm(true);
      window.setTimeout(() => { setAlarm(false); setBusy(false); onResult(r.state, r.events); }, 1100);
    } else {
      onResult(r.state, r.events);
    }
  };

  useEffect(() => { setPending(null); }, [focus.id]);

  const here = place(run);
  const played = (f.runtime - run.time) / f.runtime;
  const target = aimAt(run);
  const pv = pending?.pv;
  const pendingSpot = pending?.cmd.t === 'interact' ? pending.cmd.spot : null;

  const spotFace = (s: SpotDef) => {
    const st = run.spots[s.id];
    if (st.floor.length && (s.kind !== 'item' || !s.sprite)) return <ItemIcon id={st.floor[0]} />;
    if (s.kind === 'friend') return <Face id={friendAt(run, s)} />;
    if (s.sprite) return <img className="px" src={art(s.sprite)} alt="" />;
    if (s.kind === 'item') return <ItemIcon id={s.item} />;
    return <span className="glyph" aria-hidden="true">?</span>;
  };

  const sheetMember = sheet && (sheet.k === 'item' || sheet.k === 'who') ? member(run, sheet.who) : null;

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
        <div className="tell"><Blade /><span><b>{clock(mark)}</b> {attack.tell}</span></div>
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
          const c = spotCost(run, focus.id, s);
          const leaving = !!s.leaves && s.leaves.at >= mark;
          return (
            <button
              key={s.id}
              className={`spot k-${s.kind}${leaving ? ' leaving' : ''}${pendingSpot === s.id ? ' picked' : ''}`}
              style={{ left: `${s.at.x}%`, top: `${s.at.y}%` }}
              disabled={busy}
              onClick={() => ask({ t: 'interact', who: focus.id, spot: s.id })}
            >
              {c && !pending && <span className={`tag${c.warn ? ' warn' : ''}`}>{clock(c.cost)}</span>}
              <span className="face">{spotFace(s)}</span>
              <span className="label">{run.spots[s.id].floor.length && s.kind !== 'item' ? ITEMS[run.spots[s.id].floor[0]].name : spotLabel(run, s)}</span>
            </button>
          );
        })}
        <div className="toasts">
          {toasts.map((t) => <div key={t.id} className={`toast${t.long ? ' long' : ''}`}>{t.item && <ItemIcon id={t.item} />}{t.text}</div>)}
        </div>
      </div>

      <div className="tray">
        {run.cast.filter((m) => m.alive).map((m) => {
          const on = m.id === focus.id;
          return (
            <div key={m.id} className={`card${on ? ' on' : ''}`} onClick={() => { if (!busy && !on) { sfx.click(); setFocus(m.id); } }}>
              <button className="cardhead" disabled={busy} onClick={(e) => { e.stopPropagation(); sfx.click(); if (on) setSheet({ k: 'who', who: m.id }); else setFocus(m.id); }}>
                <span className="mug"><Face id={m.id} /></span>
                <span className="cname">{CAST[m.id].name.toUpperCase()}</span>
                {m.id === target && <Crosshair />}
              </button>
              <RoleTag id={m.id} />
              <span className="hp"><i style={{ width: `${(m.hp / m.maxHp) * 100}%` }} /></span>
              <div className="slots">
                {Array.from({ length: f.slots }, (_, i) => {
                  const id = m.items[i];
                  return id ? (
                    <button key={i} className="slot" disabled={busy} onClick={(e) => { e.stopPropagation(); sfx.click(); setFocus(m.id); setSheet({ k: 'item', who: m.id, slot: i }); }}>
                      <ItemIcon id={id} />
                    </button>
                  ) : <div key={i} className="slot empty" />;
                })}
              </div>
              <div className="pips">{m.skills.map((s) => <SkillPip key={s} />)}</div>
            </div>
          );
        })}
      </div>

      {pending && pv && (
        <div className="confirm">
          <div className="what">{pv.label}</div>
          {pending.cmd.t === 'travel' && <div className="leads">{leadsLine(run, pending.cmd.to)}</div>}
          {pending.cmd.t === 'interact' && (() => {
            const cmd = pending.cmd;
            const item = incoming(run, cmd);
            const m = member(run, cmd.who);
            return item && m ? <Delta m={m} items={holding(run, m, item, cmd.drop)} /> : null;
          })()}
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

      {sheet?.k === 'item' && sheetMember && sheetMember.items[sheet.slot] && (() => {
        const id = sheetMember.items[sheet.slot];
        const others = run.cast.filter((o) => o.alive && o.id !== sheetMember.id);
        return (
          <div className="sheet itemsheet">
            <div className="head">
              <ItemIcon id={id} />
              <div><h3>{ITEMS[id].name}</h3><div className="sub">{CAST[sheetMember.id].name} carries it</div></div>
            </div>
            <Lines hooks={ITEMS[id].hooks} />
            <div className="acts">
              {ITEMS[id].hooks.some((h) => h.on === 'use') && (
                <button className="btn primary" onClick={() => ask({ t: 'use', who: sheetMember.id, slot: sheet.slot })}>Use it now · {clock(f.costs.use)}</button>
              )}
              {others.map((o) => (
                <button key={o.id} className="btn" onClick={() => {
                  const cmd: Hand = { t: 'hand', who: sheetMember.id, slot: sheet.slot, to: o.id };
                  const p = preview(run, cmd);
                  if (p.ok) perform(cmd);
                  else ask(cmd);
                }}>Hand it to {CAST[o.id].name}{hasRoom(run, o) && <Delta m={o} items={[...o.items, id]} />}</button>
              ))}
              <button className="btn ghost" onClick={() => setSheet(null)}>Close</button>
            </div>
          </div>
        );
      })()}

      {sheet?.k === 'who' && sheetMember && (() => {
        const s = swingOf(sheetMember, false);
        const c = CAST[sheetMember.id];
        const r = ROLES[c.role];
        return (
          <div className="sheet itemsheet">
            <div className="head">
              <Face id={c.id} className="portrait" />
              <div><h3>{c.name}</h3><div className="sub">{c.archetype}</div></div>
            </div>
            <div className={`roleline r-${c.role}`}><Glyph k={r.glyph} size={30} /><div><b>{r.name}</b><span>{r.line}</span></div></div>
            <div className="stats">
              <span className="f-heal">Health {sheetMember.hp}/{sheetMember.maxHp}</span>
              <span className="f-hit">Hit {s.damage}</span>
              <span className="f-swing">Swing {secs(s.interval)}</span>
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
                <div key={i} className="offer">
                  {'item' in o ? <ItemIcon id={o.item} /> : <span className="skillface"><SkillPip /></span>}
                  <div className="body">
                    <b>{'item' in o ? ITEMS[o.item].name : SKILLS[o.skill].name}</b>
                    <Lines hooks={'item' in o ? ITEMS[o.item].hooks : SKILLS[o.skill].hooks} />
                    {'item' in o && hasRoom(run, focus) && <Delta m={focus} items={[...focus.items, o.item]} named />}
                  </div>
                  <button className="btn small" onClick={() => ask({ t: 'interact', who: focus.id, spot: s.id, option: i })}>{'item' in o ? 'Take' : 'Learn'}</button>
                </div>
              ))}
            </div>
            <div className="acts"><button className="btn ghost" onClick={() => setSheet(null)}>Not now</button></div>
          </div>
        );
      })()}

      {sheet?.k === 'drop' && (() => {
        const m = member(run, sheet.cmd.who)!;
        const item = incoming(run, sheet.cmd);
        return (
          <div className="sheet itemsheet">
            <h3>{CAST[m.id].name}'s hands are full</h3>
            <div className="acts">
              {m.items.map((id, i) => (
                <button key={i} className="btn" onClick={() => ask({ ...sheet.cmd, drop: i })}>Leave the {ITEMS[id].name.toLowerCase()} here{item && <Delta m={m} items={holding(run, m, item, i)} />}</button>
              ))}
              <button className="btn ghost" onClick={() => setSheet(null)}>Cancel</button>
            </div>
          </div>
        );
      })()}

      {sheet?.k === 'swap' && (() => {
        const to = member(run, sheet.cmd.to)!;
        const given = member(run, sheet.cmd.who)!.items[sheet.cmd.slot];
        return (
          <div className="sheet itemsheet">
            <h3>{CAST[to.id].name}'s hands are full</h3>
            <div className="acts">
              {to.items.map((id, i) => (
                <button key={i} className="btn" onClick={() => perform({ ...sheet.cmd, swap: i })}>Swap for the {ITEMS[id].name.toLowerCase()}<Delta m={to} items={to.items.map((x, j) => (j === i ? given : x))} /></button>
              ))}
              <button className="btn ghost" onClick={() => setSheet(null)}>Cancel</button>
            </div>
          </div>
        );
      })()}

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
