import type { KillerDef } from '../engine/types';

export const KILLERS: Record<string, KillerDef> = {
  groundskeeper: {
    id: 'groundskeeper',
    name: 'The Groundskeeper',
    sprite: 'groundskeeper_sack',
    attacks: [
      { hp: 18, damage: 3, interval: 2500, armor: 0, dark: false, finale: false, lasts: 25000,
        tell: 'He comes with the machete' },
      { hp: 26, damage: 4, interval: 2400, armor: 0, dark: true, finale: false, lasts: 30000,
        tell: "The power's out. Without a light, everyone swings slower" },
      { hp: 36, damage: 5, interval: 2200, armor: 1, dark: false, finale: true, lasts: 40000,
        tell: "He's in the welding mask. Every hit lands 1 softer" },
    ],
  },
};
