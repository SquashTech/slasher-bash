import { CAST } from '../data/cast';
import { FILMS } from '../data/films';
import { CARDS } from '../data/items';
import { KILLERS } from '../data/killers';
import { SKILLS } from '../data/skills';
import { aim, checkPlays, endFight, resolveRound, startFight } from './battle';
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
  return { id: c.id, hp: c.hp, maxHp: c.hp, skills: [c.skill], alive: true };
}

export function drawPool(d: Draw): string[] {
  return Object.values(CARDS).filter((c) => c.tier === d.tier && c.tags.some((g) => d.tags.includes(g))).map((c) => c.id);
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
        spots[s.id] = { done: false, gone: false };
        if (s.kind === 'friend') spots[s.id].character = friends.shift();
        if (s.kind === 'pick') {
          const o = s.offers;
          const cards = (d: Draw, n: number) => choose(rng, drawPool(d), n).map((card): Offer => ({ card }));
          spots[s.id].offers = 'fixed' in o ? o.fixed
            : 'cards' in o ? cards(o.cards, o.count)
            : [...cards(o.mixed, o.count), ...choose(rng, skillPool(), o.skills).map((skill): Offer => ({ skill }))];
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
    deck: [...f.deck],
    killerHp: KILLERS[f.killer].hp,
    traps: [],
    dawnSooner: 0,
    spots,
    fight: null,
    outcome: 'playing',
  };
}

export function member(state: RunState, id: string): Member | undefined {
  return state.cast.find((m) => m.id === id && m.alive);
}

export function friends(state: RunState): Member[] {
  return state.cast.filter((m) => m.alive && m.id !== film(state).lead);
}

