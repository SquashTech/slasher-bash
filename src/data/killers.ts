import type { KillerDef } from '../engine/types';

export const KILLERS: Record<string, KillerDef> = {
  groundskeeper: {
    id: 'groundskeeper',
    name: 'The Groundskeeper',
    sprite: 'groundskeeper_sack',
    attacks: [
      { hp: 12, damage: 3, finale: false },
      { hp: 18, damage: 4, finale: false },
      { hp: 28, damage: 5, finale: true },
    ],
  },
};
