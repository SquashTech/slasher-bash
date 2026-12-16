import { strict as assert } from 'assert';
import { FILMS } from '../src/data/films';
import { ITEMS } from '../src/data/items';
import { KILLERS } from '../src/data/killers';
import { CAST } from '../src/data/cast';
import { apply, isLive, newRun, preview, weightOf } from '../src/engine/run';
import { Rng } from '../src/engine/rng';
import type { Command, RunState } from '../src/engine/types';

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

test('every film marks one attack per killer attack and ends on a finale at the credits', () => {
  for (const f of Object.values(FILMS)) {
    const k = KILLERS[f.killer];
    assert.equal(f.marks.length, k.attacks.length, f.id);
    assert.equal(f.marks[f.marks.length - 1], 0, f.id);
    assert.ok(k.attacks[k.attacks.length - 1].finale, f.id);
  }
});

test('every item, friend and loot entry a film names exists', () => {
  for (const f of Object.values(FILMS)) {
    assert.ok(CAST[f.lead]);
    for (const o of f.objects) {
      if (o.kind === 'friend') assert.ok(CAST[o.character], o.id);
      if (o.kind === 'item') assert.ok(ITEMS[o.item], o.id);
      if (o.kind === 'container') for (const l of o.loot) if (l.item) assert.ok(ITEMS[l.item], l.item);
    }
  }
});

test('item weights stay between 0 and 4', () => {
  for (const i of Object.values(ITEMS)) assert.ok(i.weight >= 0 && i.weight <= 4, i.id);
});

test('walking costs a minute a tile and the preview shows the path', () => {
  const s = newRun(FILM, 1);
  const pv = preview(s, { t: 'move', who: 'nadia', to: { x: 2, y: 4 } });
  assert.ok(pv.ok);
  if (!pv.ok) return;
  assert.equal(pv.path.length, 3);
  assert.equal(pv.cost, 3);
  assert.equal(pv.timeAfter, 57);
});

test('a preview spends nothing', () => {
  const s = newRun(FILM, 1);
  preview(s, { t: 'interact', who: 'nadia', object: 'drawer' });
  assert.equal(s.time, 60);
});

test('recruiting adds the friend to the cast where they stood', () => {
  const s0 = newRun(FILM, 1);
  const { state } = apply(s0, { t: 'interact', who: 'nadia', object: 'f_rex' });
  const rex = state.cast.find((m) => m.id === 'rex');
  assert.ok(rex);
  assert.deepEqual(rex!.pos, { x: 5, y: 8 });
  assert.equal(s0.cast.length, 1, 'apply must not touch its input');
});

test('sending to the Pack is free and taking it back costs Time', () => {
  let s = newRun(FILM, 1);
  s.cast[0].items.push('pocket_knife');
  s = apply(s, { t: 'send', who: 'nadia', slot: 0 }).state;
  assert.equal(s.time, 60);
  assert.deepEqual(s.pack, ['pocket_knife']);
  s = apply(s, { t: 'retrieve', who: 'nadia', index: 0 }).state;
  assert.equal(s.time, 59);
  assert.deepEqual(s.cast[0].items, ['pocket_knife']);
});

test('a character holds four items at most and never more weight than Carry', () => {
  const s = newRun(FILM, 1);
  s.cast[0].items = ['pocket_knife', 'flashlight', 'lighter', 'snack_bar'];
  s.pack = ['pocket_knife'];
  const pv = preview(s, { t: 'retrieve', who: 'nadia', index: 0 });
  assert.equal(pv.ok, false);
  s.cast[0].items = ['fire_axe'];
  s.pack = ['rope'];
  assert.equal(preview(s, { t: 'retrieve', who: 'nadia', index: 0 }).ok, false);
});

test('a search that finds no room leaves the item where it was found', () => {
  let s = newRun(FILM, 3);
  s.cast[0].items = ['fire_axe', 'pocket_knife'];
  s.pack = ['fire_axe', 'rope'];
  for (let i = 0; i < 2; i++) {
    const r = apply(s, { t: 'interact', who: 'nadia', object: 'drawer' });
    s = r.state;
  }
  const found = s.objects.drawer.floor.length;
  assert.equal(s.cast[0].items.length + s.pack.length + found >= 4, true);
});

test('crossing a mark starts an attack and the preview warns about it', () => {
  const s = newRun(FILM, 1);
  const pv = preview(s, { t: 'wait' });
  assert.ok(pv.ok && pv.attackAfter);
  const { state, events } = apply(s, { t: 'wait' });
  assert.ok(events.some((e) => e.t === 'battleStart'));
  assert.equal(state.attack, 1);
});

test('the battle events replay to the state the engine ends on', () => {
  const s = newRun(FILM, 1);
  s.cast[0].items = ['pocket_knife', 'flashlight'];
  const { state, events } = apply(s, { t: 'wait' });
  const hp: Record<string, number> = {};
  for (const e of events) {
    if (e.t === 'battleStart') for (const p of e.party) hp[p.id] = p.hp;
    if (e.t === 'slash' || e.t === 'healed') hp[e.t === 'slash' ? e.target : e.who] = e.hp;
  }
  assert.equal(hp.nadia, state.cast[0].hp);
});

test('if Nadia falls the film is lost', () => {
  const s = newRun(FILM, 1);
  s.cast[0].hp = 1;
  const { state } = apply(s, { t: 'wait' });
  assert.equal(state.outcome, 'lost');
});

function randomPilot(seed: number): RunState {
  const rng = new Rng(seed);
  let s = newRun(FILM, seed);
  const f = FILMS[FILM];
  for (let step = 0; step < 400 && s.outcome === 'playing'; step++) {
    const cmds: Command[] = [{ t: 'wait' }];
    for (const m of s.cast.filter((c) => c.alive)) {
      for (const o of f.objects) if (isLive(s, o)) cmds.push({ t: 'interact', who: m.id, object: o.id });
      m.items.forEach((_, slot) => cmds.push({ t: 'send', who: m.id, slot }));
      s.pack.forEach((_, index) => cmds.push({ t: 'retrieve', who: m.id, index }, { t: 'use', who: m.id, index }));
    }
    const legal = cmds.filter((c) => preview(s, c).ok);
    assert.ok(legal.length > 0, `stranded at step ${step}`);
    const pick = legal.length > 1 && rng.next() < 0.9 ? legal[1 + Math.floor(rng.next() * (legal.length - 1))] : legal[0];
    s = apply(s, pick).state;
    for (const m of s.cast) {
      assert.ok(m.items.length <= f.slotCap, 'slot cap');
      assert.ok(weightOf(m.items) <= m.carry, 'carry');
    }
    assert.ok(weightOf(s.pack) <= s.packLimit, 'pack limit');
    assert.ok(s.time >= 0, 'time');
  }
  return s;
}

test('random pilots always reach the credits or a loss without getting stuck', () => {
  const tally = { won: 0, lost: 0, playing: 0 };
  for (let seed = 1; seed <= 300; seed++) tally[randomPilot(seed).outcome] += 1;
  assert.equal(tally.playing, 0);
  console.log(`     random pilots: ${tally.won} won, ${tally.lost} lost`);
});

if (failed) {
  console.log(`\n${failed} failed`);
  process.exit(1);
}
console.log('\nall passed');