export function isLive(state: RunState, s: SpotDef): boolean {
  const st = state.spots[s.id];
  return !st.gone && !st.done;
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
    if (s.kind === 'item') add(CARDS[s.item].tags, 2);
    if (s.kind === 'friend') friend = true;
    if (s.kind === 'search') {
      const total = s.loot.reduce((n, l) => n + l.weight, 0);
      for (const l of s.loot) {
        if (typeof l.item === 'string') add(CARDS[l.item].tags, (2 * l.weight) / total);
        else if (l.item) add(l.item.tags, (2 * l.weight) / total);
      }
    }
    if (s.kind === 'pick') {
      for (const o of offersAt(state, s)) {
        if ('skill' in o) skill = true;
        else add(CARDS[o.card].tags, 2 / 3);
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

/** Why a friend can't learn this skill, or null. */
export function cantLearn(state: RunState, who: string, skill: string): string | null {
  const m = member(state, who);
  if (!m || m.id === film(state).lead) return 'Only a friend can learn that.';
  if (m.skills.includes(skill)) return `${CAST[m.id].name} already knows that.`;
  if (m.skills.length >= film(state).skillCap) return `${CAST[m.id].name} can't learn any more.`;
  return null;
}

function healUse(card: string): Effect | undefined {
  return CARDS[card].hooks.find((h) => h.on === 'use')?.effect;
}

function plan(state: RunState, cmd: Command): Plan | string {
  const f = film(state);
  const c = f.costs;
  if (cmd.t === 'commit') return 'There is no fight.';
  switch (cmd.t) {
    case 'wait':
      return { label: 'Wait for him', cost: state.time - f.marks[state.act] };
    case 'travel': {
      if (cmd.to === state.place) return 'You are already here.';
      const p = act(state).places.find((x) => x.id === cmd.to);
      if (!p) return "Can't get there.";
      return { label: `Go to ${p.name}`, cost: travelCost(state, p) };
    }
    case 'use': {
      const card = state.deck[cmd.card];
      const e = card && healUse(card);
      if (!e) return "That can't be used now.";
      const hurt = e.kind === 'healAll' ? state.cast.some((m) => m.alive && m.hp < m.maxHp) : (member(state, f.lead)!.hp < member(state, f.lead)!.maxHp);
      if (!hurt) return e.kind === 'healAll' ? "Nobody's hurt." : `${CAST[f.lead].name} isn't hurt.`;
      return { label: `Use the ${lower(CARDS[card].name)}`, cost: c.use };
    }
    case 'interact': {
      const s = place(state).spots.find((x) => x.id === cmd.spot);
      if (!s || !isLive(state, s)) return 'Nothing left there.';
      switch (s.kind) {
        case 'item':
          return { label: `Take the ${lower(CARDS[s.item].name)}`, cost: c.take };
        case 'search':
          return { label: `Search the ${lower(s.name)}`, cost: cut(state, 'search', c.search) };
        case 'friend':
          return { label: `Talk ${CAST[friendAt(state, s)].name} into sticking together`, cost: cut(state, 'recruit', c.recruit) };
        case 'setup':
          return { label: s.verb, cost: c.setup };
        case 'trash': {
          if (cmd.option === undefined) return 'PICK';
          const card = state.deck[cmd.option];
          if (!card) return 'PICK';
          if (state.deck.length <= 5) return 'Keep at least five cards.';
          return { label: `Throw out the ${lower(CARDS[card].name)}`, cost: c.trash };
        }
        case 'pick': {
          const o = cmd.option === undefined ? undefined : offersAt(state, s)[cmd.option];
          if (!o) return 'PICK';
          if ('card' in o) return { label: `Take the ${lower(CARDS[o.card].name)}`, cost: c.pick };
          if (!friends(state).length) return 'Nobody to teach it to yet.';
          if (!cmd.who) return 'WHO';
          const why = cantLearn(state, cmd.who, o.skill);
          if (why) return why;
          return { label: `${CAST[cmd.who].name} learns ${SKILLS[o.skill].name}`, cost: c.pick };
        }
      }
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
  if (state.fight) {
    if (cmd.t !== 'commit') return { ok: false, reason: "He's here." };
    const why = checkPlays(state, cmd.plays);
    if (why) return { ok: false, reason: why };
    return { ok: true, label: 'Commit', cost: 0, timeBefore: state.time, timeAfter: state.time, attackAfter: false, loses: [] };
  }
  const p = plan(state, cmd);
  if (p === 'PICK') return { ok: false, reason: 'Pick one.', pick: true };
  if (p === 'WHO') return { ok: false, reason: 'Who learns it?', who: true };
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
  return aim(state);
}

function clone(state: RunState): RunState {
  return JSON.parse(JSON.stringify(state)) as RunState;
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

  if (cmd.t === 'commit') {
    const end = resolveRound(state, cmd.plays, rng, events);
    if (end) {
      endFight(state, end);
      if (state.outcome === 'playing') {
        state.act += 1;
        state.place = act(state).start;
        events.push({ t: 'actBreak', act: state.act });
      }
    }
    state.rng = rng.state;
    return { state, events };
  }

  switch (cmd.t) {
    case 'travel':
      state.place = cmd.to;
      events.push({ t: 'traveled', to: cmd.to });
      break;
    case 'use': {
      const card = state.deck[cmd.card];
      const e = healUse(card)!;
      let healed = 0;
      if (e.kind === 'healAll') for (const m of state.cast) { if (m.alive) healed += heal(m, e.amount); }
      else if (e.kind === 'heal') healed = heal(member(state, f.lead)!, e.amount);
      if (CARDS[card].once) state.deck.splice(cmd.card, 1);
      events.push({ t: 'used', card, healed });
      break;
    }
    case 'interact': {
      const s = spotDef(state, cmd.spot)!;
      const st = state.spots[s.id];
      st.done = true;
      switch (s.kind) {
        case 'item':
          state.deck.push(s.item);
          events.push({ t: 'took', spot: s.id, card: s.item });
          break;
        case 'search': {
          let best: string | null = null;
          for (let i = 0; i < searchDraws(state); i++) {
            const entry = rng.weighted(s.loot).item;
            const drawn = entry === null || typeof entry === 'string' ? entry : choose(rng, drawPool(entry), 1)[0] ?? null;
            if (drawn && (!best || CARDS[drawn].tier > CARDS[best].tier)) best = drawn;
          }
          if (best) state.deck.push(best);
          events.push({ t: 'searched', spot: s.id, card: best });
          break;
        }
        case 'friend': {
          const friend = friendAt(state, s);
          state.cast.push(newMember(friend));
          events.push({ t: 'recruited', friend });
          break;
        }
        case 'pick': {
          const o = offersAt(state, s)[cmd.option!];
          if ('card' in o) {
            state.deck.push(o.card);
            events.push({ t: 'took', spot: s.id, card: o.card });
          } else {
            member(state, cmd.who!)!.skills.push(o.skill);
            events.push({ t: 'learned', who: cmd.who!, skill: o.skill });
          }
          break;
        }
        case 'setup':
          if ('trap' in s.setup) state.traps.push(...s.setup.trap);
          else state.dawnSooner += s.setup.dawn;
          events.push({ t: 'set', spot: s.id });
          break;
        case 'trash': {
          const [card] = state.deck.splice(cmd.option!, 1);
          events.push({ t: 'trashed', card });
          break;
        }
      }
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

  if (state.act < f.marks.length && state.time <= f.marks[state.act]) startFight(state, rng, events);

  state.rng = rng.state;
  return { state, events };
}
