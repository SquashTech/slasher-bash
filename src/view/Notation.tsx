import { useState, type MouseEvent } from 'react';
import { CAST } from '../data/cast';
import { clock } from '../engine/run';
import type { Effect, Hook, Role, Trigger } from '../engine/types';

type Family = 'hit' | 'guard' | 'light' | 'burn' | 'control' | 'heal' | 'time' | 'friend';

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
  rally: 'M3 10v4h3l8 5V5L6 10zM18 8l3-2M18 12h4M18 16l3 2',
  pep: 'M12 21V9M7 14l5-5 5 5M7 7l5-5 5 5',
  trap: 'M3 16h18M5 16l2-5 2 5 2-5 2 5 2-5 2 5 2-5 2 5',
  sun: 'M12 6a6 6 0 0 1 6 6H6a6 6 0 0 1 6-6zM2 16h20M12 2v2M4 6l1.5 1.5M20 6l-1.5 1.5',
};

export function Glyph({ k, size = 14 }: { k: string; size?: number }) {
  return (
    <svg className="glyphsvg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[k]} />
    </svg>
  );
}

const DEFS: Record<string, { name: string; def: string }> = {
  hit: { name: 'Hit', def: 'Takes that much off him.' },
  burn: { name: 'Burn', def: 'He takes that much at the end of each round, then 1 less. A bigger burn replaces a smaller one.' },
  blind: { name: 'Blind', def: 'His next swings miss, that many of them.' },
  stagger: { name: 'Stagger', def: 'His next swing lands that many beats later. Pushed past the last beat, it never lands.' },
  weaken: { name: 'Weaken', def: 'His swings take that much less, for the rest of the fight.' },
  brace: { name: 'Brace', def: 'His next swing this round, at anyone, takes that much less.' },
  heal: { name: 'Heal', def: 'She gets that much health back.' },
  healall: { name: 'Heal all', def: 'Everyone still standing gets that much health back.' },
  patch: { name: 'Patch', def: 'Whoever is most hurt gets that much health back.' },
  rally: { name: 'Rally', def: 'Every friend takes a turn right now.' },
  pep: { name: 'Pep', def: 'Friends hit that much harder for the rest of the round.' },
  strong: { name: 'Strong', def: 'Their hits take that much more off him.' },
  guard: { name: 'Guard', def: 'His swings at them take that much less.' },
  loud: { name: 'Loud', def: 'He goes for them first.' },
  alert: { name: 'Alert', def: 'They also act on the first beat.' },
  light: { name: 'Light', def: 'Nobody is slowed in the dark. One is enough for everyone.' },
  quick: { name: 'Quick', def: 'Lands before him when you share a beat.' },
  bestof: { name: 'Best of', def: 'Searches turn up that many finds, and you keep the best.' },
  cheaper: { name: 'Faster prep', def: 'That takes less Time, for the whole cast.' },
  'on:fightStart': { name: 'OPENING', def: 'When he shows up.' },
  'on:roundStart': { name: 'EVERY ROUND', def: 'Before the first beat of each round.' },
  'on:act': { name: 'ON THEIR TURN', def: 'Each time they act.' },
  'on:hurt': { name: 'WHEN HURT', def: 'Every time he hits them and they stay up.' },
  'on:lowHealth': { name: 'CLOSE CALL', def: 'The first time they drop to half health in a fight.' },
  'on:use': { name: 'IN PREP', def: 'Costs Time. Used up if the card is.' },
};

const ORDER: Trigger[] = ['play', 'passive', 'prep', 'fightStart', 'roundStart', 'act', 'hurt', 'lowHealth', 'use'];

const LABEL: Partial<Record<Trigger, string>> = {
  fightStart: 'OPENING', roundStart: 'EVERY ROUND', act: 'ON THEIR TURN', hurt: 'WHEN HURT', lowHealth: 'CLOSE CALL', use: 'IN PREP',
};

