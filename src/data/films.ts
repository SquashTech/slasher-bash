import type { FilmDef, LootEntry } from '../engine/types';

const DRAWER: LootEntry[] = [
  { item: null, weight: 3 },
  { item: 'pocket_knife', weight: 3 },
  { item: 'flashlight', weight: 3 },
  { item: 'lighter', weight: 3 },
  { item: 'rope', weight: 2 },
  { item: 'first_aid', weight: 1 },
];

const CRATE: LootEntry[] = [
  { item: null, weight: 3 },
  { item: 'rope', weight: 2 },
  { item: 'flashlight', weight: 2 },
  { item: 'letterman', weight: 2 },
  { item: 'fire_axe', weight: 1 },
  { item: 'backpack', weight: 2 },
  { item: 'duffel', weight: 1 },
];

const FRIDGE: LootEntry[] = [
  { item: null, weight: 2 },
  { item: 'snack_bar', weight: 5 },
  { item: 'first_aid', weight: 1 },
];

export const FILMS: Record<string, FilmDef> = {
  camp_bloodlake: {
    id: 'camp_bloodlake',
    title: 'Camp Bloodlake',
    cover: 'cover_camp_bloodlake',
    runtime: 60,
    marks: [40, 20, 0],
    killer: 'groundskeeper',
    lead: 'nadia',
    map: [
      'LLLLGT',
      'LLGDGG',
      'TGGDGT',
      'WWWFWW',
      'WFFFFW',
      'WFFFFW',
      'WWFWWW',
      'GDDGGT',
      'TGDGGG',
    ],
    legend: { G: 'grass', D: 'dirt', F: 'floor', L: 'lake', W: 'wall', T: 'pine' },
    start: { x: 2, y: 7 },
    objects: [
      { kind: 'friend', id: 'f_penny', at: { x: 2, y: 1 }, character: 'penny' },
      { kind: 'friend', id: 'f_moss', at: { x: 4, y: 5 }, character: 'moss' },
      { kind: 'friend', id: 'f_rex', at: { x: 5, y: 8 }, character: 'rex' },
      { kind: 'item', id: 'table', name: 'Picnic table', sprite: 'table_machete', at: { x: 1, y: 2 }, item: 'machete' },
      { kind: 'container', id: 'drawer', name: 'Drawer', sprite: 'drawer', at: { x: 1, y: 4 }, pulls: 2, loot: DRAWER },
      { kind: 'container', id: 'fridge', name: 'Fridge', sprite: 'fridge', at: { x: 4, y: 4 }, pulls: 2, loot: FRIDGE },
      { kind: 'container', id: 'crate_dock', name: 'Crate', sprite: 'crate', at: { x: 5, y: 1 }, pulls: 2, loot: CRATE },
      { kind: 'container', id: 'crate_path', name: 'Crate', sprite: 'crate', at: { x: 0, y: 7 }, pulls: 1, loot: CRATE },
      { kind: 'container', id: 'drawer_shed', name: 'Drawer', sprite: 'drawer', at: { x: 3, y: 8 }, pulls: 1, loot: DRAWER },
    ],
    costs: { walk: 1, search: 3, take: 1, recruit: 4, retrieve: 1, use: 1 },
    slotCap: 4,
    packLimit: 6,
  },
};

/** Tapes on the shelf that can't be rented yet. */
export const SHELF_EXTRAS = ['cover_dial_tone', 'cover_howl_week', 'cover_lullaby_street', 'cover_shape_of_october', 'cover_the_thaw'];
