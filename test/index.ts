import { strict as assert } from 'assert';
import { CAST } from '../src/data/cast';
import { FILMS } from '../src/data/films';
import { ITEMS } from '../src/data/items';
import { KILLERS } from '../src/data/killers';
import { SKILLS } from '../src/data/skills';
import { swingOf } from '../src/engine/battle';
import { act, apply, drawPool, friendAt, isLive, newRun, offersAt, place, placeLeads, preview, skillPool, spotDef } from '../src/engine/run';
import { Rng } from '../src/engine/rng';
import type { Command, GameEvent, RunState } from '../src/engine/types';

let failed = 0;
function test(name: string, fn: () => void): void {
  try {
    fn();
    console.log(`ok   ${name}`);
  } catch (e) {
    failed += 1;
    console.log(`FAIL ${name}\n     ${(e as Error).message}`);
  }
}

const FILM = 'camp_bloodlake';

test('every film marks one attack per act and ends on a finale at the credits', () => {
  for (const f of Object.values(FILMS)) {
    const k = KILLERS[f.killer];
    assert.equal(f.marks.length, k.attacks.length, f.id);
    assert.equal(f.acts.length, f.marks.length, f.id);
    assert.equal(f.marks[f.marks.length - 1], 0, f.id);
    assert.ok(k.attacks[k.attacks.length - 1].finale, f.id);
  }
});

test('everything a film names exists, and spot ids are unique', () => {
  for (const c of Object.values(CAST)) assert.ok(SKILLS[c.skill], c.id);
  for (const f of Object.values(FILMS)) {
    assert.ok(CAST[f.lead]);
    for (const id of f.friends) assert.ok(CAST[id] && id !== f.lead, id);
    const seats = f.acts.flatMap((a) => a.places.flatMap((p) => p.spots)).filter((s) => s.kind === 'friend').length;
    assert.ok(f.friends.length >= seats, 'enough friends for every friend spot');
    const ids = new Set<string>();
    for (const a of f.acts) {
      assert.ok(a.places.some((p) => p.id === a.start), a.name);
      for (const p of a.places) {
        for (const s of p.spots) {
          assert.ok(!ids.has(s.id), s.id);
          ids.add(s.id);
          if (s.kind === 'item') assert.ok(ITEMS[s.item], s.id);
          if (s.kind === 'search') {
            for (const l of s.loot) {
              if (typeof l.item === 'string') assert.ok(ITEMS[l.item], l.item);
              else if (l.item) assert.ok(drawPool(l.item).length > 0, `${s.id} draws from an empty pool`);
            }
          }
          if (s.kind === 'pick') {
            const o = s.offers;
            if ('fixed' in o) for (const x of o.fixed) assert.ok('skill' in x ? SKILLS[x.skill] : ITEMS[x.item], s.id);
            else if ('items' in o) assert.ok(drawPool(o.items).length >= o.count, `${s.id} has fewer than ${o.count} to offer`);
            else assert.ok(skillPool().length >= o.skills, s.id);
          }
        }
      }
    }
  }
});

test('every act offers half again what its stretch of Time can buy', () => {
  for (const f of Object.values(FILMS)) {
    f.acts.forEach((a, i) => {
      const stretch = (i === 0 ? f.runtime : f.marks[i - 1]) - f.marks[i];
      let total = 0;
      for (const p of a.places) {
        if (p.id !== a.start) total += p.travel;
        for (const s of p.spots) {
          total += s.kind === 'search' ? f.costs.search : s.kind === 'friend' ? f.costs.recruit : s.kind === 'pick' ? f.costs.pick : f.costs.take;
        }
      }
      assert.ok(total >= stretch * 1.5, `${a.name}: ${total} for ${stretch}`);
    });
  }
});

test('going somewhere costs its travel time', () => {
  const s = newRun(FILM, 1);
  const { state } = apply(s, { t: 'travel', to: 'dock' });
  assert.equal(state.place, 'dock');
  assert.equal(state.time, 58);
  assert.equal(s.place, 'cabin', 'apply must not touch its input');
});

