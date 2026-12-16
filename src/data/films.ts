import type { FilmDef, LootEntry } from '../engine/types';

const loot = (...pairs: [string | null, number][]): LootEntry[] => pairs.map(([item, weight]) => ({ item, weight }));

const DRAWER = loot([null, 2], ['pocket_knife', 3], ['lighter', 3], ['snack_bar', 2]);
const FRIDGE = loot([null, 2], ['snack_bar', 4], ['first_aid', 1]);
const TACKLE = loot([null, 1], ['pocket_knife', 2], ['road_flare', 2], ['first_aid', 2]);
const BENCH = loot([null, 1], ['fire_axe', 2], ['baseball_bat', 3], ['lighter', 2]);
const LOGS = loot([null, 2], ['lighter', 2], ['road_flare', 3]);
const MEDS = loot([null, 1], ['first_aid', 3], ['snack_bar', 2]);
const LOCKERS = loot([null, 1], ['letterman', 2], ['canoe_paddle', 1], ['road_flare', 2], ['baseball_bat', 2]);
const FIREPLACE = loot([null, 2], ['road_flare', 2], ['lighter', 2], ['fire_axe', 2]);
const TRUNK = loot([null, 1], ['first_aid', 2], ['letterman', 2], ['baseball_bat', 2]);

