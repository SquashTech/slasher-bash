import { CAST } from '../data/cast';
import { FILMS } from '../data/films';
import { ITEMS } from '../data/items';
import { SKILLS } from '../data/skills';
import type { Effect, GameEvent, Hook, KillerDef, Member, RunState } from './types';

export const TICK = 100;
/** Without a light, every swing takes this much longer. */
const DARK_SLOW = 1.5;

interface Source { source: string; hook: Hook; item: boolean }

interface Fighter {
  m: Member;
  damage: number;
  armor: number;
  interval: number;
  next: number;
  taunt: boolean;
}

interface Foe { hp: number; damage: number; interval: number; next: number; armor: number; blind: number; burn: number; weak: number }

export function sourcesOf(m: Member): Source[] {
  const out: Source[] = [];
  for (const s of m.skills) for (const hook of SKILLS[s].hooks) out.push({ source: s, hook, item: false });
  for (const i of m.items) for (const hook of ITEMS[i].hooks) out.push({ source: i, hook, item: true });
  return out;
}

function carried(m: Member, kind: Effect['kind']): number {
  let sum = 0;
  for (const { hook } of sourcesOf(m)) {
    if (hook.on !== 'carried' || hook.effect.kind !== kind) continue;
    sum += 'amount' in hook.effect ? hook.effect.amount : 1;
  }
  return sum;
}

export function isLit(party: Member[]): boolean {
  return party.some((m) => carried(m, 'light') > 0);
}

/** Swing stats as the battle will use them; the view shows the same numbers in Prep. */
export function swingOf(m: Member, dark: boolean): { damage: number; interval: number } {
  const tempo = Math.max(-75, carried(m, 'tempo'));
  let interval = Math.round((CAST[m.id].interval * 100) / (100 + tempo));
  if (dark) interval = Math.round(interval * DARK_SLOW);
  return { damage: CAST[m.id].damage + carried(m, 'addDamage'), interval };
}