test('a skill that bends Time helps the whole cast', () => {
  const s = newRun(FILM, 1);
  s.cast[0].skills.push('shortcut');
  const pv = preview(s, { t: 'travel', to: 'shed' });
  assert.ok(pv.ok && pv.cost === 2);
});

test('full hands ask what to leave, and the left item waits at the spot', () => {
  const s = newRun(FILM, 1);
  s.cast[0].items = ['pocket_knife', 'lighter'];
  const pv = preview(s, { t: 'interact', who: 'nadia', spot: 'stump' });
  assert.ok(!pv.ok && pv.full);
  const { state } = apply(s, { t: 'interact', who: 'nadia', spot: 'stump', drop: 0 });
  assert.deepEqual(state.cast[0].items, ['lighter', 'hatchet']);
  assert.deepEqual(state.spots.stump.floor, ['pocket_knife']);
});

test('picking one offer closes the rest', () => {
  let s = newRun(FILM, 1);
  s = apply(s, { t: 'travel', to: 'office' }).state;
  assert.equal(preview(s, { t: 'interact', who: 'nadia', spot: 'handbook' }).ok, false);
  const third = offersAt(s, spotDef(s, 'handbook')!)[2];
  s = apply(s, { t: 'interact', who: 'nadia', spot: 'handbook', option: 2 }).state;
  assert.ok('skill' in third);
  assert.deepEqual(s.cast[0].skills, ['final_girl', third.skill]);
  assert.equal(isLive(s, place(s).spots.find((x) => x.id === 'handbook')!), false);
});

test('a character learns two skills at most', () => {
  const s = newRun(FILM, 1);
  s.place = 'office';
  s.cast[0].skills.push('shortcut');
  assert.equal(preview(s, { t: 'interact', who: 'nadia', spot: 'handbook', option: 0 }).ok, false);
});

test('a friend who leaves is named in the preview and is gone after', () => {
  let s = newRun(FILM, 1);
  s = apply(s, { t: 'travel', to: 'office' }).state;
  s = apply(s, { t: 'interact', who: 'nadia', spot: 'handbook', option: 0 }).state;
  s = apply(s, { t: 'travel', to: 'dock' }).state;
  const who = CAST[friendAt(s, spotDef(s, 'cabin_friend')!)].name;
  const pv = preview(s, { t: 'travel', to: 'shed' });
  assert.ok(pv.ok && pv.loses.includes(who), JSON.stringify(pv));
  const r = apply(s, { t: 'travel', to: 'shed' });
  assert.ok(r.events.some((e) => e.t === 'left' && e.spot === 'cabin_friend' && e.text.startsWith(who)));
  assert.equal(r.state.spots.cabin_friend.gone, true);
});

test('an attack ends the act and the next act starts somewhere new', () => {
  const s = newRun(FILM, 1);
  const pv = preview(s, { t: 'wait' });
  assert.ok(pv.ok && pv.attackAfter);
  const { state, events } = apply(s, { t: 'wait' });
  assert.ok(events.some((e) => e.t === 'battleStart'));
  if (state.outcome === 'playing') {
    assert.equal(state.act, 1);
    assert.equal(state.place, act(state).start);
  }
});

function battleOf(s: RunState): { state: RunState; events: GameEvent[] } {
  return apply(s, { t: 'wait' });
}

test('battle events run forward in time and replay to the state the engine ends on', () => {
  const s = newRun(FILM, 1);
  s.cast[0].items = ['pocket_knife', 'flashlight'];
  const { state, events } = battleOf(s);
  let last = 0;
  const hp: Record<string, number> = {};
  for (const e of events) {
    if (!('at' in e)) continue;
    assert.ok(e.at >= last, `${e.t} at ${e.at} after ${last}`);
    last = e.at;
    if (e.t === 'battleStart') for (const p of e.party) hp[p.id] = p.hp;
    if (e.t === 'slash') hp[e.target] = e.hp;
    if (e.t === 'healed') hp[e.who] = e.hp;
  }
  assert.equal(hp.nadia, state.cast[0].hp);
});

