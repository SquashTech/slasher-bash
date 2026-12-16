import { CAST } from '../data/cast';
import { FILMS } from '../data/films';
import { ITEMS } from '../data/items';
import type { Rng } from './rng';
import type { Effect, GameEvent, Hook, KillerDef, Member, RunState } from './types';

export const ROUND_CAP = 20;

interface Foe { hp: number; damage: number; stun: number; blind: number; burn: number; burnRounds: number }

function hooksOf(m: Member): { item: string | null; hook: Hook }[] {
  const out: { item: string | null; hook: Hook }[] = CAST[m.id].hooks.map((hook) => ({ item: null, hook }));
  for (const item of m.items) for (const hook of ITEMS[item].hooks) out.push({ item, hook });
  return out;
}

function carried(m: Member, kind: 'addDamage' | 'armor'): number {
  let sum = 0;
  for (const { hook } of hooksOf(m)) {
    if (hook.on === 'carried' && hook.effect.kind === kind) sum += hook.effect.amount;
  }
  return sum;
}

function heal(m: Member, amount: number, events: GameEvent[]): void {
  const gained = Math.min(m.maxHp, m.hp + amount) - m.hp;
  if (gained <= 0) return;
  m.hp += gained;
  events.push({ t: 'healed', who: m.id, amount: gained, hp: m.hp });
}

function applyEffect(effect: Effect, m: Member, party: Member[], foe: Foe, events: GameEvent[]): void {
  switch (effect.kind) {
    case 'blindKiller': foe.blind += effect.swings; break;
    case 'stunKiller': foe.stun += effect.rounds; break;
    case 'burnKiller':
      foe.burn = Math.max(foe.burn, effect.amount);
      foe.burnRounds = Math.max(foe.burnRounds, effect.rounds);
      break;
    case 'heal': heal(m, effect.amount, events); break;
    case 'healParty': for (const p of party) heal(p, effect.amount, events); break;
    default: break;
  }
}

/** Resolves one attack in place on `state`, appending its events. The view replays them. */
export function fight(state: RunState, killer: KillerDef, _rng: Rng, events: GameEvent[]): void {
  const spec = killer.attacks[state.attack];
  const lead = FILMS[state.film].lead;
  const party = state.cast.filter((m) => m.alive);
  const foe: Foe = { hp: spec.hp, damage: spec.damage, stun: 0, blind: 0, burn: 0, burnRounds: 0 };
  const fallen: string[] = [];

  events.push({
    t: 'battleStart',
    attack: state.attack,
    finale: spec.finale,
    killer: { id: killer.id, hp: spec.hp, maxHp: spec.hp, damage: spec.damage },
    party: party.map((m) => ({ id: m.id, hp: m.hp, maxHp: m.maxHp })),
  });

  for (const m of party) {
    for (const { item, hook } of hooksOf(m)) {
      if (hook.on !== 'battleStart') continue;
      events.push({ t: 'trigger', who: m.id, item, effect: hook.effect });
      applyEffect(hook.effect, m, party, foe, events);
    }
  }

  const living = () => party.filter((m) => m.alive);
  let outcome: 'fled' | 'killed' | 'dawn' | 'lost' | null = null;

  for (let round = 1; round <= ROUND_CAP && !outcome; round++) {
    events.push({ t: 'round', n: round });

    if (foe.burnRounds > 0) {
      foe.burnRounds -= 1;
      foe.hp = Math.max(0, foe.hp - foe.burn);
      events.push({ t: 'burn', amount: foe.burn, killerHp: foe.hp });
    }

    for (const m of living()) {
      if (foe.hp <= 0) break;
      const amount = m.damage + carried(m, 'addDamage');
      foe.hp = Math.max(0, foe.hp - amount);
      events.push({ t: 'strike', who: m.id, amount, killerHp: foe.hp });
    }
    if (foe.hp <= 0) {
      outcome = spec.finale ? 'killed' : 'fled';
      break;
    }

    if (foe.stun > 0) {
      foe.stun -= 1;
      events.push({ t: 'stunned' });
      continue;
    }

    // He goes for whoever looks weakest; a tie goes to the one who was last to join.
    const targets = living();
    let target = targets[0];
    for (const m of targets) if (m.hp <= target.hp) target = m;

    if (foe.blind > 0) {
      foe.blind -= 1;
      events.push({ t: 'miss', target: target.id });
      continue;
    }

    const amount = Math.max(0, foe.damage - carried(target, 'armor'));
    target.hp = Math.max(0, target.hp - amount);
    events.push({ t: 'slash', target: target.id, amount, hp: target.hp });

    if (target.hp <= 0) {
      target.alive = false;
      target.items = [];
      fallen.push(target.id);
      events.push({ t: 'down', who: target.id });
      if (target.id === lead || living().length === 0) outcome = 'lost';
      continue;
    }

    if (target.hp * 2 <= target.maxHp) {
      const idx = target.items.findIndex((id) => ITEMS[id].hooks.some((h) => h.on === 'lowHealth'));
      if (idx >= 0) {
        const item = target.items[idx];
        const hook = ITEMS[item].hooks.find((h) => h.on === 'lowHealth')!;
        events.push({ t: 'trigger', who: target.id, item, effect: hook.effect });
        applyEffect(hook.effect, target, party, foe, events);
        if (hook.consume) target.items.splice(idx, 1);
      }
    }
  }

  if (!outcome) outcome = spec.finale ? 'dawn' : 'fled';
  if (outcome === 'lost') state.outcome = 'lost';
  else if (spec.finale) state.outcome = 'won';
  events.push({ t: 'battleEnd', outcome, fallen });
}
