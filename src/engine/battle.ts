import { CAST } from '../data/cast';
import { FILMS } from '../data/films';
import { CARDS } from '../data/items';
import { KILLERS } from '../data/killers';
import { SKILLS } from '../data/skills';
import { Rng } from './rng';
import type { Effect, FightEnd, FightState, GameEvent, Hook, KillerAttack, Mark, Member, Play, RunState, Trigger } from './types';

export const BEATS = 8;
export const HAND = 5;
export const ENERGY = 3;
/** Mid-film rounds past this many hit 1 harder each, so a fight can't stall forever. */
const PATIENCE = 3;
/** Overkill past a notch carries, up to this share of a segment. */
const CARRY = 0.5;

export function attackOf(state: RunState): KillerAttack {
  return KILLERS[FILMS[state.film].killer].attacks[state.act];
}

function hooksOf(m: Member, on: Trigger): { source: string; effect: Effect }[] {
  const out: { source: string; effect: Effect }[] = [];
  for (const s of m.skills) for (const h of SKILLS[s].hooks) if (h.on === on) out.push({ source: s, effect: h.effect });
  return out;
}

function passive(m: Member, kind: Effect['kind']): number {
  let sum = 0;
  for (const { effect } of hooksOf(m, 'passive')) if (effect.kind === kind) sum += 'amount' in effect ? effect.amount : 1;
  return sum;
}

export function isLit(state: RunState): boolean {
  return state.deck.some((c) => CARDS[c].hooks.some((h: Hook) => h.on === 'passive' && h.effect.kind === 'light'))
    || state.cast.some((m) => m.alive && passive(m, 'light') > 0);
}

/** True while the dark slows everyone this fight. */
export function inDark(state: RunState): boolean {
  return attackOf(state).dark && !isLit(state);
}

/** The earliest beat a card can land on, after the dark. */
export function readyAt(state: RunState, card: string): number {
  return Math.min(BEATS, CARDS[card].speed + (inDark(state) ? 1 : 0));
}

/** The beats a friend acts on this round. */
export function beatsOf(state: RunState, m: Member): number[] {
  const shift = inDark(state) ? 1 : 0;
  const beats = CAST[m.id].beats.map((b) => b + shift).filter((b) => b <= BEATS);
  if (passive(m, 'alert') > 0 && !beats.includes(1)) beats.unshift(1);
  return beats;
}

export function hitOf(m: Member): number {
  return CAST[m.id].damage + passive(m, 'strong');
}

export function isLoud(m: Member): boolean {
  return passive(m, 'loud') > 0;
}

/** Who he goes for: anyone loud first, then whoever has the least health. */
export function aim(state: RunState): string {
  const alive = state.cast.filter((m) => m.alive);
  const loud = alive.filter(isLoud);
  const pool = loud.length ? loud : alive;
  let best = pool[0];
  for (const m of pool) if (m.hp < best.hp) best = m;
  return best.id;
}