/** Resolves one attack in place on `state`, appending timed events for the view to replay. */
export function fight(state: RunState, killer: KillerDef, events: GameEvent[]): void {
  const spec = killer.attacks[state.act];
  const lead = FILMS[state.film].lead;
  const backdrop = FILMS[state.film].acts[state.act].places.find((p) => p.id === state.place)?.backdrop ?? 'woods';
  const party = state.cast.filter((m) => m.alive);
  const lit = isLit(party);
  const dark = spec.dark && !lit;
  const fighters: Fighter[] = party.map((m) => {
    const s = swingOf(m, dark);
    return {
      m, damage: s.damage, interval: s.interval, armor: carried(m, 'armor'),
      next: carried(m, 'alert') > 0 ? TICK : s.interval,
      taunt: carried(m, 'taunt') > 0,
    };
  });
  const foe: Foe = { hp: spec.hp, damage: spec.damage, interval: spec.interval, next: spec.interval, armor: spec.armor, blind: 0, burn: 0, weak: 0 };
  const fallen: string[] = [];
  const spent = new Set<string>();
  let t = 0;

  const living = () => fighters.filter((x) => x.m.alive);
  const aim = (): Fighter => {
    const pool = living().filter((x) => x.taunt).length ? living().filter((x) => x.taunt) : living();
    let best = pool[0];
    for (const x of pool) if (x.m.hp <= best.m.hp) best = x;
    return best;
  };

  events.push({
    t: 'battleStart', at: 0, attack: state.act, finale: spec.finale, dark: spec.dark, lit, backdrop,
    killer: { id: killer.id, hp: spec.hp, maxHp: spec.hp, interval: spec.interval, next: foe.next, armor: spec.armor, damage: spec.damage },
    party: fighters.map((x) => ({
      id: x.m.id, hp: x.m.hp, maxHp: x.m.maxHp, interval: x.interval, next: x.next,
      damage: x.damage, armor: x.armor, loud: x.taunt, items: [...x.m.items],
    })),
    target: aim().m.id,
    lasts: spec.lasts,
  });
  let target = aim().m.id;

  const heal = (m: Member, amount: number) => {
    const gained = Math.min(m.maxHp, m.hp + amount) - m.hp;
    if (gained <= 0) return;
    m.hp += gained;
    events.push({ t: 'healed', at: t, who: m.id, amount: gained, hp: m.hp });
  };

  const run = (x: Fighter, s: Source) => {
    const e = s.hook.effect;
    events.push({ t: 'trigger', at: t, who: x.m.id, source: s.source, effect: e });
    switch (e.kind) {
      case 'blindKiller': foe.blind += e.swings; break;
      case 'stunKiller':
        foe.next = Math.max(foe.next, t) + e.ms;
        events.push({ t: 'stunned', at: t, next: foe.next });
        break;
      case 'burnKiller':
        foe.burn += e.amount;
        break;
      case 'heal': heal(x.m, e.amount); break;
      case 'healParty': for (const y of living()) heal(y.m, e.amount); break;
      case 'healAlly': {
        const hurt = living().filter((y) => y.m.hp < y.m.maxHp).sort((a, b) => a.m.hp / a.m.maxHp - b.m.hp / b.m.maxHp);
        const to = hurt.find((y) => y !== x) ?? hurt[0];
        if (to) heal(to.m, e.amount);
        break;
      }
      case 'damageKiller':
        foe.hp = Math.max(0, foe.hp - e.amount);
        events.push({ t: 'blast', at: t, who: x.m.id, amount: e.amount, killerHp: foe.hp });
        break;
      case 'weakenKiller': foe.weak += e.amount; break;
      default: break;
    }
  };

  const reaim = () => {
    if (!living().length) return;
    const next = aim().m.id;
    if (next !== target) {
      target = next;
      events.push({ t: 'aim', at: t, target });
    }
  };

  for (const x of fighters) for (const s of sourcesOf(x.m)) if (s.hook.on === 'battleStart') run(x, s);
  reaim();

  let outcome: 'fled' | 'killed' | 'dawn' | 'lost' | null = null;
  const dead = () => foe.hp <= 0;

  for (t = TICK; t <= spec.lasts && !outcome && !dead(); t += TICK) {
    if (t % 1000 === 0 && foe.burn > 0) {
      foe.hp = Math.max(0, foe.hp - foe.burn);
      events.push({ t: 'burn', at: t, amount: foe.burn, killerHp: foe.hp });
      foe.burn -= 1;
      if (dead()) break;
    }

    for (const x of living()) {
      if (x.next > t) continue;
      const amount = Math.max(1, x.damage - foe.armor);
      foe.hp = Math.max(0, foe.hp - amount);
      x.next = t + x.interval;
      events.push({ t: 'strike', at: t, who: x.m.id, amount, killerHp: foe.hp, next: x.next });
      if (dead()) break;
      for (const s of sourcesOf(x.m)) if (s.hook.on === 'hit') run(x, s);
      if (dead()) break;
    }
    if (dead()) break;

    if (foe.next > t) continue;
    const victim = aim();
    foe.next = t + foe.interval;
    if (foe.blind > 0) {
      foe.blind -= 1;
      events.push({ t: 'miss', at: t, target: victim.m.id, next: foe.next });
      continue;
    }
    const amount = Math.max(0, foe.damage - foe.weak - victim.armor);
    victim.m.hp = Math.max(0, victim.m.hp - amount);
    events.push({ t: 'slash', at: t, target: victim.m.id, amount, hp: victim.m.hp, next: foe.next });

    if (victim.m.hp <= 0) {
      victim.m.alive = false;
      victim.m.items = [];
      fallen.push(victim.m.id);
      events.push({ t: 'down', at: t, who: victim.m.id });
      if (victim.m.id === lead || !living().length) outcome = 'lost';
      else reaim();
      continue;
    }

    for (const s of sourcesOf(victim.m)) if (s.hook.on === 'hurt') run(victim, s);
    if (dead()) break;

    if (victim.m.hp * 2 <= victim.m.maxHp) {
      const s = sourcesOf(victim.m).find((y) => y.hook.on === 'lowHealth' && !spent.has(`${victim.m.id}:${y.source}`));
      if (s) {
        run(victim, s);
        if (s.item && s.hook.consume) victim.m.items.splice(victim.m.items.indexOf(s.source), 1);
        else spent.add(`${victim.m.id}:${s.source}`);
      }
    }
    reaim();
  }

  if (!outcome) outcome = dead() ? (spec.finale ? 'killed' : 'fled') : spec.finale ? 'dawn' : 'fled';
  if (outcome === 'lost') state.outcome = 'lost';
  else if (spec.finale) state.outcome = 'won';
  events.push({ t: 'battleEnd', at: Math.min(t, spec.lasts), outcome, fallen });
}
