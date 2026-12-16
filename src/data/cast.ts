import type { CharacterDef } from '../engine/types';

export const CAST: Record<string, CharacterDef> = Object.fromEntries(
  ([
    { id: 'nadia', name: 'Nadia', sprite: 'nadia', archetype: 'Final girl', role: 'lead', hp: 10, damage: 2, interval: 2000, skill: 'final_girl' },
    { id: 'rex', name: 'Rex', sprite: 'rex', archetype: 'Jock', role: 'heavy', hp: 11, damage: 5, interval: 3200, skill: 'tackle' },
    { id: 'tammy', name: 'Tammy', sprite: 'tammy', archetype: 'Farm girl', role: 'heavy', hp: 12, damage: 4, interval: 2800, skill: 'haymaker' },
    { id: 'earl', name: 'Earl', sprite: 'earl', archetype: 'Handyman', role: 'tank', hp: 16, damage: 2, interval: 2600, skill: 'linebacker' },
    { id: 'bruno', name: 'Bruno', sprite: 'bruno', archetype: 'Biker', role: 'tank', hp: 15, damage: 3, interval: 2800, skill: 'hits_back' },
    { id: 'penny', name: 'Penny', sprite: 'penny', archetype: 'Snoop', role: 'quick', hp: 7, damage: 1, interval: 1200, skill: 'nosy' },
    { id: 'skip', name: 'Skip', sprite: 'skip', archetype: 'Prankster', role: 'quick', hp: 6, damage: 1, interval: 1000, skill: 'rigged' },
    { id: 'dee', name: 'Dee', sprite: 'dee', archetype: 'Roller girl', role: 'quick', hp: 7, damage: 1, interval: 1100, skill: 'skater' },
    { id: 'moss', name: 'Moss', sprite: 'moss', archetype: 'Counselor', role: 'support', hp: 9, damage: 2, interval: 2200, skill: 'camp_medic' },
    { id: 'wendy', name: 'Wendy', sprite: 'wendy', archetype: 'Lifeguard', role: 'support', hp: 9, damage: 1, interval: 2000, skill: 'lifeguard' },
    { id: 'gus', name: 'Gus', sprite: 'gus', archetype: 'Nerd', role: 'support', hp: 7, damage: 1, interval: 2000, skill: 'map_nerd' },
    { id: 'lou', name: 'Lou', sprite: 'lou', archetype: 'Stoner', role: 'support', hp: 9, damage: 2, interval: 2400, skill: 'mellow' },
  ] as CharacterDef[]).map((c) => [c.id, c]),
);
