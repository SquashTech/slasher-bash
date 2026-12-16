import type { SkillDef } from '../engine/types';

export const SKILLS: Record<string, SkillDef> = Object.fromEntries(
  ([
    // Each friend's own
    { id: 'final_girl', name: 'Second wind', hooks: [{ on: 'lowHealth', effect: { kind: 'heal', amount: 4 } }] },
    { id: 'tackle', name: 'Tackle', hooks: [{ on: 'hit', effect: { kind: 'stunKiller', ms: 500 } }] },
    { id: 'haymaker', name: 'Haymaker', hooks: [{ on: 'battleStart', effect: { kind: 'damageKiller', amount: 3 } }] },
    { id: 'linebacker', name: 'Linebacker', hooks: [{ on: 'carried', effect: { kind: 'taunt' } }] },
    { id: 'hits_back', name: 'Hits back', hooks: [{ on: 'hurt', effect: { kind: 'damageKiller', amount: 1 } }] },
    { id: 'nosy', name: 'Nosy', hooks: [{ on: 'prep', effect: { kind: 'searchDraws', amount: 1 } }] },
    { id: 'rigged', name: 'Rigged it', hooks: [{ on: 'battleStart', effect: { kind: 'blindKiller', swings: 1 } }] },
    { id: 'skater', name: 'On wheels', hooks: [{ on: 'carried', effect: { kind: 'tempo', amount: 20 } }] },
    { id: 'camp_medic', name: 'Camp medic', hooks: [{ on: 'battleStart', effect: { kind: 'healParty', amount: 2 } }] },
    { id: 'lifeguard', name: 'Lifeguard', hooks: [{ on: 'battleStart', effect: { kind: 'healAlly', amount: 4 } }] },
    { id: 'map_nerd', name: 'Read the map', hooks: [{ on: 'prep', effect: { kind: 'cheaper', action: 'travel', amount: 1 } }, { on: 'prep', effect: { kind: 'cheaper', action: 'search', amount: 1 } }] },
    { id: 'mellow', name: 'Mellow', hooks: [{ on: 'battleStart', effect: { kind: 'weakenKiller', amount: 1 } }] },
    // Found in picks
    { id: 'quick_hands', name: 'Quick hands', hooks: [{ on: 'prep', effect: { kind: 'cheaper', action: 'search', amount: 1 } }] },
    { id: 'shortcut', name: 'Knows a shortcut', hooks: [{ on: 'prep', effect: { kind: 'cheaper', action: 'travel', amount: 1 } }] },
    { id: 'smooth_talker', name: 'Smooth talker', hooks: [{ on: 'prep', effect: { kind: 'cheaper', action: 'recruit', amount: 2 } }] },
    { id: 'scrapper', name: 'Scrapper', hooks: [{ on: 'carried', effect: { kind: 'addDamage', amount: 1 } }] },
    { id: 'light_sleeper', name: 'Light sleeper', hooks: [{ on: 'carried', effect: { kind: 'alert' } }] },
    { id: 'night_eyes', name: 'Night eyes', hooks: [{ on: 'carried', effect: { kind: 'light' } }] },
    { id: 'thick_skin', name: 'Thick skin', hooks: [{ on: 'carried', effect: { kind: 'armor', amount: 1 } }] },
    { id: 'trash_talk', name: 'Trash talk', hooks: [{ on: 'carried', effect: { kind: 'taunt' } }] },
    { id: 'good_arm', name: 'Good arm', hooks: [{ on: 'battleStart', effect: { kind: 'damageKiller', amount: 2 } }] },
    { id: 'firebug', name: 'Firebug', hooks: [{ on: 'hit', effect: { kind: 'burnKiller', amount: 1 } }] },
    { id: 'buddy_system', name: 'Buddy system', hooks: [{ on: 'battleStart', effect: { kind: 'healAlly', amount: 2 } }] },
    { id: 'tough_it_out', name: 'Tough it out', hooks: [{ on: 'lowHealth', effect: { kind: 'heal', amount: 3 } }] },
    { id: 'track_star', name: 'Track star', hooks: [{ on: 'carried', effect: { kind: 'tempo', amount: 10 } }] },
    { id: 'stare_down', name: 'Stare him down', hooks: [{ on: 'battleStart', effect: { kind: 'weakenKiller', amount: 1 } }] },
  ] as SkillDef[]).map((s) => [s.id, s]),
);
