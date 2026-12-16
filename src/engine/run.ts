import { CAST } from '../data/cast';
import { FILMS } from '../data/films';
import { ITEMS } from '../data/items';
import { KILLERS } from '../data/killers';
import { SKILLS } from '../data/skills';
import { fight, sourcesOf } from './battle';
import { Rng } from './rng';
import type { ActDef, Command, Draw, Effect, FilmDef, GameEvent, Member, Offer, PlaceDef, Preview, RunState, SpotDef, Tag } from './types';

export function film(state: RunState): FilmDef {
  return FILMS[state.film];
}

export function act(state: RunState): ActDef {
  return film(state).acts[Math.min(state.act, film(state).acts.length - 1)];
}

export function place(state: RunState, id = state.place): PlaceDef {
  return act(state).places.find((p) => p.id === id)!;
}

export function spotDef(state: RunState, id: string): SpotDef | undefined {
  for (const p of act(state).places) for (const s of p.spots) if (s.id === id) return s;
  return undefined;
}

export function newMember(characterId: string): Member {
  const c = CAST[characterId];
  return { id: c.id, hp: c.hp, maxHp: c.hp, items: [], skills: [c.skill], alive: true };
}

export function drawPool(d: Draw): string[] {
  return Object.values(ITEMS).filter((i) => i.tier === d.tier && i.tags.some((g) => d.tags.includes(g))).map((i) => i.id);
}

/** Skills a pick can offer: everything that isn't someone's own. */
export function skillPool(): string[] {
  const own = new Set(Object.values(CAST).map((c) => c.skill));
  return Object.keys(SKILLS).filter((s) => !own.has(s));
}

function choose<T>(rng: Rng, from: T[], n: number): T[] {
  const left = [...from];
  const out: T[] = [];
  while (out.length < n && left.length) out.push(left.splice(Math.floor(rng.next() * left.length), 1)[0]);
  return out;
}

export function newRun(filmId: string, seed: number): RunState {
  const f = FILMS[filmId];
  const rng = new Rng(seed | 0);
  const friends = choose(rng, f.friends, f.friends.length);
  const spots: RunState['spots'] = {};
  for (const a of f.acts) {
    for (const p of a.places) {
      for (const s of p.spots) {
        spots[s.id] = { done: s.kind === 'item', gone: false, floor: s.kind === 'item' ? [s.item] : [] };
        if (s.kind === 'friend') spots[s.id].character = friends.shift();
        if (s.kind === 'pick') {
          const o = s.offers;
          spots[s.id].offers = 'fixed' in o ? o.fixed
            : 'items' in o ? choose(rng, drawPool(o.items), o.count).map((item): Offer => ({ item }))
            : choose(rng, skillPool(), o.skills).map((skill): Offer => ({ skill }));
        }
      }
    }
  }
  return {
    film: filmId,
    rng: rng.state,
    time: f.runtime,
    act: 0,
    place: f.acts[0].start,
    cast: [newMember(f.lead)],
    spots,
    outcome: 'playing',
  };
}

export function member(state: RunState, id: string): Member | undefined {
  return state.cast.find((m) => m.id === id && m.alive);
}

export function isLive(state: RunState, s: SpotDef): boolean {
  const st = state.spots[s.id];
  return !st.gone && (st.floor.length > 0 || !st.done);
}

/** Prep effects from every skill in the cast: everyone moves together, so they help everyone. */
function prepEffects(state: RunState): Effect[] {
  const out: Effect[] = [];
  for (const m of state.cast) {
    if (!m.alive) continue;
    for (const sk of m.skills) for (const h of SKILLS[sk].hooks) if (h.on === 'prep') out.push(h.effect);
  }
  return out;
}

function cut(state: RunState, action: 'search' | 'travel' | 'recruit', base: number): number {
  let c = base;
  for (const e of prepEffects(state)) if (e.kind === 'cheaper' && e.action === action) c -= e.amount;
  return Math.max(1, c);
}

export function searchDraws(state: RunState): number {
  let n = 1;
  for (const e of prepEffects(state)) if (e.kind === 'searchDraws') n += e.amount;
  return n;
}

export function travelCost(state: RunState, p: PlaceDef): number {
  return cut(state, 'travel', p.travel);
}

