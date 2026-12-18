import type { CardDef, Effect, Hook, Lean, Tag } from '../engine/types';

const play = (effect: Effect): Hook => ({ on: 'play', effect });
const use = (effect: Effect): Hook => ({ on: 'use', effect });
const light: Hook = { on: 'passive', effect: { kind: 'light' } };

const hit = (amount: number) => play({ kind: 'hit', amount });
const burn = (amount: number) => play({ kind: 'burn', amount });
const blind = (amount: number) => play({ kind: 'blind', amount });
const stagger = (amount: number) => play({ kind: 'stagger', amount });
const brace = (amount: number) => play({ kind: 'brace', amount });
const heal = (amount: number) => play({ kind: 'heal', amount });
const healAll = (amount: number) => play({ kind: 'healAll', amount });
const patch = (amount: number) => play({ kind: 'patch', amount });
const pep = (amount: number) => play({ kind: 'pep', amount });
const rally = play({ kind: 'rally' });

interface Extra { quick?: boolean; once?: boolean; icon?: string | null }

const card = (id: string, name: string, tier: number, tags: Tag[], cost: number, speed: number, lean: Lean, hooks: Hook[], x: Extra = {}): CardDef =>
  ({ id, name, tier, tags, cost, speed, lean, hooks, quick: x.quick, once: x.once, icon: x.icon === undefined ? `icon_${id}` : x.icon });

const Q = { quick: true };
const ONCE = { once: true };

