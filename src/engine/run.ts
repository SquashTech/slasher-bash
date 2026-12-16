import { CAST } from '../data/cast';
import { FILMS } from '../data/films';
import { ITEMS } from '../data/items';
import { KILLERS } from '../data/killers';
import { fight } from './battle';
import { Rng } from './rng';
import type { Command, Destination, FilmDef, GameEvent, Member, PlacedDef, Pos, Preview, RunState, TileKind } from './types';

export function film(state: RunState): FilmDef {
  return FILMS[state.film];
}

export function newMember(characterId: string, pos: Pos): Member {
  const c = CAST[characterId];
  return { id: c.id, hp: c.hp, maxHp: c.hp, damage: c.damage, carry: c.carry, pos: { ...pos }, items: [], alive: true };
}

export function newRun(filmId: string, seed: number): RunState {
  const f = FILMS[filmId];
  const objects: RunState['objects'] = {};
  for (const o of f.objects) {
    objects[o.id] = {
      id: o.id,
      pullsLeft: o.kind === 'container' ? o.pulls : 0,
      floor: o.kind === 'item' ? [o.item] : [],
      recruited: false,
    };
  }
  return {
    film: filmId,
    rng: seed | 0,
    time: f.runtime,
    attack: 0,
    cast: [newMember(f.lead, f.start)],
    pack: [],
    packLimit: f.packLimit,
    objects,
    outcome: 'playing',
  };
}

export function tileAt(f: FilmDef, p: Pos): TileKind | null {
  const row = f.map[p.y];
  if (!row || p.x < 0 || p.x >= row.length) return null;
  return f.legend[row[p.x]] ?? null;
}

export function placedAt(state: RunState, p: Pos): PlacedDef | null {
  for (const o of film(state).objects) {
    if (o.at.x !== p.x || o.at.y !== p.y) continue;
    if (o.kind === 'friend' && state.objects[o.id].recruited) continue;
    return o;
  }
  return null;
}

/** Whether an object still offers an action. */
export function isLive(state: RunState, o: PlacedDef): boolean {
  const s = state.objects[o.id];
  if (o.kind === 'friend') return !s.recruited;
  return s.floor.length > 0 || s.pullsLeft > 0;
}

function walkable(state: RunState, p: Pos): boolean {
  const t = tileAt(film(state), p);
  if (t !== 'grass' && t !== 'dirt' && t !== 'floor') return false;
  return placedAt(state, p) === null;
}

function occupiedByCast(state: RunState, p: Pos, except: string): boolean {
  return state.cast.some((m) => m.alive && m.id !== except && m.pos.x === p.x && m.pos.y === p.y);
}

const DIRS: Pos[] = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];

/** Shortest walk from `from` to any tile accepted by `goal`, not counting `from`. Null when unreachable. */
export function findPath(state: RunState, who: string, from: Pos, goal: (p: Pos) => boolean): Pos[] | null {
  const key = (p: Pos) => p.y * 100 + p.x;
  if (goal(from)) return [];
  const prev = new Map<number, Pos | null>([[key(from), null]]);
  const queue: Pos[] = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const d of DIRS) {
      const n = { x: cur.x + d.x, y: cur.y + d.y };
      if (prev.has(key(n)) || !walkable(state, n)) continue;
      prev.set(key(n), cur);
      if (goal(n) && !occupiedByCast(state, n, who)) {
        const path: Pos[] = [];
        let p: Pos | null = n;
        while (p && key(p) !== key(from)) {
          path.unshift(p);
          p = prev.get(key(p)) ?? null;
        }
        return path;
      }
      queue.push(n);
    }
  }
  return null;
}

function adjacent(a: Pos, b: Pos): boolean {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
}

export function member(state: RunState, id: string): Member | undefined {
  return state.cast.find((m) => m.id === id && m.alive);
}

export function weightOf(items: string[]): number {
  return items.reduce((s, id) => s + ITEMS[id].weight, 0);
}

export function canHold(state: RunState, m: Member, item: string): boolean {
  return m.items.length < film(state).slotCap && weightOf(m.items) + ITEMS[item].weight <= m.carry;
}