export function keyword(e: Effect): Kw {
  switch (e.kind) {
    case 'hit': return { key: 'hit', text: `Hit ${e.amount}`, family: 'hit' };
    case 'burn': return { key: 'burn', text: `Burn ${e.amount}`, family: 'burn' };
    case 'blind': return { key: 'blind', text: `Blind ${e.amount}`, family: 'control' };
    case 'stagger': return { key: 'stagger', text: `Stagger ${e.amount}`, family: 'control' };
    case 'weaken': return { key: 'weaken', text: `Weaken ${e.amount}`, family: 'control' };
    case 'brace': return { key: 'brace', text: `Brace ${e.amount}`, family: 'guard' };
    case 'heal': return { key: 'heal', text: `Heal ${e.amount}`, family: 'heal' };
    case 'healAll': return { key: 'healall', text: `Heal all ${e.amount}`, family: 'heal' };
    case 'patch': return { key: 'patch', text: `Patch ${e.amount}`, family: 'heal' };
    case 'rally': return { key: 'rally', text: 'Rally', family: 'friend' };
    case 'pep': return { key: 'pep', text: `Pep ${e.amount}`, family: 'friend' };
    case 'strong': return { key: 'strong', text: `Strong ${e.amount}`, family: 'hit' };
    case 'guard': return { key: 'guard', text: `Guard ${e.amount}`, family: 'guard' };
    case 'loud': return { key: 'loud', text: 'Loud', family: 'guard' };
    case 'alert': return { key: 'alert', text: 'Alert', family: 'friend' };
    case 'light': return { key: 'light', text: 'Light', family: 'light' };
    case 'searchDraws': return { key: 'bestof', text: `Search: best of ${e.amount + 1}`, family: 'time' };
    case 'cheaper': return { key: 'cheaper', text: `${e.action[0].toUpperCase()}${e.action.slice(1)} −${clock(e.amount)}`, family: 'time' };
  }
}

const ICON: Record<string, string> = { healall: 'heal', patch: 'heal', bestof: 'time', cheaper: 'time', brace: 'guard', strong: 'hit' };

export function glyphOf(key: string): string {
  return ICON[key] ?? key;
}

/** Hooks as keyword lines; tap a keyword or a trigger for its meaning. */
export function Lines({ hooks, quick }: { hooks: Hook[]; quick?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (key: string) => (e: MouseEvent) => { e.stopPropagation(); setOpen(open === key ? null : key); };
  const lines = ORDER.map((on) => ({ on, kws: hooks.filter((h) => h.on === on).map((h) => keyword(h.effect)) })).filter((l) => l.kws.length);
  return (
    <div className="lines">
      {quick && (
        <div className="line"><button className="kw f-friend" onClick={toggle('quick')}><Glyph k="quick" />Quick</button></div>
      )}
      {lines.map((l) => (
        <div key={l.on} className="line">
          {LABEL[l.on] && <button className="trig" onClick={toggle(`on:${l.on}`)}>{LABEL[l.on]}</button>}
          {l.kws.map((k, i) => (
            <button key={i} className={`kw f-${k.family}`} onClick={toggle(k.key)}><Glyph k={glyphOf(k.key)} />{k.text}</button>
          ))}
        </div>
      ))}
      {open && <div className="kwdef"><b>{DEFS[open].name}</b> {DEFS[open].def}</div>}
    </div>
  );
}

export const ROLES: Record<Role, { name: string; line: string; glyph: string }> = {
  lead: { name: 'Lead', line: 'If the lead falls, the film is over. Her deck is your hand.', glyph: 'lead' },
  heavy: { name: 'Heavy', line: 'Acts once a round, late, and hits hardest.', glyph: 'hit' },
  tank: { name: 'Tank', line: "Most health. Takes the hits so the others don't.", glyph: 'guard' },
  quick: { name: 'Quick', line: 'Acts most often, lightest hit.', glyph: 'quick' },
  support: { name: 'Support', line: 'Light hits. Makes everyone else better.', glyph: 'heal' },
};

export function RoleTag({ id }: { id: string }) {
  const r = ROLES[CAST[id].role];
  return <span className={`role r-${CAST[id].role}`}><Glyph k={r.glyph} size={11} />{r.name.toUpperCase()}</span>;
}
