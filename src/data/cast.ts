import type { CharacterDef } from '../engine/types';

export const CAST: Record<string, CharacterDef> = Object.fromEntries(
  ([
    { id: 'nadia', name: 'Nadia', sprite: 'nadia', archetype: 'Final girl', role: 'lead',
      hp: 10, damage: 2, interval: 2000, skill: 'final_girl' },
    { id: 'rex', name: 'Rex', sprite: 'rex', archetype: 'Jock', role: 'heavy',
      hp: 14, damage: 4, interval: 3000, skill: 'linebacker' },
    { id: 'penny', name: 'Penny', sprite: 'penny', archetype: 'Snoop', role: 'quick',
      hp: 7, damage: 1, interval: 1200, skill: 'nosy' },
    { id: 'moss', name: 'Moss', sprite: 'moss', archetype: 'Counselor', role: 'support',
      hp: 9, damage: 2, interval: 2200, skill: 'camp_medic' },
  ] as CharacterDef[]).map((c) => [c.id, c]),
);
