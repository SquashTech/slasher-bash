import { useState, type MouseEvent } from 'react';
import { CAST } from '../data/cast';
import { swingOf } from '../engine/battle';
import { clock } from '../engine/run';
import type { Effect, Hook, Member, Role, Trigger } from '../engine/types';

type Family = 'hit' | 'swing' | 'guard' | 'light' | 'burn' | 'control' | 'heal' | 'time';

interface Kw { key: string; text: string; family: Family }

const PATHS: Record<string, string> = {
  hit: 'M5 19L19 5M14 5h5v5M7 13l4 4',
  swing: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16zM12 8v4l3 2',
  guard: 'M12 3l7 3v6c0 4-3 7-7 9c-4-2-7-5-7-9V6z',
  loud: 'M4 10v4h4l5 4V6L8 10zM17 9a4 4 0 0 1 0 6',
  alert: 'M12 3v10M12 18v2',
  light: 'M12 2v3M4.9 4.9l2.1 2.1M2 12h3M19 12h3M17 7l2.1-2.1M8 14a4 4 0 1 1 8 0c0 2-2 3-2 5h-4c0-2-2-3-2-5z',
  burn: 'M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7c1 2 2 3 3 3c0-3-1-5 0-7z',
  stagger: 'M13 3L6 13h5l-1 8 7-10h-5z',
  blind: 'M3 12s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6zM4 4l16 16',
  heal: 'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z',
  time: 'M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9',
  hurt: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10zM9 9l6 6',
  blast: 'M12 2l2 6 6-2-4 5 5 4-6 0-1 6-3-5-5 3 2-6-5-3 6-1z',
  weaken: 'M12 4v12M7 11l5 5 5-5M5 20h14',
  lead: 'M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6L12 16.8l-5.4 2.6 1.2-6-4.4-4.1 6-.7z',
  quick: 'M5 6l6 6-6 6M13 6l6 6-6 6',
};

export function Glyph({ k, size = 14 }: { k: string; size?: number }) {
  return (
    <svg className="glyphsvg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[k]} />
    </svg>
  );
}

const DEFS: Record<string, { name: string; def: string }> = {
  hit: { name: 'Hit', def: 'What each of their swings takes off him.' },
  swing: { name: 'Swing', def: 'Time between their swings. Faster means more hits, and ON HIT fires more often.' },
  guard: { name: 'Guard', def: 'His slashes at them take that much less.' },
  loud: { name: 'Loud', def: 'He goes for them first.' },
  alert: { name: 'Alert', def: 'Their first swing comes right away.' },
  light: { name: 'Light', def: 'Nobody swings slower in the dark. One is enough for everyone.' },
  burn: { name: 'Burn', def: 'He takes that much, then 1 less each second. More burn adds on.' },
  stagger: { name: 'Stagger', def: 'His next swing comes that much later.' },
  blind: { name: 'Blind', def: 'His next swings miss, that many of them.' },
  heal: { name: 'Heal', def: 'They get that much health back.' },
  healall: { name: 'Heal all', def: 'Everyone still standing gets that much health back.' },
  patch: { name: 'Patch', def: 'The most hurt friend gets that much health back.' },
  blast: { name: 'Blast', def: 'He takes that much right away, mask or not.' },
  weaken: { name: 'Weaken', def: 'His slashes take that much less, for the rest of the fight.' },
  bestof: { name: 'Best of', def: 'Searches turn up that many finds, and they keep the best.' },
  cheaper: { name: 'Faster prep', def: 'That takes less Time, for the whole cast.' },
  'on:battleStart': { name: 'OPENING', def: 'When he shows up.' },
  'on:hit': { name: 'ON HIT', def: 'Every time they land a swing.' },
  'on:hurt': { name: 'WHEN HURT', def: 'Every time he slashes them and they stay up.' },
  'on:lowHealth': { name: 'CLOSE CALL', def: 'The first time they drop to half health in a fight. An item that does this is used up.' },
  'on:use': { name: 'USE', def: 'In Prep. Costs Time, and the item is used up.' },
};

const ORDER: Trigger[] = ['carried', 'prep', 'battleStart', 'hit', 'hurt', 'lowHealth', 'use'];

const LABEL: Partial<Record<Trigger, string>> = { battleStart: 'OPENING', hit: 'ON HIT', hurt: 'WHEN HURT', lowHealth: 'CLOSE CALL', use: 'USE' };

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