export function packFits(state: RunState, item: string): boolean {
  return weightOf(state.pack) + ITEMS[item].weight <= state.packLimit;
}

export function clock(minutes: number): string {
  const m = Math.max(0, minutes);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

interface Plan { label: string; cost: number; path: Pos[]; end: Pos | null }

function plan(state: RunState, cmd: Command): Plan | string {
  const f = film(state);
  const c = f.costs;
  if (cmd.t === 'wait') {
    const mark = f.marks[state.attack];
    return { label: 'Wait for him', cost: state.time - mark, path: [], end: null };
  }
  const m = member(state, cmd.who);
  if (!m) return 'They are gone.';
  switch (cmd.t) {
    case 'move': {
      if (!walkable(state, cmd.to)) return "Can't stand there.";
      const path = findPath(state, m.id, m.pos, (p) => p.x === cmd.to.x && p.y === cmd.to.y);
      if (!path) return "Can't get there.";
      if (!path.length) return 'Already there.';
      return { label: 'Walk', cost: path.length * c.walk, path, end: cmd.to };
    }
    case 'interact': {
      const o = f.objects.find((x) => x.id === cmd.object);
      if (!o || !isLive(state, o)) return 'Nothing left there.';
      const path = findPath(state, m.id, m.pos, (p) => adjacent(p, o.at));
      if (!path) return "Can't reach it.";
      const walk = path.length * c.walk;
      const end = path.length ? path[path.length - 1] : null;
      const s = state.objects[o.id];
      if (o.kind === 'friend') return { label: `Talk ${CAST[o.character].name} into sticking together`, cost: walk + c.recruit, path, end };
      if (s.floor.length) return { label: `Take the ${ITEMS[s.floor[0]].name.toLowerCase()}`, cost: walk + c.take, path, end };
      return { label: `Search the ${o.kind === 'container' ? o.name.toLowerCase() : 'spot'}`, cost: walk + c.search, path, end };
    }
    case 'send': {
      const item = m.items[cmd.slot];
      if (!item) return 'Nothing there.';
      if (!packFits(state, item)) return 'The Pack is too full.';
      return { label: `Put the ${ITEMS[item].name.toLowerCase()} in the Pack`, cost: 0, path: [], end: null };
    }
    case 'retrieve': {
      const item = state.pack[cmd.index];
      if (!item) return 'Nothing there.';
      if (!canHold(state, m, item)) return `${CAST[m.id].name} can't carry that.`;
      return { label: `Take the ${ITEMS[item].name.toLowerCase()} out`, cost: c.retrieve, path: [], end: null };
    }
    case 'use': {
      const item = state.pack[cmd.index];
      if (!item) return 'Nothing there.';
      if (!ITEMS[item].hooks.some((h) => h.on === 'use')) return "That can't be used.";
      if (m.hp >= m.maxHp) return `${CAST[m.id].name} isn't hurt.`;
      return { label: `${CAST[m.id].name} uses the ${ITEMS[item].name.toLowerCase()}`, cost: c.use, path: [], end: null };
    }
    case 'hand': {
      const item = m.items[cmd.slot];
      const to = member(state, cmd.to);
      if (!item || !to) return 'Nothing there.';
      if (!adjacent(m.pos, to.pos)) return 'Stand next to them first.';
      if (!canHold(state, to, item)) return `${CAST[to.id].name} can't carry that.`;
      return { label: `Hand it to ${CAST[to.id].name}`, cost: 0, path: [], end: null };
    }
  }
}

export function preview(state: RunState, cmd: Command): Preview {
  if (state.outcome !== 'playing') return { ok: false, reason: 'The film is over.' };
  const p = plan(state, cmd);
  if (typeof p === 'string') return { ok: false, reason: p };
  if (p.cost > state.time) return { ok: false, reason: 'The tape runs out first.' };
  const after = state.time - p.cost;
  const mark = film(state).marks[state.attack];
  return { ok: true, ...p, timeBefore: state.time, timeAfter: after, attackAfter: mark !== undefined && after <= mark };
}

function clone(state: RunState): RunState {
  return JSON.parse(JSON.stringify(state)) as RunState;
}

/** Gives a found item to its finder: their hands, else the Pack, else it stays where it was found. */
function stow(state: RunState, m: Member, item: string, events: GameEvent[]): Destination {
  const pickup = ITEMS[item].hooks.filter((h) => h.on === 'pickup');
  if (pickup.length) {
    for (const h of pickup) {
      if (h.effect.kind === 'gainCarry') m.carry += h.effect.amount;
      if (h.effect.kind === 'gainPack') state.packLimit += h.effect.amount;
      events.push({ t: 'grew', who: m.id, item, effect: h.effect });
    }
    return 'hands';
  }
  if (canHold(state, m, item)) {
    m.items.push(item);
    return 'hands';
  }
  if (packFits(state, item)) {
    state.pack.push(item);
    return 'pack';
  }
  return 'floor';
}

function heal(m: Member, amount: number): number {
  const before = m.hp;
  m.hp = Math.min(m.maxHp, m.hp + amount);
  return m.hp - before;
}

export function apply(input: RunState, cmd: Command): { state: RunState; events: GameEvent[] } {
  const pv = preview(input, cmd);
  if (!pv.ok) return { state: input, events: [] };
  const state = clone(input);
  const f = film(state);
  const rng = new Rng(state.rng);
  const events: GameEvent[] = [];
  const m = cmd.t === 'wait' ? undefined : member(state, cmd.who)!;

  if (m && pv.path.length) {
    m.pos = { ...pv.path[pv.path.length - 1] };
    events.push({ t: 'moved', who: m.id, path: pv.path });
  }

  switch (cmd.t) {
    case 'interact': {
      const o = f.objects.find((x) => x.id === cmd.object)!;
      const s = state.objects[o.id];
      if (o.kind === 'friend') {
        s.recruited = true;
        state.cast.push(newMember(o.character, o.at));
        events.push({ t: 'recruited', who: m!.id, friend: o.character });
      } else if (s.floor.length) {
        const item = s.floor.shift()!;
        const to = stow(state, m!, item, events);
        if (to === 'floor') s.floor.unshift(item);
        events.push({ t: 'took', who: m!.id, object: o.id, item, to });
      } else if (o.kind === 'container') {
        s.pullsLeft -= 1;
        let best: string | null = null;
        for (let i = 0; i < CAST[m!.id].searchDraws; i++) {
          const drawn = rng.weighted(o.loot).item;
          if (drawn && (!best || ITEMS[drawn].value > ITEMS[best].value)) best = drawn;
        }
        let to: Destination | null = null;
        if (best) {
          to = stow(state, m!, best, events);
          if (to === 'floor') s.floor.push(best);
        }
        events.push({ t: 'searched', who: m!.id, object: o.id, item: best, to });
      }
      break;
    }
    case 'send': {
      const [item] = m!.items.splice(cmd.slot, 1);
      state.pack.push(item);
      events.push({ t: 'sent', who: m!.id, item });
      break;
    }
    case 'retrieve': {
      const [item] = state.pack.splice(cmd.index, 1);
      m!.items.push(item);
      events.push({ t: 'retrieved', who: m!.id, item });
      break;
    }
    case 'use': {
      const [item] = state.pack.splice(cmd.index, 1);
      for (const h of ITEMS[item].hooks) {
        if (h.on === 'use' && h.effect.kind === 'heal') heal(m!, h.effect.amount);
      }
      events.push({ t: 'used', who: m!.id, item });
      break;
    }
    case 'hand': {
      const [item] = m!.items.splice(cmd.slot, 1);
      member(state, cmd.to)!.items.push(item);
      events.push({ t: 'handed', who: m!.id, to: cmd.to, item });
      break;
    }
    default:
      break;
  }

  if (pv.cost > 0) {
    state.time = pv.timeAfter;
    events.push({ t: 'spent', before: pv.timeBefore, after: pv.timeAfter });
  }

  while (state.outcome === 'playing' && state.attack < f.marks.length && state.time <= f.marks[state.attack]) {
    fight(state, KILLERS[f.killer], rng, events);
    state.attack += 1;
  }

  state.rng = rng.state;
  return { state, events };
}

export { heal };
