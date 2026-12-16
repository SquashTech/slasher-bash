import type { CharacterDef } from '../engine/types';

export const CAST: Record<string, CharacterDef> = Object.fromEntries(
  ([
    { id: 'nadia', name: 'Nadia', sprite: 'nadia', blurb: 'The final girl. If she falls, the film is over.',
      hp: 10, damage: 2, interval: 2000, skill: 'final_girl' },
    { id: 'rex', name: 'Rex', sprite: 'rex', blurb: 'Swings slow and hits hard.',
      hp: 14, damage: 4, interval: 3000, skill: 'linebacker' },
    { id: 'penny', name: 'Penny', sprite: 'penny', blurb: 'Quick, light hits. Finds the good stuff.',
      hp: 7, damage: 1, interval: 1200, skill: 'nosy' },
    { id: 'moss', name: 'Moss', sprite: 'moss', blurb: 'Patches everyone up.',
      hp: 9, damage: 2, interval: 2200, skill: 'camp_medic' },
  ] as CharacterDef[]).map((c) => [c.id, c]),
);
