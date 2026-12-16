import type { CharacterDef } from '../engine/types';

export const CAST: Record<string, CharacterDef> = Object.fromEntries(
  ([
    { id: 'nadia', name: 'Nadia', sprite: 'nadia', blurb: 'The final girl. If she falls, the film is over.',
      hp: 10, damage: 2, carry: 5, searchDraws: 1, hooks: [] },
    { id: 'rex', name: 'Rex', sprite: 'rex', blurb: 'Strong. Carries a lot.',
      hp: 12, damage: 3, carry: 8, searchDraws: 1, hooks: [] },
    { id: 'penny', name: 'Penny', sprite: 'penny', blurb: 'Light on her feet. Finds the good stuff.',
      hp: 7, damage: 1, carry: 4, searchDraws: 2, hooks: [] },
    { id: 'moss', name: 'Moss', sprite: 'moss', blurb: 'Patches everyone up when he shows up.',
      hp: 8, damage: 2, carry: 5, searchDraws: 1, hooks: [{ on: 'battleStart', effect: { kind: 'healParty', amount: 2 } }] },
  ] as CharacterDef[]).map((c) => [c.id, c]),
);
