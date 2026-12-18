import { strict as assert } from 'assert';
import { CAST } from '../src/data/cast';
import { FILMS } from '../src/data/films';
import { CARDS } from '../src/data/items';
import { KILLERS } from '../src/data/killers';
import { SKILLS } from '../src/data/skills';
import { BEATS, ENERGY, HAND, beatsOf, readyAt } from '../src/engine/battle';
import { act, apply, drawPool, friendAt, friends, isLive, newMember, newRun, offersAt, place, placeLeads, preview, skillPool, spotDef } from '../src/engine/run';
import { Rng } from '../src/engine/rng';
import type { Command, GameEvent, Play, RunState } from '../src/engine/types';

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

/** Waits for the first attack and returns the run with the fight laid out. */
function fightOf(s: RunState): RunState {
  const r = apply(s, { t: 'wait' });
  assert.ok(r.state.fight, 'a fight starts');
  return r.state;
}

test('every film marks one attack per act and ends on a finale at the credits', () => {
  for (const f of Object.values(FILMS)) {
    const k = KILLERS[f.killer];
    assert.equal(f.marks.length, k.attacks.length, f.id);
    assert.equal(f.acts.length, f.marks.length, f.id);
    assert.equal(f.marks[f.marks.length - 1], 0, f.id);
    assert.ok(k.attacks[k.attacks.length - 1].finale, f.id);
    assert.ok(k.attacks.slice(0, -1).every((a) => !a.finale), f.id);
  }
});

test('everything a film names exists, and spot ids are unique', () => {
  for (const c of Object.values(CAST)) assert.ok(SKILLS[c.skill], c.id);
  for (const f of Object.values(FILMS)) {
    assert.ok(CAST[f.lead]);
    for (const id of f.deck) assert.ok(CARDS[id], id);
    assert.ok(f.deck.length >= HAND, 'a full first hand');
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
          if (s.kind === 'item') assert.ok(CARDS[s.item], s.id);
          if (s.kind === 'search') {
            for (const l of s.loot) {
              if (typeof l.item === 'string') assert.ok(CARDS[l.item], l.item);
              else if (l.item) assert.ok(drawPool(l.item).length > 0, `${s.id} draws from an empty pool`);
            }
          }
          if (s.kind === 'pick') {
            const o = s.offers;
            if ('fixed' in o) for (const x of o.fixed) assert.ok('skill' in x ? SKILLS[x.skill] : CARDS[x.card], s.id);
            else if ('cards' in o) assert.ok(drawPool(o.cards).length >= o.count, `${s.id} has fewer than ${o.count} to offer`);
            else assert.ok(drawPool(o.mixed).length >= o.count && skillPool().length >= o.skills, s.id);
          }
        }
      }
    }
  }
});

test('every card lands inside the strip and costs what a round can pay', () => {
  for (const c of Object.values(CARDS)) {
    assert.ok(c.speed >= 1 && c.speed <= BEATS, c.id);
    assert.ok(c.cost >= 0 && c.cost <= ENERGY, c.id);
    assert.ok(c.hooks.some((h) => h.on === 'play'), `${c.id} does something when played`);
  }
  for (const k of Object.values(KILLERS)) for (const a of k.attacks) for (const r of a.rounds) for (const m of r) assert.ok(m.beat >= 1 && m.beat <= BEATS);
  for (const c of Object.values(CAST)) for (const b of c.beats) assert.ok(b >= 1 && b <= BEATS, c.id);
});

