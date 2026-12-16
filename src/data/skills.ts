import type { SkillDef } from '../engine/types';

export const SKILLS: Record<string, SkillDef> = Object.fromEntries(
  ([
    { id: 'final_girl', name: 'Second wind',
      hooks: [{ on: 'lowHealth', effect: { kind: 'heal', amount: 4 } }] },
    { id: 'linebacker', name: 'Linebacker',
      hooks: [{ on: 'carried', effect: { kind: 'taunt' } }] },
    { id: 'nosy', name: 'Nosy',
      hooks: [{ on: 'prep', effect: { kind: 'searchDraws', amount: 1 } }] },
    { id: 'camp_medic', name: 'Camp medic',
      hooks: [{ on: 'battleStart', effect: { kind: 'healParty', amount: 2 } }] },
    { id: 'quick_hands', name: 'Quick hands',
      hooks: [{ on: 'prep', effect: { kind: 'cheaper', action: 'search', amount: 1 } }] },
    { id: 'shortcut', name: 'Knows a shortcut',
      hooks: [{ on: 'prep', effect: { kind: 'cheaper', action: 'travel', amount: 1 } }] },
    { id: 'smooth_talker', name: 'Smooth talker',
      hooks: [{ on: 'prep', effect: { kind: 'cheaper', action: 'recruit', amount: 2 } }] },
    { id: 'scrapper', name: 'Scrapper',
      hooks: [{ on: 'carried', effect: { kind: 'addDamage', amount: 1 } }] },
    { id: 'light_sleeper', name: 'Light sleeper',
      hooks: [{ on: 'carried', effect: { kind: 'alert' } }] },
    { id: 'night_eyes', name: 'Night eyes',
      hooks: [{ on: 'carried', effect: { kind: 'light' } }] },
    { id: 'thick_skin', name: 'Thick skin',
      hooks: [{ on: 'carried', effect: { kind: 'armor', amount: 1 } }] },
  ] as SkillDef[]).map((s) => [s.id, s]),
);