function shuffle<T>(rng: Rng, xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function drawHand(f: FightState, rng: Rng): void {
  while (f.hand.length < HAND) {
    if (!f.draw.length) {
      if (!f.discard.length) break;
      f.draw = shuffle(rng, f.discard);
      f.discard = [];
    }
    f.hand.push(f.draw.shift()!);
  }
}

/** His marks for a round: the attack's pattern, harder once a mid-film fight drags on. */
function layout(state: RunState, round: number): Mark[] {
  const a = attackOf(state);
  const pattern = a.rounds[Math.min(round - 1, a.rounds.length - 1)];
  const over = Math.max(0, round - (a.finale ? a.rounds.length : PATIENCE));
  const target = aim(state);
  return pattern.map((m) => ({ beat: m.beat, damage: m.damage + over, target }));
}

/** Where this fight ends: the next notch on his bar, or 0 in the finale. */
export function notchFor(state: RunState): number {
  const f = FILMS[state.film];
  const max = KILLERS[f.killer].hp;
  const segments = f.marks.length;
  return attackOf(state).finale ? 0 : Math.round(max * (1 - (state.act + 1) / segments));
}

export function startFight(state: RunState, rng: Rng, events: GameEvent[]): void {
  const a = attackOf(state);
  const f = FILMS[state.film];
  const fight: FightState = {
    attack: state.act, round: 1, notch: notchFor(state),
    draw: shuffle(rng, state.deck), hand: [], discard: [], energy: ENERGY,
    marks: [], burn: 0, blind: 0, weak: 0, spent: [],
    dawnIn: a.finale ? Math.max(2, f.dawn - state.dawnSooner) : null,
  };
  drawHand(fight, rng);
  state.fight = fight;
  fight.marks = layout(state, 1);
  const backdrop = f.acts[state.act].places.find((p) => p.id === state.place)?.backdrop ?? 'woods';
  events.push({ t: 'fightStart', attack: state.act, finale: a.finale, dark: a.dark, lit: isLit(state), backdrop, killerHp: state.killerHp, notch: fight.notch });
  events.push({ t: 'roundStart', round: 1 });
}

/** Why these plays can't be committed, or null. */
export function checkPlays(state: RunState, plays: Play[]): string | null {
  const f = state.fight;
  if (!f) return 'There is no fight.';
  const seen = new Set<number>();
  let cost = 0;
  for (const p of plays) {
    const card = f.hand[p.card];
    if (card === undefined || seen.has(p.card)) return 'That card is not in your hand.';
    seen.add(p.card);
    if (!Number.isInteger(p.beat) || p.beat < readyAt(state, card) || p.beat > BEATS) return `${CARDS[card].name} can't land on beat ${p.beat}.`;
    cost += CARDS[card].cost;
  }
  if (cost > f.energy) return 'Not enough energy.';
  return null;
}

type Actor = 'her' | 'him' | string;

/** Resolves one round in place. Returns how the fight ended, or null if it goes on. */
export function resolveRound(state: RunState, plays: Play[], rng: Rng, events: GameEvent[]): FightEnd | null {
  const f = state.fight!;
  const a = attackOf(state);
  const lead = FILMS[state.film].lead;
  const fallen: string[] = [];
  let brace = 0;
  let pep = 0;
  let beat = 0;
  let end: FightEnd | null = null;
  const marks = f.marks.map((m, i) => ({ ...m, i, done: false }));
  const ordered = plays.map((p, i) => ({ ...p, i, id: f.hand[p.card] }));

  const living = () => state.cast.filter((m) => m.alive);
  const memberOf = (id: string) => state.cast.find((m) => m.id === id)!;
  const finish = (outcome: FightEnd) => {
    if (end) return;
    end = outcome;
    events.push({ t: 'fightEnd', beat, outcome, fallen: [...fallen] });
  };
  const checkKiller = () => {
    if (state.killerHp <= f.notch) finish(a.finale ? 'killed' : 'fled');
  };

  const heal = (m: Member, amount: number) => {
    const gained = Math.min(m.maxHp, m.hp + amount) - m.hp;
    if (gained <= 0) return;
    m.hp += gained;
    events.push({ t: 'healed', beat, who: m.id, amount: gained, hp: m.hp });
  };

  const strike = (who: string, amount: number) => {
    const dealt = Math.max(1, amount - a.armor);
    state.killerHp = Math.max(0, state.killerHp - dealt);
    events.push({ t: 'strike', beat, who, amount: dealt, killerHp: state.killerHp });
    checkKiller();
  };

  const nextMark = () => marks.filter((m) => !m.done && m.beat >= beat).sort((x, y) => x.beat - y.beat)[0];

  const friendAct = (m: Member) => {
    if (end || !m.alive) return;
    strike(m.id, hitOf(m) + pep);
    for (const h of hooksOf(m, 'act')) { if (end) return; run(m.id, h.source, h.effect, m); }
  };

  /** `owner` is who a heal lands on; null for her cards, which land on the lead. */
  function run(who: string, source: string, e: Effect, owner: Member | null): void {
    if (end) return;
    events.push({ t: 'trigger', beat, who, source, effect: e });
    switch (e.kind) {
      case 'hit': strike(who, e.amount); break;
      case 'burn': f.burn += e.amount; break;
      case 'blind': f.blind += e.amount; break;
      case 'weaken': f.weak += e.amount; break;
      case 'brace': brace += e.amount; break;
      case 'pep': pep += e.amount; break;
      case 'stagger': {
        const m = nextMark();
        if (!m) break;
        const from = m.beat;
        m.beat += e.amount;
        if (m.beat > BEATS) m.done = true;
        events.push({ t: 'staggered', beat, mark: m.i, from, to: m.done ? null : m.beat });
        break;
      }
      case 'heal': heal(owner ?? memberOf(lead), e.amount); break;
      case 'healAll': for (const m of living()) heal(m, e.amount); break;
      case 'patch': {
        const hurt = living().filter((m) => m.hp < m.maxHp).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
        if (hurt) heal(hurt, e.amount);
        break;
      }
      case 'rally': for (const m of living()) if (m.id !== lead) friendAct(m); break;
      default: break;
    }
  }

  const slash = (mark: { i: number; damage: number; target: string }) => {
    let victim = memberOf(mark.target);
    if (!victim.alive) victim = memberOf(aim(state));
    if (f.blind > 0) {
      f.blind -= 1;
      events.push({ t: 'miss', beat, mark: mark.i, target: victim.id });
      return;
    }
    const amount = Math.max(0, mark.damage - f.weak - passive(victim, 'guard') - brace);
    brace = 0;
    victim.hp = Math.max(0, victim.hp - amount);
    events.push({ t: 'slash', beat, mark: mark.i, target: victim.id, amount, hp: victim.hp });
    if (victim.hp <= 0) {
      victim.alive = false;
      fallen.push(victim.id);
      events.push({ t: 'down', beat, who: victim.id });
      if (victim.id === lead) finish('lost');
      return;
    }
    for (const h of hooksOf(victim, 'hurt')) run(victim.id, h.source, h.effect, victim);
    if (victim.hp * 2 <= victim.maxHp) {
      const h = hooksOf(victim, 'lowHealth').find((x) => !f.spent.includes(`${victim.id}:${x.source}`));
      if (h) {
        f.spent.push(`${victim.id}:${h.source}`);
        run(victim.id, h.source, h.effect, victim);
      }
    }
  };

  const playCard = (id: string) => {
    events.push({ t: 'played', beat, card: id });
    for (const h of CARDS[id].hooks) if (h.on === 'play') run('her', id, h.effect, null);
  };

  // Before beat 1
  if (f.round === 1) {
    for (const e of state.traps) run('trap', 'trap', e, null);
    state.traps = [];
    for (const m of living()) for (const h of hooksOf(m, 'fightStart')) run(m.id, h.source, h.effect, m);
  }
  for (const m of living()) for (const h of hooksOf(m, 'roundStart')) run(m.id, h.source, h.effect, m);

  const actsAt = new Map<string, number[]>();
  for (const m of living()) if (m.id !== lead) actsAt.set(m.id, beatsOf(state, m));

  for (beat = 1; beat <= BEATS && !end; beat++) {
    for (const p of ordered) if (p.beat === beat && CARDS[p.id].quick && !end) playCard(p.id);
    for (const m of marks) {
      if (end) break;
      if (m.done || m.beat !== beat) continue;
      m.done = true;
      slash(m);
    }
    for (const p of ordered) if (p.beat === beat && !CARDS[p.id].quick && !end) playCard(p.id);
    for (const m of living()) {
      if (end) break;
      if (actsAt.get(m.id)?.includes(beat)) friendAct(m);
    }
  }

  beat = BEATS + 1;
  if (!end && f.burn > 0) {
    state.killerHp = Math.max(0, state.killerHp - f.burn);
    events.push({ t: 'burn', beat, amount: f.burn, killerHp: state.killerHp });
    f.burn -= 1;
    checkKiller();
  }
  if (!end && f.dawnIn !== null) {
    f.dawnIn -= 1;
    if (f.dawnIn <= 0) finish('dawn');
  }

  // Played cards go to the discard, or out of her deck for good if they're used up.
  const played = new Set(plays.map((p) => p.card));
  for (const p of ordered) {
    if (!CARDS[p.id].once) continue;
    const at = state.deck.indexOf(p.id);
    if (at >= 0) state.deck.splice(at, 1);
  }
  f.discard.push(...f.hand.filter((c, i) => !(played.has(i) && CARDS[c].once)));
  f.hand = [];

  if (end) return end;
  f.round += 1;
  f.energy = ENERGY;
  drawHand(f, rng);
  f.marks = layout(state, f.round);
  events.push({ t: 'roundStart', round: f.round });
  return null;
}

/** Closes a finished fight: carries his health, and moves the film on. */
export function endFight(state: RunState, outcome: FightEnd): void {
  const f = state.fight!;
  state.fight = null;
  if (outcome === 'lost') { state.outcome = 'lost'; return; }
  if (outcome === 'killed' || outcome === 'dawn') { state.outcome = 'won'; return; }
  const film = FILMS[state.film];
  const segment = KILLERS[film.killer].hp / film.marks.length;
  state.killerHp = Math.max(state.killerHp, Math.round(f.notch - segment * CARRY));
}