export function hasRoom(state: RunState, m: Member): boolean {
  return m.items.length < film(state).slots;
}

export function clock(minutes: number): string {
  const m = Math.max(0, minutes);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

export function friendAt(state: RunState, s: SpotDef): string {
  return state.spots[s.id].character ?? '';
}

export function offersAt(state: RunState, s: SpotDef): Offer[] {
  return state.spots[s.id].offers ?? [];
}

export interface Leads { tags: Tag[]; friend: boolean; skill: boolean }

/** What a place most likely holds, from what is still there: the hint shown before travelling. */
export function placeLeads(state: RunState, p: PlaceDef): Leads {
  const odds = new Map<Tag, number>();
  const add = (tags: Tag[], w: number) => { for (const g of tags) odds.set(g, (odds.get(g) ?? 0) + w / tags.length); };
  let friend = false;
  let skill = false;
  for (const s of p.spots) {
    if (!isLive(state, s)) continue;
    const st = state.spots[s.id];
    for (const i of st.floor) add(ITEMS[i].tags, 2);
    if (st.done) continue;
    if (s.kind === 'friend') friend = true;
    if (s.kind === 'search') {
      const total = s.loot.reduce((n, l) => n + l.weight, 0);
      for (const l of s.loot) {
        if (typeof l.item === 'string') add(ITEMS[l.item].tags, (2 * l.weight) / total);
        else if (l.item) add(l.item.tags, (2 * l.weight) / total);
      }
    }
    if (s.kind === 'pick') {
      for (const o of offersAt(state, s)) {
        if ('skill' in o) skill = true;
        else add(ITEMS[o.item].tags, 2 / 3);
      }
    }
  }
  const tags = [...odds.entries()].sort((x, y) => y[1] - x[1]).slice(0, 2).map(([g]) => g);
  return { tags, friend, skill };
}

export function spotLabel(state: RunState, s: SpotDef): string {
  return s.kind === 'friend' ? CAST[friendAt(state, s)].name : s.name;
}

function leavesText(state: RunState, s: SpotDef): string {
  return s.leaves!.text.replace('{name}', s.kind === 'friend' ? CAST[friendAt(state, s)].name : s.name);
}

const lower = (s: string) => s.toLowerCase();

interface Plan { label: string; cost: number }

function needsHands(state: RunState, m: Member, drop: number | undefined): string | null {
  if (hasRoom(state, m)) return null;
  if (drop === undefined || !m.items[drop]) return 'HANDS_FULL';
  return null;
}

function plan(state: RunState, cmd: Command): Plan | string {
  const f = film(state);
  const c = f.costs;
  switch (cmd.t) {
    case 'wait':
      return { label: 'Wait for him', cost: state.time - f.marks[state.act] };
    case 'travel': {
      if (cmd.to === state.place) return 'You are already here.';
      const p = act(state).places.find((x) => x.id === cmd.to);
      if (!p) return "Can't get there.";
      return { label: `Go to ${p.name}`, cost: travelCost(state, p) };
    }
    default:
      break;
  }
  const m = member(state, cmd.who);
  if (!m) return 'They are gone.';
  const name = CAST[m.id].name;
  switch (cmd.t) {
    case 'interact': {
      const s = place(state).spots.find((x) => x.id === cmd.spot);
      if (!s || !isLive(state, s)) return 'Nothing left there.';
      const st = state.spots[s.id];
      if (st.floor.length) {
        const full = needsHands(state, m, cmd.drop);
        if (full) return full;
        const drop = cmd.drop !== undefined && !hasRoom(state, m) ? `, leaving the ${lower(ITEMS[m.items[cmd.drop]].name)}` : '';
        return { label: `${name} takes the ${lower(ITEMS[st.floor[0]].name)}${drop}`, cost: c.take };
      }
      switch (s.kind) {
        case 'search':
          return { label: `Search the ${lower(s.name)}`, cost: cut(state, 'search', c.search) };
        case 'friend':
          return { label: `Talk ${CAST[friendAt(state, s)].name} into sticking together`, cost: cut(state, 'recruit', c.recruit) };
        case 'pick': {
          const o = cmd.option === undefined ? undefined : offersAt(state, s)[cmd.option];
          if (!o) return 'PICK';
          if ('skill' in o) {
            if (m.skills.includes(o.skill)) return `${name} already knows that.`;
            if (m.skills.length >= f.skillCap) return `${name} can't learn any more.`;
            return { label: `${name} learns ${SKILLS[o.skill].name}`, cost: c.pick };
          }
          const full = needsHands(state, m, cmd.drop);
          if (full) return full;
          const drop = cmd.drop !== undefined && !hasRoom(state, m) ? `, leaving the ${lower(ITEMS[m.items[cmd.drop]].name)}` : '';
          return { label: `${name} takes the ${lower(ITEMS[o.item].name)}${drop}`, cost: c.pick };
        }
        default:
          return 'Nothing left there.';
      }
    }
    case 'hand': {
      const item = m.items[cmd.slot];
      const to = member(state, cmd.to);
      if (!item || !to || to.id === m.id) return 'Nothing to hand over.';
      if (!hasRoom(state, to) && (cmd.swap === undefined || !to.items[cmd.swap])) return 'HANDS_FULL';
      return { label: `Hand it to ${CAST[to.id].name}`, cost: 0 };
    }
    case 'use': {
      const item = m.items[cmd.slot];
      if (!item) return 'Nothing there.';
      const uses = ITEMS[item].hooks.filter((h) => h.on === 'use');
      if (!uses.length) return "That can't be used.";
      const all = uses.some((h) => h.effect.kind === 'healParty');
      if (all ? state.cast.every((x) => !x.alive || x.hp >= x.maxHp) : m.hp >= m.maxHp) return all ? "Nobody's hurt." : `${name} isn't hurt.`;
      return { label: `${name} uses the ${lower(ITEMS[item].name)}`, cost: c.use };
    }
  }
}

/** Live spots this act that would be gone once the counter reaches `after`. */
function leaving(state: RunState, after: number, except?: string): SpotDef[] {
  const out: SpotDef[] = [];
  for (const p of act(state).places) {
    for (const s of p.spots) {
      if (!s.leaves || s.id === except || !isLive(state, s)) continue;
      if (state.time > s.leaves.at && after <= s.leaves.at) out.push(s);
    }
  }
  return out;
}

export function preview(state: RunState, cmd: Command): Preview {
  if (state.outcome !== 'playing') return { ok: false, reason: 'The film is over.' };
  const p = plan(state, cmd);
  if (p === 'HANDS_FULL') return { ok: false, reason: 'Hands full.', full: true };
  if (p === 'PICK') return { ok: false, reason: 'Pick one.' };
  if (typeof p === 'string') return { ok: false, reason: p };
  if (p.cost > state.time) return { ok: false, reason: 'The tape runs out first.' };
  const after = state.time - p.cost;
  const mark = film(state).marks[state.act];
  const except = cmd.t === 'interact' ? cmd.spot : undefined;
  return {
    ok: true,
    ...p,
    timeBefore: state.time,
    timeAfter: after,
    attackAfter: mark !== undefined && after <= mark,
    loses: leaving(state, after, except).map((s) => spotLabel(state, s)),
  };
}

/** Who he'll go for first, given the cast as it stands. */
export function aimAt(state: RunState): string {
  const alive = state.cast.filter((m) => m.alive);
  const taunts = alive.filter((m) => sourcesOf(m).some((x) => x.hook.on === 'carried' && x.hook.effect.kind === 'taunt'));
  const pool = taunts.length ? taunts : alive;
  let t = pool[0];
  for (const m of pool) if (m.hp <= t.hp) t = m;
  return t.id;
}

function clone(state: RunState): RunState {
  return JSON.parse(JSON.stringify(state)) as RunState;
}

/** A find goes to the finder, else whoever has a free hand, else it stays at the spot. */
function stow(state: RunState, finder: Member, item: string, spot: string): string | null {
  const to = hasRoom(state, finder) ? finder : state.cast.find((m) => m.alive && hasRoom(state, m));
  if (to) {
    to.items.push(item);
    return to.id;
  }
  state.spots[spot].floor.push(item);
  return null;
}

function give(state: RunState, m: Member, item: string, drop: number | undefined, spot: string): string | null {
  let dropped: string | null = null;
  if (!hasRoom(state, m) && drop !== undefined) {
    [dropped] = m.items.splice(drop, 1);
    state.spots[spot].floor.push(dropped);
  }
  m.items.push(item);
  return dropped;
}

export function apply(input: RunState, cmd: Command): { state: RunState; events: GameEvent[] } {
  const pv = preview(input, cmd);
  if (!pv.ok) return { state: input, events: [] };
  const state = clone(input);
  const f = film(state);
  const rng = new Rng(state.rng);
  const events: GameEvent[] = [];

  switch (cmd.t) {
    case 'travel':
      state.place = cmd.to;
      events.push({ t: 'traveled', to: cmd.to });
      break;
    case 'interact': {
      const m = member(state, cmd.who)!;
      const s = spotDef(state, cmd.spot)!;
      const st = state.spots[s.id];
      if (st.floor.length) {
        const item = st.floor.shift()!;
        const dropped = give(state, m, item, cmd.drop, s.id);
        events.push({ t: 'took', who: m.id, spot: s.id, item, dropped });
      } else if (s.kind === 'search') {
        st.done = true;
        let best: string | null = null;
        for (let i = 0; i < searchDraws(state); i++) {
          const entry = rng.weighted(s.loot).item;
          const drawn = entry === null || typeof entry === 'string' ? entry : choose(rng, drawPool(entry), 1)[0] ?? null;
          if (drawn && (!best || ITEMS[drawn].tier > ITEMS[best].tier)) best = drawn;
        }
        const to = best ? stow(state, m, best, s.id) : null;
        events.push({ t: 'searched', who: m.id, spot: s.id, item: best, to });
      } else if (s.kind === 'friend') {
        st.done = true;
        const friend = friendAt(state, s);
        state.cast.push(newMember(friend));
        events.push({ t: 'recruited', friend });
      } else if (s.kind === 'pick') {
        st.done = true;
        const o = offersAt(state, s)[cmd.option!];
        if ('skill' in o) {
          m.skills.push(o.skill);
          events.push({ t: 'learned', who: m.id, skill: o.skill });
        } else {
          const dropped = give(state, m, o.item, cmd.drop, s.id);
          events.push({ t: 'took', who: m.id, spot: s.id, item: o.item, dropped });
        }
      }
      break;
    }
    case 'hand': {
      const m = member(state, cmd.who)!;
      const to = member(state, cmd.to)!;
      const [item] = m.items.splice(cmd.slot, 1);
      let back: string | null = null;
      if (!hasRoom(state, to)) {
        [back] = to.items.splice(cmd.swap!, 1);
        m.items.push(back);
      }
      to.items.push(item);
      events.push({ t: 'handed', who: m.id, to: to.id, item, back });
      break;
    }
    case 'use': {
      const m = member(state, cmd.who)!;
      const item = m.items[cmd.slot];
      const before = m.hp;
      for (const h of ITEMS[item].hooks) {
        if (h.on !== 'use') continue;
        const e = h.effect;
        if (e.kind === 'heal') m.hp = Math.min(m.maxHp, m.hp + e.amount);
        if (e.kind === 'healParty') for (const x of state.cast) if (x.alive) x.hp = Math.min(x.maxHp, x.hp + e.amount);
      }
      if (ITEMS[item].hooks.some((h) => h.on === 'use' && h.consume)) m.items.splice(cmd.slot, 1);
      events.push({ t: 'used', who: m.id, item, healed: m.hp - before });
      break;
    }
    case 'wait':
      break;
  }

  if (pv.cost > 0) {
    for (const s of leaving(state, pv.timeAfter)) {
      state.spots[s.id].gone = true;
      events.push({ t: 'left', spot: s.id, text: leavesText(state, s) });
    }
    state.time = pv.timeAfter;
    events.push({ t: 'spent', before: pv.timeBefore, after: pv.timeAfter });
  }

  while (state.outcome === 'playing' && state.act < f.marks.length && state.time <= f.marks[state.act]) {
    fight(state, KILLERS[f.killer], events);
    if (state.outcome !== 'playing') break;
    state.act += 1;
    state.place = act(state).start;
    events.push({ t: 'actBreak', act: state.act });
  }

  state.rng = rng.state;
  return { state, events };
}