test('the dark slows everyone unless someone carries a light', () => {
  const m = newRun(FILM, 1).cast[0];
  assert.ok(swingOf(m, true).interval > swingOf(m, false).interval);
  let s = newRun(FILM, 1);
  s = apply(s, { t: 'wait' }).state;
  if (s.outcome !== 'playing') return;
  s.cast[0].items = ['flashlight'];
  const { events } = battleOf(s);
  const start = events.find((e) => e.t === 'battleStart');
  assert.ok(start && start.t === 'battleStart' && start.dark && start.lit);
});

test('a burn deals its number, then one less each second', () => {
  const s = newRun(FILM, 1);
  s.cast[0].items = ['gas_can'];
  const { events } = battleOf(s);
  const burns = events.filter((e) => e.t === 'burn').map((e) => (e.t === 'burn' ? e.amount : 0));
  assert.deepEqual(burns.slice(0, 3), [5, 4, 3]);
});

test('an alert character swings right away', () => {
  const s = newRun(FILM, 1);
  s.cast[0].skills.push('light_sleeper');
  const start = battleOf(s).events.find((e) => e.t === 'battleStart');
  assert.ok(start && start.t === 'battleStart' && start.party[0].next < swingOf(s.cast[0], false).interval);
});

test('a heavy swings slower and harder than a quick one', () => {
  const rex = { id: 'rex', hp: 14, maxHp: 14, items: [], skills: [], alive: true };
  const penny = { id: 'penny', hp: 7, maxHp: 7, items: [], skills: [], alive: true };
  assert.ok(swingOf(rex, false).interval > swingOf(penny, false).interval);
  assert.ok(swingOf(rex, false).damage > swingOf(penny, false).damage);
});

test('he goes for the linebacker first', () => {
  let s = newRun(FILM, 1);
  s.spots.dock_friend.character = 'earl';
  s = apply(s, { t: 'travel', to: 'dock' }).state;
  s = apply(s, { t: 'interact', who: 'nadia', spot: 'dock_friend' }).state;
  const { events } = battleOf(s);
  const start = events.find((e) => e.t === 'battleStart');
  assert.ok(start && start.t === 'battleStart' && start.target === 'earl');
});

test('the hint before travelling names what a place most likely holds', () => {
  const s = newRun(FILM, 1);
  assert.ok(placeLeads(s, place(s, 'shed')).tags.includes('blade'));
  const office = placeLeads(s, place(s, 'office'));
  assert.ok(office.skill && !office.friend);
  assert.ok(placeLeads(s, place(s, 'dock')).friend);
});

test('runs differ: friends and picks are drawn per seed', () => {
  const seen = new Set<string>();
  const offers = new Set<string>();
  for (let seed = 1; seed <= 20; seed++) {
    const s = newRun(FILM, seed);
    const friends = Object.values(s.spots).map((x) => x.character).filter(Boolean) as string[];
    assert.equal(new Set(friends).size, friends.length, 'no friend turns up twice');
    friends.forEach((f) => seen.add(f));
    offers.add(JSON.stringify(s.spots.lost_found.offers));
  }
  assert.ok(seen.size >= 9, `only ${seen.size} friends ever turn up`);
  assert.ok(offers.size >= 5, 'picks vary');
});

test('a biker hits back, a stoner calms him, a lifeguard patches the most hurt', () => {
  const s = newRun(FILM, 1);
  s.cast.push({ id: 'bruno', hp: 15, maxHp: 15, items: [], skills: ['hits_back', 'trash_talk'], alive: true });
  let { events } = battleOf(s);
  assert.ok(events.some((e) => e.t === 'blast' && e.who === 'bruno'));
  const calm = newRun(FILM, 1);
  calm.cast[0].hp = 30;
  calm.cast[0].maxHp = 30;
  calm.cast[0].skills.push('stare_down');
  events = battleOf(calm).events;
  const slash = events.find((e) => e.t === 'slash');
  assert.ok(slash && slash.t === 'slash' && slash.amount === KILLERS.groundskeeper.attacks[0].damage - 1);
  const hurt = newRun(FILM, 1);
  hurt.cast[0].hp = 5;
  hurt.cast.push({ id: 'wendy', hp: 9, maxHp: 9, items: [], skills: ['lifeguard'], alive: true });
  events = battleOf(hurt).events;
  assert.ok(events.some((e) => e.t === 'healed' && e.who === 'nadia' && e.at === 0));
});

