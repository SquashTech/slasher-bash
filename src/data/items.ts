import type { ItemDef } from '../engine/types';

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(
  ([
    { id: 'pocket_knife', name: 'Pocket knife', weight: 1, value: 2, icon: 'icon_pocket_knife', blurb: 'Every hit lands a little harder.',
      hooks: [{ on: 'carried', effect: { kind: 'addDamage', amount: 1 } }] },
    { id: 'flashlight', name: 'Flashlight', weight: 1, value: 2, icon: 'icon_flashlight', blurb: 'His first swing goes wide.',
      hooks: [{ on: 'battleStart', effect: { kind: 'blindKiller', swings: 1 } }] },
    { id: 'lighter', name: 'Lighter', weight: 1, value: 2, icon: 'icon_lighter', blurb: 'He burns for the first three rounds.',
      hooks: [{ on: 'battleStart', effect: { kind: 'burnKiller', amount: 1, rounds: 3 } }] },
    { id: 'rope', name: 'Rope', weight: 2, value: 3, icon: 'icon_rope', blurb: 'He loses his first turn.',
      hooks: [{ on: 'battleStart', effect: { kind: 'stunKiller', rounds: 1 } }] },
    { id: 'snack_bar', name: 'Snack bar', weight: 1, value: 1, icon: 'icon_snack_bar', blurb: 'Eaten when things look bad. Heals 3.',
      hooks: [{ on: 'lowHealth', effect: { kind: 'heal', amount: 3 }, consume: true }, { on: 'use', effect: { kind: 'heal', amount: 3 }, consume: true }] },
    { id: 'first_aid', name: 'First aid kit', weight: 2, value: 3, icon: null, blurb: 'Used when things look bad. Heals 5.',
      hooks: [{ on: 'lowHealth', effect: { kind: 'heal', amount: 5 }, consume: true }, { on: 'use', effect: { kind: 'heal', amount: 5 }, consume: true }] },
    { id: 'letterman', name: 'Letterman jacket', weight: 2, value: 3, icon: null, blurb: 'Every slash hurts 1 less.',
      hooks: [{ on: 'carried', effect: { kind: 'armor', amount: 1 } }] },
    { id: 'machete', name: 'Machete', weight: 3, value: 4, icon: null, blurb: 'Every hit lands much harder.',
      hooks: [{ on: 'carried', effect: { kind: 'addDamage', amount: 2 } }] },
    { id: 'fire_axe', name: 'Fire axe', weight: 4, value: 5, icon: null, blurb: 'Every hit lands brutally hard.',
      hooks: [{ on: 'carried', effect: { kind: 'addDamage', amount: 3 } }] },
    { id: 'backpack', name: 'Backpack', weight: 0, value: 4, icon: null, blurb: 'Whoever finds it can carry 3 more.',
      hooks: [{ on: 'pickup', effect: { kind: 'gainCarry', amount: 3 } }] },
    { id: 'duffel', name: 'Duffel bag', weight: 0, value: 3, icon: null, blurb: 'The Pack holds 3 more.',
      hooks: [{ on: 'pickup', effect: { kind: 'gainPack', amount: 3 } }] },
  ] as ItemDef[]).map((i) => [i.id, i]),
);