test('every act offers half again what its stretch of Time can buy', () => {
  for (const f of Object.values(FILMS)) {
    f.acts.forEach((a, i) => {
      const stretch = (i === 0 ? f.runtime : f.marks[i - 1]) - f.marks[i];
      let total = 0;
      for (const p of a.places) {
        if (p.id !== a.start) total += p.travel;
        for (const s of p.spots) total += f.costs[s.kind === 'friend' ? 'recruit' : s.kind === 'item' ? 'take' : s.kind];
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

test('a find goes straight into her deck', () => {
  const s = newRun(FILM, 1);
  const { state } = apply(s, { t: 'interact', spot: 'stump' });
  assert.equal(state.deck.length, s.deck.length + 1);
  assert.equal(state.deck[state.deck.length - 1], 'hatchet');
});

test('a pick offers cards and traits; a trait asks which friend learns it', () => {
  let s = newRun(FILM, 1);
  s = apply(s, { t: 'travel', to: 'office' }).state;
  const offers = offersAt(s, spotDef(s, 'handbook')!);
  assert.ok(offers.some((o) => 'card' in o) && offers.some((o) => 'skill' in o));
  const t = offers.findIndex((o) => 'skill' in o);
  assert.equal(preview(s, { t: 'interact', spot: 'handbook', option: t }).ok, false, 'no friend to teach yet');
  s.cast.push(newMember('rex'));
  const pv = preview(s, { t: 'interact', spot: 'handbook', option: t });
  assert.ok(!pv.ok && pv.who);
  assert.equal(preview(s, { t: 'interact', spot: 'handbook', option: t, who: 'nadia' }).ok, false, 'the lead learns nothing');
  const after = apply(s, { t: 'interact', spot: 'handbook', option: t, who: 'rex' }).state;
  assert.equal(after.cast[1].skills.length, 2);
  assert.equal(isLive(after, spotDef(after, 'handbook')!), false);
});

test('a friend holds two skills at most', () => {
  const s = newRun(FILM, 1);
  s.place = 'office';
  s.cast.push({ ...newMember('rex'), skills: ['tackle', 'shortcut'] });
  const t = offersAt(s, spotDef(s, 'handbook')!).findIndex((o) => 'skill' in o);
  assert.equal(preview(s, { t: 'interact', spot: 'handbook', option: t, who: 'rex' }).ok, false);
});

test('a trash can throws out one card, once', () => {
  const s = newRun(FILM, 1);
  assert.ok(!preview(s, { t: 'interact', spot: 'cabin_trash' }).ok);
  const r = apply(s, { t: 'interact', spot: 'cabin_trash', option: 6 });
  assert.equal(r.state.deck.length, s.deck.length - 1);
  assert.ok(!r.state.deck.includes('scream'));
  assert.equal(preview(r.state, { t: 'interact', spot: 'cabin_trash', option: 0 }).ok, false);
});

test('a friend who leaves is named in the preview and is gone after', () => {
  let s = newRun(FILM, 1);
  s = apply(s, { t: 'travel', to: 'office' }).state;
  s = apply(s, { t: 'interact', spot: 'lost_found', option: 0 }).state;
  s = apply(s, { t: 'travel', to: 'dock' }).state;
  const who = CAST[friendAt(s, spotDef(s, 'cabin_friend')!)].name;
  const pv = preview(s, { t: 'travel', to: 'shed' });
  assert.ok(pv.ok && pv.loses.includes(who), JSON.stringify(pv));
  const r = apply(s, { t: 'travel', to: 'shed' });
  assert.ok(r.events.some((e) => e.t === 'left' && e.spot === 'cabin_friend' && e.text.startsWith(who)));
  assert.equal(r.state.spots.cabin_friend.gone, true);
});

test('reaching his mark starts a fight with a hand, energy and his marks laid out', () => {
  const s = fightOf(newRun(FILM, 1));
  const f = s.fight!;
  assert.equal(f.hand.length, HAND);
  assert.equal(f.energy, ENERGY);
  assert.ok(f.marks.length > 0 && f.marks.every((m) => m.target === 'nadia'));
  assert.equal(f.notch, 60);
  assert.equal(preview(s, { t: 'travel', to: 'dock' }).ok, false, 'no Prep during a fight');
});

test('a card can only land at its speed or later, inside the strip, within energy', () => {
  const s = fightOf(newRun(FILM, 1));
  s.fight!.hand = ['shove', 'scream', 'duck', 'shove', 'shove'];
  assert.equal(preview(s, { t: 'commit', plays: [{ card: 1, beat: 1 }] }).ok, false, 'scream is not ready on beat 1');
  assert.ok(preview(s, { t: 'commit', plays: [{ card: 1, beat: 2 }] }).ok);
  assert.equal(preview(s, { t: 'commit', plays: [{ card: 0, beat: 9 }] }).ok, false);
  const four: Play[] = [0, 2, 3, 4].map((card) => ({ card, beat: 1 }));
  assert.equal(preview(s, { t: 'commit', plays: four }).ok, false, 'four cards cost more than three energy');
  assert.equal(preview(s, { t: 'commit', plays: [{ card: 0, beat: 1 }, { card: 0, beat: 2 }] }).ok, false, 'one card plays once');
});

test('he goes first on a tie, unless the card is quick', () => {
  const s = fightOf(newRun(FILM, 1));
  const f = s.fight!;
  f.marks = [{ beat: 4, damage: 3, target: 'nadia' }];
  f.hand = ['shove', 'duck', 'trash_lid', 'shove', 'shove'];
  const late = apply(s, { t: 'commit', plays: [{ card: 2, beat: 4 }] }).events.find((e) => e.t === 'slash');
  assert.ok(late && late.t === 'slash' && late.amount === 3, 'the lid lands after his hit');
  const quick = apply(s, { t: 'commit', plays: [{ card: 1, beat: 4 }] }).events.find((e) => e.t === 'slash');
  assert.ok(quick && quick.t === 'slash' && quick.amount === 0, 'duck is quick and braces first');
});

test('stagger pushes his next mark later, and past beat 8 it is lost', () => {
  const s = fightOf(newRun(FILM, 1));
  const f = s.fight!;
  f.marks = [{ beat: 7, damage: 3, target: 'nadia' }];
  f.hand = ['scream', 'shove', 'shove', 'shove', 'shove'];
  const { events } = apply(s, { t: 'commit', plays: [{ card: 0, beat: 2 }] });
  assert.ok(events.some((e) => e.t === 'staggered' && e.to === null));
  assert.ok(!events.some((e) => e.t === 'slash'));
});

test('friends act on their beats without being told', () => {
  const s0 = newRun(FILM, 1);
  s0.cast.push(newMember('penny'));
  const s = fightOf(s0);
  const strikes = apply(s, { t: 'commit', plays: [] }).events.filter((e) => e.t === 'strike' && e.who === 'penny');
  assert.deepEqual(strikes.map((e) => (e.t === 'strike' ? e.beat : 0)), CAST.penny.beats.filter((b) => b <= BEATS));
});

test('the dark makes friends and cards a beat slower unless someone has a light', () => {
  const s = newRun(FILM, 1);
  s.act = 1;
  s.cast.push(newMember('penny'));
  assert.deepEqual(beatsOf(s, s.cast[1]), [2, 5, 8]);
  assert.equal(readyAt(s, 'shove'), 2);
  assert.equal(readyAt(s, 'chainsaw'), 7);
  s.deck.push('flashlight');
  assert.deepEqual(beatsOf(s, s.cast[1]), CAST.penny.beats);
  assert.equal(readyAt(s, 'shove'), 1);
});

test('a mid-film fight ends at the notch, and overkill carries a little', () => {
  const s = fightOf(newRun(FILM, 1));
  s.killerHp = 66;
  s.fight!.hand = ['chainsaw', 'shove', 'shove', 'shove', 'shove'];
  const r = apply(s, { t: 'commit', plays: [{ card: 0, beat: 6 }] });
  assert.ok(r.events.some((e) => e.t === 'fightEnd' && e.outcome === 'fled'));
  assert.equal(r.state.fight, null);
  assert.equal(r.state.act, 1);
  assert.equal(r.state.killerHp, 48, 'overkill carries up to half the next segment');
});

test('a bigger burn replaces a smaller one instead of adding', () => {
  const s = fightOf(newRun(FILM, 1));
  s.fight!.burn = 2;
  s.fight!.hand = ['road_flare', 'shove', 'shove', 'shove', 'shove'];
  const hp = s.killerHp;
  const r = apply(s, { t: 'commit', plays: [{ card: 0, beat: 3 }] });
  const tick = r.events.find((e) => e.t === 'burn');
  assert.ok(tick && tick.t === 'burn' && tick.amount === 3, 'burn 3 over burn 2 ticks 3, not 5');
  assert.equal(r.state.fight!.burn, 2);
  assert.equal(hp - r.state.killerHp, 3);
});

test('used-up cards leave her deck', () => {
  const s = fightOf(newRun(FILM, 1));
  s.deck.push('firecrackers');
  s.fight!.hand = ['firecrackers', 'shove', 'shove', 'shove', 'shove'];
  const r = apply(s, { t: 'commit', plays: [{ card: 0, beat: 4 }] });
  assert.ok(!r.state.deck.includes('firecrackers'));
});

test('a trap fires at the start of the next fight', () => {
  const s = newRun(FILM, 1);
  s.traps = [{ kind: 'hit', amount: 5 }];
  const f = fightOf(s);
  const r = apply(f, { t: 'commit', plays: [] });
  const first = r.events.find((e) => e.t === 'strike');
  assert.ok(first && first.t === 'strike' && first.beat === 0 && first.who === 'trap');
  assert.deepEqual(r.state.traps, []);
});

test('the finale ends at dawn, sooner for every setup that called for help', () => {
  const s = newRun(FILM, 1);
  s.act = 2;
  s.time = 1;
  s.dawnSooner = 1;
  s.cast[0].hp = 999;
  s.cast[0].maxHp = 999;
  let f = apply(s, { t: 'wait' }).state;
  assert.equal(f.fight!.dawnIn, FILMS[FILM].dawn - 1);
  let rounds = 0;
  while (f.fight && rounds < 20) { f = apply(f, { t: 'commit', plays: [] }).state; rounds++; }
  assert.equal(f.outcome, 'won');
  assert.equal(rounds, FILMS[FILM].dawn - 1);
});

test('he goes for the linebacker first', () => {
  const s0 = newRun(FILM, 1);
  s0.cast.push(newMember('earl'));
  assert.ok(fightOf(s0).fight!.marks.every((m) => m.target === 'earl'));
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
    const fr = Object.values(s.spots).map((x) => x.character).filter(Boolean) as string[];
    assert.equal(new Set(fr).size, fr.length, 'no friend turns up twice');
    fr.forEach((f) => seen.add(f));
    offers.add(JSON.stringify(s.spots.lost_found.offers));
  }
  assert.ok(seen.size >= 9, `only ${seen.size} friends ever turn up`);
  assert.ok(offers.size >= 5, 'picks vary');
});

test('if Nadia falls the film is lost', () => {
  const s = fightOf(newRun(FILM, 1));
  s.cast[0].hp = 1;
  let r = { state: s, events: [] as GameEvent[] };
  for (let i = 0; i < 10 && r.state.fight; i++) r = apply(r.state, { t: 'commit', plays: [] });
  assert.equal(r.state.outcome, 'lost');
});

/** A legal set of plays: random cards on random beats, within energy. */
function randomPlays(s: RunState, rng: Rng): Play[] {
  const f = s.fight!;
  const plays: Play[] = [];
  let energy = f.energy;
  f.hand.forEach((card, i) => {
    if (rng.next() < 0.3 || CARDS[card].cost > energy) return;
    const from = readyAt(s, card);
    plays.push({ card: i, beat: from + Math.floor(rng.next() * (BEATS - from + 1)) });
    energy -= CARDS[card].cost;
  });
  return plays;
}

function prepCommands(s: RunState): Command[] {
  const cmds: Command[] = [{ t: 'wait' }];
  for (const p of act(s).places) cmds.push({ t: 'travel', to: p.id });
  for (const sp of place(s).spots) {
    if (!isLive(s, sp)) continue;
    if (sp.kind === 'pick') {
      offersAt(s, sp).forEach((o, option) => {
        if ('card' in o) cmds.push({ t: 'interact', spot: sp.id, option });
        else for (const m of friends(s)) cmds.push({ t: 'interact', spot: sp.id, option, who: m.id });
      });
    } else if (sp.kind === 'trash') {
      s.deck.forEach((_, option) => cmds.push({ t: 'interact', spot: sp.id, option }));
    } else cmds.push({ t: 'interact', spot: sp.id });
  }
  s.deck.forEach((_, card) => cmds.push({ t: 'use', card }));
  return cmds;
}

function checkInvariants(s: RunState): void {
  const f = FILMS[FILM];
  for (const m of s.cast) assert.ok(m.id === f.lead || m.skills.length <= f.skillCap, 'skill cap');
  assert.ok(s.time >= 0, 'time');
  assert.ok(s.killerHp >= 0 && s.killerHp <= KILLERS[f.killer].hp, 'his health');
  if (s.fight) {
    assert.ok(s.fight.hand.length <= HAND, 'hand');
    assert.ok(s.fight.round <= 40, 'a fight that never ends');
    assert.equal(s.fight.hand.length + s.fight.draw.length + s.fight.discard.length, s.deck.length, 'every card is somewhere');
  }
}

function pilot(seed: number, greedy: boolean): RunState {
  const rng = new Rng(seed);
  let s = newRun(FILM, seed);
  for (let step = 0; step < 800 && s.outcome === 'playing'; step++) {
    if (s.fight) {
      const plays = randomPlays(s, rng);
      assert.ok(preview(s, { t: 'commit', plays }).ok, 'random plays are legal');
      s = apply(s, { t: 'commit', plays }).state;
    } else {
      const legal = prepCommands(s).filter((c) => preview(s, c).ok);
      assert.ok(legal.length > 0, `stranded at step ${step}`);
      let cmd = legal[1 + Math.floor(rng.next() * (legal.length - 1))] ?? legal[0];
      if (greedy) {
        const here = legal.filter((c) => c.t === 'interact' && !(preview(s, c) as { attackAfter?: boolean }).attackAfter);
        const away = act(s).places.filter((p) => p.id !== s.place && p.spots.some((x) => isLive(s, x)));
        cmd = here.length ? here[Math.floor(rng.next() * here.length)] : away.length ? { t: 'travel', to: away[Math.floor(rng.next() * away.length)].id } : { t: 'wait' };
        if (!preview(s, cmd).ok) cmd = { t: 'wait' };
      }
      s = apply(s, cmd).state;
    }
    checkInvariants(s);
  }
  return s;
}

test('pilots always reach the credits or a loss without getting stuck', () => {
  const random = { won: 0, lost: 0, playing: 0 };
  const greedy = { won: 0, lost: 0, playing: 0 };
  for (let seed = 1; seed <= 300; seed++) {
    random[pilot(seed, false).outcome] += 1;
    greedy[pilot(seed, true).outcome] += 1;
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
