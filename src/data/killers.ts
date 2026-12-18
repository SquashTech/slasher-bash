import type { KillerDef, MarkDef } from '../engine/types';

const r = (...pairs: [number, number][]): MarkDef[] => pairs.map(([beat, damage]) => ({ beat, damage }));

export const KILLERS: Record<string, KillerDef> = {
  groundskeeper: {
    id: 'groundskeeper',
    name: 'The Groundskeeper',
    sprite: 'groundskeeper_sack',
    hp: 75,
    notches: [60, 35],
    attacks: [
      { armor: 0, dark: false, finale: false, tell: 'He comes with the machete',
        rounds: [r([4, 2], [7, 2]), r([3, 2], [6, 3]), r([2, 2], [5, 2], [8, 2])] },
      { armor: 0, dark: true, finale: false, tell: "The power's out. Without a light, everyone's a beat slower",
        rounds: [r([3, 3], [6, 3]), r([2, 3], [5, 3], [8, 2]), r([4, 4], [5, 3])] },
      { armor: 1, dark: false, finale: true, tell: "He's in the welding mask. Every hit lands 1 softer",
        rounds: [
          r([3, 3], [7, 4]),
          r([2, 3], [5, 4], [8, 3]),
          r([4, 4], [5, 4], [8, 4]),
          r([2, 4], [3, 4], [6, 5], [8, 4]),
          r([1, 4], [4, 5], [5, 5], [8, 5]),
          r([2, 5], [3, 5], [5, 6], [7, 5], [8, 5]),
        ] },
    ],
  },
};
