import type { SkillDef } from '../engine/types';

export const SKILLS: Record<string, SkillDef> = Object.fromEntries(
  ([
    { id: 'final_girl', name: 'Final girl', blurb: 'Once a fight, when she is badly hurt, she gets back up. Heals 4.',
      hooks: [{ on: 'lowHealth', effect: { kind: 'heal', amount: 4 } }] },
    { id: 'linebacker', name: 'Linebacker', blurb: 'He goes for this one first.',
      hooks: [{ on: 'carried', effect: { kind: 'taunt' } }] },
    { id: 'nosy', name: 'Nosy', blurb: 'Searches turn up the better of two finds.',
      hooks: [{ on: 'prep', effect: { kind: 'searchDraws', amount: 1 } }] },
    { id: 'camp_medic', name: 'Camp medic', blurb: 'Heals everyone 2 when he shows up.',
      hooks: [{ on: 'battleStart', effect: { kind: 'healParty', amount: 2 } }] },
    { id: 'quick_hands', name: 'Quick hands', blurb: 'Searches take a minute less.',
      hooks: [{ on: 'prep', effect: { kind: 'cheaper', action: 'search', amount: 1 } }] },
    { id: 'shortcut', name: 'Knows a shortcut', blurb: 'Getting anywhere takes a minute less.',
      hooks: [{ on: 'prep', effect: { kind: 'cheaper', action: 'travel', amount: 1 } }] },
    { id: 'smooth_talker', name: 'Smooth talker', blurb: 'Talking someone into joining takes 2 minutes less.',
      hooks: [{ on: 'prep', effect: { kind: 'cheaper', action: 'recruit', amount: 2 } }] },
    { id: 'scrapper', name: 'Scrapper', blurb: 'Every hit lands 1 harder.',
      hooks: [{ on: 'carried', effect: { kind: 'addDamage', amount: 1 } }] },
    { id: 'light_sleeper', name: 'Light sleeper', blurb: 'The first swing comes much sooner.',
      hooks: [{ on: 'carried', effect: { kind: 'headStart', amount: 60 } }] },
    { id: 'night_eyes', name: 'Night eyes', blurb: 'Lights up the dark for everyone.',
      hooks: [{ on: 'carried', effect: { kind: 'light' } }] },
    { id: 'thick_skin', name: 'Thick skin', blurb: 'Every slash hurts 1 less.',
      hooks: [{ on: 'carried', effect: { kind: 'armor', amount: 1 } }] },
  ] as SkillDef[]).map((s) => [s.id, s]),
);