function keyword(e: Effect): Kw {
  switch (e.kind) {
    case 'addDamage': return { key: 'hit', text: `Hit ${signed(e.amount)}`, family: 'hit' };
    case 'tempo': return { key: 'swing', text: `Swing ${Math.abs(e.amount)}% ${e.amount > 0 ? 'faster' : 'slower'}`, family: 'swing' };
    case 'armor': return { key: 'guard', text: `Guard ${e.amount}`, family: 'guard' };
    case 'taunt': return { key: 'loud', text: 'Loud', family: 'guard' };
    case 'alert': return { key: 'alert', text: 'Alert', family: 'guard' };
    case 'light': return { key: 'light', text: 'Light', family: 'light' };
    case 'burnKiller': return { key: 'burn', text: `Burn ${e.amount}`, family: 'burn' };
    case 'stunKiller': return { key: 'stagger', text: `Stagger ${(e.ms / 1000).toFixed(1)}s`, family: 'control' };
    case 'blindKiller': return { key: 'blind', text: `Blind ${e.swings}`, family: 'control' };
    case 'heal': return { key: 'heal', text: `Heal ${e.amount}`, family: 'heal' };
    case 'healParty': return { key: 'healall', text: `Heal all ${e.amount}`, family: 'heal' };
    case 'healAlly': return { key: 'patch', text: `Patch ${e.amount}`, family: 'heal' };
    case 'damageKiller': return { key: 'blast', text: `Blast ${e.amount}`, family: 'burn' };
    case 'weakenKiller': return { key: 'weaken', text: `Weaken ${e.amount}`, family: 'control' };
    case 'searchDraws': return { key: 'bestof', text: `Search: best of ${e.amount + 1}`, family: 'time' };
    case 'cheaper': return { key: 'cheaper', text: `${e.action[0].toUpperCase()}${e.action.slice(1)} −${clock(e.amount)}`, family: 'time' };
  }
}

const ICON: Record<string, string> = { healall: 'heal', patch: 'heal', bestof: 'time', cheaper: 'time' };

/** An item's or skill's hooks as keyword lines; tap a keyword or a trigger for its meaning. */
export function Lines({ hooks }: { hooks: Hook[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (key: string) => (e: MouseEvent) => { e.stopPropagation(); setOpen(open === key ? null : key); };
  const lines = ORDER.map((on) => ({ on, kws: hooks.filter((h) => h.on === on).map((h) => keyword(h.effect)) })).filter((l) => l.kws.length);
  return (
    <div className="lines">
      {lines.map((l) => (
        <div key={l.on} className="line">
          {LABEL[l.on] && <button className="trig" onClick={toggle(`on:${l.on}`)}>{LABEL[l.on]}</button>}
          {l.kws.map((k, i) => (
            <button key={i} className={`kw f-${k.family}`} onClick={toggle(k.key)}><Glyph k={ICON[k.key] ?? k.key} />{k.text}</button>
          ))}
        </div>
      ))}
      {open && <div className="kwdef"><b>{DEFS[open].name}</b> {DEFS[open].def}</div>}
    </div>
  );
}

export const ROLES: Record<Role, { name: string; line: string; glyph: string }> = {
  lead: { name: 'Lead', line: 'If the lead falls, the film is over.', glyph: 'lead' },
  heavy: { name: 'Heavy', line: 'Slow swing, hardest hit.', glyph: 'hit' },
  tank: { name: 'Tank', line: "Most health. Takes the hits so the others don't.", glyph: 'guard' },
  quick: { name: 'Quick', line: 'Fastest swing, lightest hit. ON HIT items fire most often here.', glyph: 'quick' },
  support: { name: 'Support', line: 'Light hits. Makes everyone else better.', glyph: 'heal' },
};

export function RoleTag({ id }: { id: string }) {
  const r = ROLES[CAST[id].role];
  return <span className={`role r-${CAST[id].role}`}><Glyph k={r.glyph} size={11} />{r.name.toUpperCase()}</span>;
}

const secs = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

/** How a character's Hit and Swing would change holding `items` instead; nothing when neither moves. */
export function Delta({ m, items, named }: { m: Member; items: string[]; named?: boolean }) {
  const before = swingOf(m, false);
  const after = swingOf({ ...m, items }, false);
  const parts: { k: string; text: string }[] = [];
  if (after.damage !== before.damage) parts.push({ k: 'hit', text: `Hit ${before.damage} → ${after.damage}` });
  if (after.interval !== before.interval) parts.push({ k: 'swing', text: `Swing ${secs(before.interval)} → ${secs(after.interval)}` });
  if (!parts.length) return null;
  return (
    <span className="delta">
      {named && <span className="who">{CAST[m.id].name}</span>}
      {parts.map((p) => <span key={p.k} className={`f-${p.k}`}>{p.text}</span>)}
    </span>
  );
}

export { secs };