export const FILMS: Record<string, FilmDef> = {
  camp_bloodlake: {
    id: 'camp_bloodlake',
    title: 'Camp Bloodlake',
    cover: 'cover_camp_bloodlake',
    runtime: 60,
    marks: [40, 20, 0],
    killer: 'groundskeeper',
    lead: 'nadia',
    costs: { search: 3, take: 1, recruit: 4, pick: 2, use: 1 },
    slots: 2,
    skillCap: 2,
    acts: [
      {
        name: 'Check-in',
        start: 'cabin',
        places: [
          { id: 'cabin', name: 'Cabin 4', backdrop: 'cabin', travel: 2, spots: [
            { kind: 'search', id: 'cabin_drawer', name: 'Kitchen drawer', sprite: 'drawer', at: { x: 30, y: 60 }, loot: DRAWER },
            { kind: 'friend', id: 'penny', name: 'Penny', sprite: null, at: { x: 54, y: 74 }, character: 'penny',
              leaves: { at: 50, text: "Penny went to check on a noise. She didn't come back." } },
            { kind: 'item', id: 'stump', name: 'Hatchet in a stump', sprite: null, at: { x: 18, y: 84 }, item: 'hatchet' },
            { kind: 'search', id: 'cabin_fridge', name: 'Fridge', sprite: 'fridge', at: { x: 80, y: 62 }, loot: FRIDGE },
          ] },
          { id: 'dock', name: 'The dock', backdrop: 'lake', travel: 2, spots: [
            { kind: 'friend', id: 'rex', name: 'Rex', sprite: null, at: { x: 42, y: 70 }, character: 'rex' },
            { kind: 'item', id: 'paddle', name: 'Canoe paddle', sprite: null, at: { x: 76, y: 78 }, item: 'canoe_paddle' },
            { kind: 'search', id: 'tackle', name: 'Tackle box', sprite: 'crate', at: { x: 20, y: 80 }, loot: TACKLE },
          ] },
          { id: 'shed', name: 'Tool shed', backdrop: 'shed', travel: 3, spots: [
            { kind: 'item', id: 'shed_machete', name: 'Machete on the bench', sprite: 'table_machete', at: { x: 34, y: 70 }, item: 'machete',
              leaves: { at: 44, text: 'He took the machete from the shed.' } },
            { kind: 'search', id: 'bench', name: 'Workbench', sprite: 'crate', at: { x: 72, y: 72 }, loot: BENCH },
          ] },
          { id: 'office', name: 'Camp office', backdrop: 'hall', travel: 3, spots: [
            { kind: 'pick', id: 'handbook', name: "Counselor's handbook", sprite: null, at: { x: 30, y: 68 },
              offers: [{ skill: 'quick_hands' }, { skill: 'shortcut' }, { skill: 'scrapper' }] },
            { kind: 'pick', id: 'lost_found', name: 'Lost and found', sprite: 'crate', at: { x: 70, y: 72 },
              offers: [{ item: 'letterman' }, { item: 'flashlight' }, { item: 'slingshot' }] },
          ] },
        ],
      },
      {
        name: 'Lights out',
        start: 'campfire',
        places: [
          { id: 'campfire', name: 'Campfire', backdrop: 'fire', travel: 2, spots: [
            { kind: 'search', id: 'logs', name: 'Log basket', sprite: 'crate', at: { x: 18, y: 72 }, loot: LOGS },
            { kind: 'pick', id: 'stories', name: 'Ghost stories', sprite: null, at: { x: 46, y: 56 },
              offers: [{ skill: 'night_eyes' }, { skill: 'light_sleeper' }, { skill: 'smooth_talker' }] },
            { kind: 'item', id: 'marshmallows', name: 'Marshmallows', sprite: null, at: { x: 78, y: 80 }, item: 'snack_bar' },
            { kind: 'search', id: 'camp_cooler', name: 'Cooler', sprite: 'fridge', at: { x: 80, y: 58 }, loot: FRIDGE },
          ] },
          { id: 'infirmary', name: 'Infirmary', backdrop: 'hall', travel: 3, spots: [
            { kind: 'friend', id: 'moss', name: 'Moss', sprite: null, at: { x: 40, y: 70 }, character: 'moss',
              leaves: { at: 30, text: "Moss locked himself in the supply closet and won't come out." } },
            { kind: 'search', id: 'meds', name: 'Medicine cabinet', sprite: 'fridge', at: { x: 76, y: 62 }, loot: MEDS },
          ] },
          { id: 'boathouse', name: 'Boathouse', backdrop: 'lake', travel: 3, spots: [
            { kind: 'item', id: 'hook_light', name: 'Flashlight on a hook', sprite: null, at: { x: 24, y: 62 }, item: 'flashlight' },
            { kind: 'search', id: 'lockers', name: 'Lifeguard lockers', sprite: 'crate', at: { x: 66, y: 74 }, loot: LOCKERS },
          ] },
          { id: 'range', name: 'Archery range', backdrop: 'woods', travel: 3, spots: [
            { kind: 'pick', id: 'rack', name: 'Equipment rack', sprite: 'crate', at: { x: 30, y: 72 },
              offers: [{ item: 'fire_axe' }, { item: 'baseball_bat' }, { item: 'hunting_knife' }] },
            { kind: 'search', id: 'targets', name: 'Behind the targets', sprite: 'crate', at: { x: 74, y: 66 }, loot: LOCKERS },
          ] },
        ],
      },
      {
        name: 'Last stand',
        start: 'lodge',
        places: [
          { id: 'lodge', name: 'Main lodge', backdrop: 'hall', travel: 2, spots: [
            { kind: 'search', id: 'fireplace', name: 'Fireplace', sprite: 'crate', at: { x: 24, y: 74 }, loot: FIREPLACE },
            { kind: 'item', id: 'trophy', name: 'Trophy case', sprite: null, at: { x: 72, y: 64 }, item: 'hunting_knife' },
            { kind: 'search', id: 'pantry', name: 'Pantry', sprite: 'fridge', at: { x: 48, y: 62 }, loot: FRIDGE },
          ] },
          { id: 'generator', name: 'Generator shed', backdrop: 'shed', travel: 3, spots: [
            { kind: 'item', id: 'gas', name: 'Gas can', sprite: null, at: { x: 28, y: 78 }, item: 'gas_can',
              leaves: { at: 10, text: 'The generator coughed back to life. The gas can is empty.' } },
            { kind: 'pick', id: 'plan', name: 'Last-ditch plan', sprite: null, at: { x: 66, y: 68 },
              offers: [{ skill: 'thick_skin' }, { skill: 'light_sleeper' }, { skill: 'scrapper' }] },
            { kind: 'search', id: 'toolbox', name: 'Toolbox', sprite: 'crate', at: { x: 80, y: 82 }, loot: BENCH },
          ] },
          { id: 'bunkhouse', name: 'Bunkhouse', backdrop: 'cabin', travel: 3, spots: [
            { kind: 'search', id: 'footlocker', name: 'Footlocker', sprite: 'crate', at: { x: 34, y: 76 }, loot: TRUNK },
            { kind: 'search', id: 'bunks', name: 'Under the bunks', sprite: 'drawer', at: { x: 72, y: 70 }, loot: DRAWER },
            { kind: 'pick', id: 'stash', name: "Somebody's stash", sprite: null, at: { x: 20, y: 64 },
              offers: [{ item: 'first_aid' }, { item: 'road_flare' }, { item: 'letterman' }] },
            { kind: 'search', id: 'duffel', name: "Counselor's duffel", sprite: 'crate', at: { x: 52, y: 84 }, loot: TACKLE },
          ] },
        ],
      },
    ],
  },
};

/** Tapes on the shelf that can't be rented yet. */
export const SHELF_EXTRAS = ['cover_dial_tone', 'cover_howl_week', 'cover_lullaby_street', 'cover_shape_of_october', 'cover_the_thaw'];
