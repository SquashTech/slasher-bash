import type { Effect, Hook, SkillDef, Trigger } from '../engine/types';

const on = (t: Trigger, effect: Effect): Hook => ({ on: t, effect });
const skill = (id: string, name: string, ...hooks: Hook[]): SkillDef => ({ id, name, hooks });

export const SKILLS: Record<string, SkillDef> = Object.fromEntries(
  [
    // Each character's own
    skill('final_girl', 'Second wind', on('lowHealth', { kind: 'heal', amount: 4 })),
    skill('tackle', 'Tackle', on('act', { kind: 'stagger', amount: 1 })),
    skill('haymaker', 'Haymaker', on('fightStart', { kind: 'hit', amount: 3 })),
    skill('linebacker', 'Linebacker', on('passive', { kind: 'loud' })),
    skill('hits_back', 'Hits back', on('hurt', { kind: 'hit', amount: 2 })),
    skill('nosy', 'Nosy', on('prep', { kind: 'searchDraws', amount: 1 })),
    skill('rigged', 'Rigged it', on('fightStart', { kind: 'blind', amount: 1 })),
    skill('skater', 'On wheels', on('passive', { kind: 'alert' })),
    skill('camp_medic', 'Camp medic', on('act', { kind: 'patch', amount: 1 })),
    skill('lifeguard', 'Lifeguard', on('roundStart', { kind: 'patch', amount: 2 })),
    skill('map_nerd', 'Read the map', on('prep', { kind: 'cheaper', action: 'travel', amount: 1 }), on('prep', { kind: 'cheaper', action: 'search', amount: 1 })),
    skill('mellow', 'Mellow', on('fightStart', { kind: 'weaken', amount: 1 })),
    // Found in picks
    skill('quick_hands', 'Quick hands', on('prep', { kind: 'cheaper', action: 'search', amount: 1 })),
    skill('shortcut', 'Knows a shortcut', on('prep', { kind: 'cheaper', action: 'travel', amount: 1 })),
    skill('smooth_talker', 'Smooth talker', on('prep', { kind: 'cheaper', action: 'recruit', amount: 2 })),
    skill('scrapper', 'Scrapper', on('passive', { kind: 'strong', amount: 1 })),
    skill('light_sleeper', 'Light sleeper', on('passive', { kind: 'alert' })),
    skill('night_eyes', 'Night eyes', on('passive', { kind: 'light' })),
    skill('thick_skin', 'Thick skin', on('passive', { kind: 'guard', amount: 1 })),
    skill('trash_talk', 'Trash talk', on('passive', { kind: 'loud' })),
    skill('good_arm', 'Good arm', on('fightStart', { kind: 'hit', amount: 3 })),
    skill('firebug', 'Firebug', on('act', { kind: 'burn', amount: 1 })),
    skill('buddy_system', 'Buddy system', on('roundStart', { kind: 'patch', amount: 1 })),
    skill('tough_it_out', 'Tough it out', on('lowHealth', { kind: 'heal', amount: 3 })),
    skill('track_star', 'Track star', on('passive', { kind: 'strong', amount: 1 })),
    skill('stare_down', 'Stare him down', on('fightStart', { kind: 'weaken', amount: 1 })),
  ].map((s) => [s.id, s]),
);
