import type { Effect, Hook, ItemDef, Tag } from '../engine/types';

const carried = (effect: Effect): Hook => ({ on: 'carried', effect });
const hit = (amount: number) => carried({ kind: 'addDamage', amount });
const swing = (amount: number) => carried({ kind: 'tempo', amount });
const guard = (amount: number) => carried({ kind: 'armor', amount });
const loud = carried({ kind: 'taunt' });
const alert = carried({ kind: 'alert' });
const light = carried({ kind: 'light' });

const opening = (effect: Effect): Hook => ({ on: 'battleStart', effect });
const onHit = (effect: Effect): Hook => ({ on: 'hit', effect });
const whenHurt = (effect: Effect): Hook => ({ on: 'hurt', effect });
const closeCall = (effect: Effect): Hook => ({ on: 'lowHealth', effect, consume: true });
const use = (effect: Effect): Hook => ({ on: 'use', effect, consume: true });

const burn = (amount: number): Effect => ({ kind: 'burnKiller', amount });
const stagger = (seconds: number): Effect => ({ kind: 'stunKiller', ms: seconds * 1000 });
const blind = (swings: number): Effect => ({ kind: 'blindKiller', swings });
const blast = (amount: number): Effect => ({ kind: 'damageKiller', amount });
const weaken = (amount: number): Effect => ({ kind: 'weakenKiller', amount });
const heal = (amount: number): Effect => ({ kind: 'heal', amount });
const healAll = (amount: number): Effect => ({ kind: 'healParty', amount });
const patch = (amount: number): Effect => ({ kind: 'healAlly', amount });

const item = (id: string, name: string, tier: number, tags: Tag[], hooks: Hook[], icon: string | null = null): ItemDef =>
  ({ id, name, tier, tags, hooks, icon });

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(
  [
    // Tier 1
    item('pocket_knife', 'Pocket knife', 1, ['blade'], [hit(1), swing(15)], 'icon_pocket_knife'),
    item('screwdriver', 'Screwdriver', 1, ['blade'], [hit(1)]),
    item('frying_pan', 'Frying pan', 1, ['blunt'], [hit(1), onHit(stagger(0.2))]),
    item('flashlight', 'Flashlight', 1, ['light'], [light, opening(blind(1))], 'icon_flashlight'),
    item('lighter', 'Lighter', 1, ['light', 'fire'], [light, onHit(burn(1))], 'icon_lighter'),
    item('lantern', 'Lantern', 1, ['light'], [light]),
    item('bug_spray', 'Bug spray', 1, ['throw'], [opening(blind(1))]),
    item('air_horn', 'Air horn', 1, ['throw'], [opening(stagger(2))]),
    item('firecrackers', 'Firecrackers', 1, ['throw', 'fire'], [opening(blast(3))]),
    item('trash_lid', 'Trash can lid', 1, ['gear'], [guard(1), loud]),
    item('snack_bar', 'Snack bar', 1, ['food'], [use(heal(4)), closeCall(heal(3))], 'icon_snack_bar'),
    item('soda', 'Can of soda', 1, ['food'], [use(heal(3))]),
    item('bandages', 'Bandages', 1, ['meds'], [use(heal(3)), closeCall(heal(2))]),
    // Tier 2
    item('hatchet', 'Hatchet', 2, ['blade'], [hit(2)]),
    item('pitchfork', 'Pitchfork', 2, ['blade'], [hit(3), swing(-15)]),
    item('baseball_bat', 'Baseball bat', 2, ['blunt'], [hit(1), onHit(stagger(0.4))]),
    item('canoe_paddle', 'Canoe paddle', 2, ['blunt'], [hit(1), guard(1)]),
    item('golf_club', 'Golf club', 2, ['blunt'], [hit(1), swing(20)]),
    item('nunchucks', 'Nunchucks', 2, ['blunt'], [swing(25), onHit(stagger(0.2))]),
    item('slingshot', 'Slingshot', 2, ['throw'], [swing(40)]),
    item('cherry_bombs', 'Cherry bombs', 2, ['throw', 'fire'], [opening(blast(5))]),
    item('camera', 'Instant camera', 2, ['throw', 'light'], [opening(blind(2))]),
    item('road_flare', 'Road flare', 2, ['light', 'fire'], [light, opening(burn(4))]),
    item('headlamp', 'Headlamp', 2, ['light', 'gear'], [light, swing(10)]),
    item('letterman', 'Letterman jacket', 2, ['gear'], [guard(1)]),
    item('catchers_mask', "Catcher's mask", 2, ['gear'], [guard(2)]),
    item('football_pads', 'Football pads', 2, ['gear'], [guard(2), loud]),
    item('studded_jacket', 'Studded jacket', 2, ['gear'], [guard(1), whenHurt(blast(1))]),
    item('whistle', "Coach's whistle", 2, ['gear'], [opening(weaken(1))]),
    item('thermos', 'Thermos of coffee', 2, ['food'], [alert, swing(10)]),
    item('canteen', 'Canteen', 2, ['food'], [opening(heal(2))]),
    item('soda_cooler', 'Cooler of sodas', 2, ['food'], [use(healAll(2))]),
    item('first_aid', 'First aid kit', 2, ['meds'], [use(heal(8)), closeCall(heal(6))]),
    item('smelling_salts', 'Smelling salts', 2, ['meds'], [closeCall(heal(5))]),
    // Tier 3
    item('machete', 'Machete', 3, ['blade'], [hit(3)]),
    item('hunting_knife', 'Hunting knife', 3, ['blade'], [hit(2), swing(15)]),
    item('fire_axe', 'Fire axe', 3, ['blade'], [hit(5), swing(-30)]),
    item('chainsaw', 'Chainsaw', 3, ['blade'], [hit(2), swing(30)]),
    item('sledgehammer', 'Sledgehammer', 3, ['blunt'], [hit(6), swing(-40)]),
    item('gas_can', 'Gas can', 3, ['fire'], [opening(burn(5))]),
    item('molotov', 'Molotov', 3, ['fire', 'throw'], [opening(burn(6))]),
    item('flare_gun', 'Flare gun', 3, ['fire', 'light'], [light, opening(blast(4)), opening(burn(3))]),
    item('spear_gun', 'Spear gun', 3, ['throw'], [opening(blast(8))]),
    item('bear_trap', 'Bear trap', 3, ['gear'], [opening(stagger(3)), opening(blast(2))]),
    item('medic_bag', 'Medic bag', 3, ['meds'], [onHit(patch(1))]),
  ].map((i) => [i.id, i]),
);