test('if Nadia falls the film is lost', () => {
  const s = newRun(FILM, 1);
  s.cast[0].hp = 1;
  const { state } = battleOf(s);
  assert.equal(state.outcome, 'lost');
});

function commands(s: RunState): Command[] {
  const cmds: Command[] = [{ t: 'wait' }];
  for (const p of act(s).places) cmds.push({ t: 'travel', to: p.id });
  for (const m of s.cast.filter((c) => c.alive)) {
    for (const sp of place(s).spots) {
      if (!isLive(s, sp)) continue;
      const options = sp.kind === 'pick' ? offersAt(s, sp).map((_, i) => i) : [undefined];
      for (const option of options) {
        cmds.push({ t: 'interact', who: m.id, spot: sp.id, option });
        for (let d = 0; d < m.items.length; d++) cmds.push({ t: 'interact', who: m.id, spot: sp.id, option, drop: d });
      }
    }
    m.items.forEach((_, slot) => {
      cmds.push({ t: 'use', who: m.id, slot });
      for (const o of s.cast) if (o.alive && o.id !== m.id) cmds.push({ t: 'hand', who: m.id, slot, to: o.id }, { t: 'hand', who: m.id, slot, to: o.id, swap: 0 });
    });
  }
  return cmds;
}

function checkInvariants(s: RunState): void {
  const f = FILMS[FILM];
  for (const m of s.cast) {
    assert.ok(m.items.length <= f.slots, 'two items');
    assert.ok(m.skills.length <= f.skillCap, 'skill cap');
  }
  assert.ok(s.time >= 0, 'time');
}

function randomPilot(seed: number): RunState {
  const rng = new Rng(seed);
  let s = newRun(FILM, seed);
  for (let step = 0; step < 500 && s.outcome === 'playing'; step++) {
    const legal = commands(s).filter((c) => preview(s, c).ok);
    assert.ok(legal.length > 0, `stranded at step ${step}`);
    const pick = legal.length > 1 && rng.next() < 0.92 ? legal[1 + Math.floor(rng.next() * (legal.length - 1))] : legal[0];
    s = apply(s, pick).state;
    checkInvariants(s);
  }
  return s;
}

/** Takes the most valuable thing it can reach each turn: a rough stand-in for a player who cares. */
function greedyPilot(seed: number): RunState {
  const rng = new Rng(seed);
  let s = newRun(FILM, seed);
  for (let step = 0; step < 500 && s.outcome === 'playing'; step++) {
    const here = commands(s).filter((c) => c.t === 'interact' && preview(s, c).ok);
    const away = act(s).places.filter((p) => p.id !== s.place && p.spots.some((x) => isLive(s, x)));
    let cmd: Command = { t: 'wait' };
    if (here.length) cmd = here[Math.floor(rng.next() * here.length)];
    else if (away.length) cmd = { t: 'travel', to: away[Math.floor(rng.next() * away.length)].id };
    const pv = preview(s, cmd);
    if (!pv.ok || (pv.attackAfter && cmd.t !== 'wait')) cmd = { t: 'wait' };
    s = apply(s, cmd).state;
    checkInvariants(s);
  }
  return s;
}

test('pilots always reach the credits or a loss without getting stuck', () => {
  const random = { won: 0, lost: 0, playing: 0 };
  const greedy = { won: 0, lost: 0, playing: 0 };
  for (let seed = 1; seed <= 300; seed++) {
    random[randomPilot(seed).outcome] += 1;
    greedy[greedyPilot(seed).outcome] += 1;
  }
  assert.equal(random.playing + greedy.playing, 0);
  console.log(`     random pilots: ${random.won} won, ${random.lost} lost`);
  console.log(`     greedy pilots: ${greedy.won} won, ${greedy.lost} lost`);
});

if (failed) {
  console.log(`\n${failed} failed`);
  process.exit(1);
}
console.log('\nall passed');