export const CARDS: Record<string, CardDef> = Object.fromEntries(
  [
    // Her starting hand: never found
    card('shove', 'Shove', 0, [], 1, 1, 'muscle', [hit(2)]),
    card('duck', 'Duck', 0, [], 1, 1, 'survive', [brace(3)], Q),
    card('scream', 'Scream', 0, [], 1, 2, 'outsmart', [stagger(2)]),
    // Tier 1
    card('pocket_knife', 'Pocket knife', 1, ['blade'], 1, 1, 'muscle', [hit(2)], Q),
    card('screwdriver', 'Screwdriver', 1, ['blade'], 1, 2, 'muscle', [hit(3)]),
    card('frying_pan', 'Frying pan', 1, ['blunt'], 1, 3, 'muscle', [hit(2), stagger(1)]),
    card('flashlight', 'Flashlight', 1, ['light'], 1, 1, 'outsmart', [blind(1), light]),
    card('lighter', 'Lighter', 1, ['light', 'fire'], 1, 2, 'outsmart', [burn(2), light]),
    card('lantern', 'Lantern', 1, ['light'], 1, 2, 'survive', [brace(2), light]),
    card('bug_spray', 'Bug spray', 1, ['throw'], 1, 2, 'outsmart', [blind(1)], Q),
    card('air_horn', 'Air horn', 1, ['throw'], 1, 3, 'outsmart', [stagger(3)]),
    card('firecrackers', 'Firecrackers', 1, ['throw', 'fire'], 1, 4, 'muscle', [hit(5)], ONCE),
    card('trash_lid', 'Trash can lid', 1, ['gear'], 1, 1, 'survive', [brace(4)]),
    card('snack_bar', 'Snack bar', 1, ['food'], 0, 1, 'survive', [heal(3), use({ kind: 'heal', amount: 4 })], ONCE),
    card('soda', 'Can of soda', 1, ['food'], 0, 1, 'survive', [heal(2), use({ kind: 'heal', amount: 3 })], ONCE),
    card('bandages', 'Bandages', 1, ['meds'], 1, 1, 'survive', [patch(4), use({ kind: 'heal', amount: 3 })], ONCE),
    // Tier 2
    card('hatchet', 'Hatchet', 2, ['blade'], 1, 3, 'muscle', [hit(4)]),
    card('pitchfork', 'Pitchfork', 2, ['blade'], 2, 5, 'muscle', [hit(9)]),
    card('baseball_bat', 'Baseball bat', 2, ['blunt'], 2, 3, 'muscle', [hit(3), stagger(2)]),
    card('canoe_paddle', 'Canoe paddle', 2, ['blunt'], 1, 2, 'survive', [hit(2), brace(2)]),
    card('golf_club', 'Golf club', 2, ['blunt'], 1, 4, 'muscle', [hit(5)]),
    card('nunchucks', 'Nunchucks', 2, ['blunt'], 1, 1, 'muscle', [hit(2), stagger(1)], Q),
    card('slingshot', 'Slingshot', 2, ['throw'], 0, 3, 'muscle', [hit(2)]),
    card('cherry_bombs', 'Cherry bombs', 2, ['throw', 'fire'], 2, 4, 'muscle', [hit(8)], ONCE),
    card('camera', 'Instant camera', 2, ['throw', 'light'], 1, 2, 'outsmart', [blind(2)]),
    card('road_flare', 'Road flare', 2, ['light', 'fire'], 1, 3, 'outsmart', [burn(4), light], ONCE),
    card('headlamp', 'Headlamp', 2, ['light', 'gear'], 1, 2, 'survive', [brace(2), light]),
    card('letterman', 'Letterman jacket', 2, ['gear'], 1, 1, 'survive', [brace(3)], Q),
    card('catchers_mask', "Catcher's mask", 2, ['gear'], 1, 1, 'survive', [brace(5)]),
    card('football_pads', 'Football pads', 2, ['gear'], 2, 1, 'survive', [brace(7)], Q),
    card('studded_jacket', 'Studded jacket', 2, ['gear'], 1, 2, 'survive', [brace(3), hit(1)]),
    card('whistle', "Coach's whistle", 2, ['gear'], 1, 2, 'muscle', [rally]),
    card('thermos', 'Thermos of coffee', 2, ['food'], 1, 1, 'muscle', [pep(2)]),
    card('canteen', 'Canteen', 2, ['food'], 0, 1, 'survive', [patch(3), use({ kind: 'healAll', amount: 2 })], ONCE),
    card('soda_cooler', 'Cooler of sodas', 2, ['food'], 1, 4, 'survive', [healAll(3), use({ kind: 'healAll', amount: 2 })], ONCE),
    card('first_aid', 'First aid kit', 2, ['meds'], 1, 2, 'survive', [heal(6), use({ kind: 'heal', amount: 8 })], ONCE),
    card('smelling_salts', 'Smelling salts', 2, ['meds'], 1, 1, 'survive', [patch(5)], Q),
    // Tier 3
    card('machete', 'Machete', 3, ['blade'], 1, 3, 'muscle', [hit(5)]),
    card('hunting_knife', 'Hunting knife', 3, ['blade'], 1, 1, 'muscle', [hit(4)], Q),
    card('fire_axe', 'Fire axe', 3, ['blade'], 2, 5, 'muscle', [hit(13)]),
    card('chainsaw', 'Chainsaw', 3, ['blade'], 3, 6, 'muscle', [hit(20)]),
    card('sledgehammer', 'Sledgehammer', 3, ['blunt'], 2, 6, 'muscle', [hit(10), stagger(3)]),
    card('gas_can', 'Gas can', 3, ['fire'], 2, 4, 'outsmart', [burn(8)], ONCE),
    card('molotov', 'Molotov', 3, ['fire', 'throw'], 2, 3, 'outsmart', [burn(6)], { ...ONCE, icon: '' }),
    card('flare_gun', 'Flare gun', 3, ['fire', 'light'], 2, 2, 'outsmart', [hit(4), burn(3), light]),
    card('spear_gun', 'Spear gun', 3, ['throw'], 2, 2, 'muscle', [hit(8)], Q),
    card('bear_trap', 'Bear trap', 3, ['gear'], 2, 1, 'outsmart', [stagger(4), hit(3)], { ...Q, ...ONCE }),
    card('medic_bag', 'Medic bag', 3, ['meds'], 1, 3, 'survive', [patch(4)]),
  ].map((c) => [c.id, c]),
);
