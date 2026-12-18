import type { Draw, FilmDef, LootEntry, Tag } from '../engine/types';

const loot = (...pairs: [string | Draw | null, number][]): LootEntry[] => pairs.map(([item, weight]) => ({ item, weight }));
const d = (tier: number, ...tags: Tag[]): Draw => ({ tier, tags });

const DRAWER = loot([null, 2], [d(1, 'blade', 'light'), 3], [d(1, 'food'), 2], [d(1, 'throw'), 2]);
const FRIDGE = loot([null, 2], [d(1, 'food'), 4], [d(2, 'food', 'meds'), 1]);
const TACKLE = loot([null, 1], [d(1, 'blade'), 2], [d(2, 'throw', 'fire'), 2], [d(2, 'meds'), 1]);
const BENCH = loot([null, 1], [d(2, 'blade', 'blunt'), 3], [d(3, 'blade', 'blunt'), 1], [d(1, 'fire'), 1]);
const LOGS = loot([null, 2], [d(1, 'fire', 'light'), 2], [d(2, 'fire', 'light'), 2]);
const MEDS = loot([null, 1], [d(1, 'meds'), 2], [d(2, 'meds'), 2]);
const LOCKERS = loot([null, 1], [d(2, 'gear'), 3], [d(2, 'blunt'), 2], [d(2, 'light'), 1]);
const FIREPLACE = loot([null, 2], [d(2, 'fire'), 2], [d(2, 'blade', 'blunt'), 2], [d(3, 'fire'), 1]);
const TRUNK = loot([null, 1], [d(2, 'meds'), 2], [d(2, 'gear'), 2], [d(2, 'throw'), 2]);

export const FILMS: Record<string, FilmDef> = {
  camp_bloodlake: {
    id: 'camp_bloodlake',
    title: 'Camp Bloodlake',
    cover: 'cover_camp_bloodlake',
    runtime: 60,
    marks: [40, 20, 0],
    killer: 'groundskeeper',
    lead: 'nadia',
    friends: ['rex', 'tammy', 'earl', 'bruno', 'penny', 'skip', 'dee', 'moss', 'wendy', 'gus', 'lou'],
    deck: ['shove', 'shove', 'shove', 'duck', 'duck', 'duck', 'scream'],
    costs: { search: 4, take: 1, recruit: 4, pick: 2, use: 1, setup: 4, trash: 4 },
    skillCap: 2,
    dawn: 6,
    acts: [
      {
        name: 'Check-in',
        start: 'cabin',
        places: [
          { id: 'cabin', name: 'Cabin 4', backdrop: 'cabin', travel: 2, spots: [
            { kind: 'search', id: 'cabin_drawer', name: 'Kitchen drawer', sprite: 'drawer', at: { x: 30, y: 60 }, loot: DRAWER },
            { kind: 'friend', id: 'cabin_friend', name: 'Someone', sprite: null, at: { x: 54, y: 74 },
              leaves: { at: 50, text: "{name} went to check on a noise and didn't come back." } },
            { kind: 'item', id: 'stump', name: 'Hatchet in a stump', sprite: null, at: { x: 18, y: 84 }, item: 'hatchet' },
            { kind: 'search', id: 'cabin_fridge', name: 'Fridge', sprite: 'fridge', at: { x: 80, y: 62 }, loot: FRIDGE },
            { kind: 'trash', id: 'cabin_trash', name: 'Trash can', sprite: 'trash_can', at: { x: 74, y: 86 } },
          ] },
          { id: 'dock', name: 'The dock', backdrop: 'lake', travel: 2, spots: [
            { kind: 'friend', id: 'dock_friend', name: 'Someone', sprite: null, at: { x: 42, y: 70 } },
            { kind: 'item', id: 'paddle', name: 'Canoe paddle', sprite: null, at: { x: 76, y: 78 }, item: 'canoe_paddle' },
            { kind: 'search', id: 'tackle', name: 'Tackle box', sprite: 'crate', at: { x: 20, y: 80 }, loot: TACKLE },
          ] },
          { id: 'shed', name: 'Tool shed', backdrop: 'shed', travel: 3, spots: [
            { kind: 'item', id: 'shed_machete', name: 'Machete on the bench', sprite: 'table_machete', at: { x: 34, y: 70 }, item: 'machete',
              leaves: { at: 44, text: 'He took the machete from the shed.' } },
            { kind: 'search', id: 'bench', name: 'Workbench', sprite: 'crate', at: { x: 72, y: 72 }, loot: BENCH },
          ] },
          { id: 'office', name: 'Camp office', backdrop: 'hall', travel: 3, spots: [
            { kind: 'pick', id: 'handbook', name: "Counselor's handbook", sprite: null, at: { x: 26, y: 70 },
              offers: { mixed: d(1, 'gear', 'meds', 'throw'), count: 1, skills: 2 } },
            { kind: 'setup', id: 'payphone', name: 'Payphone', sprite: 'payphone', at: { x: 50, y: 56 }, verb: 'Call the sheriff', setup: { dawn: 1 } },
            { kind: 'pick', id: 'lost_found', name: 'Lost and found', sprite: 'crate', at: { x: 74, y: 72 },
              offers: { cards: d(2, 'gear', 'light', 'throw'), count: 3 } },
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
              offers: { mixed: d(2, 'fire', 'light'), count: 1, skills: 2 } },
            { kind: 'item', id: 'marshmallows', name: 'Marshmallows', sprite: null, at: { x: 78, y: 80 }, item: 'snack_bar' },
            { kind: 'search', id: 'camp_cooler', name: 'Cooler', sprite: 'fridge', at: { x: 80, y: 58 }, loot: FRIDGE },
          ] },
          { id: 'infirmary', name: 'Infirmary', backdrop: 'hall', travel: 3, spots: [
            { kind: 'friend', id: 'infirmary_friend', name: 'Someone', sprite: null, at: { x: 40, y: 70 },
              leaves: { at: 30, text: "{name} locked the supply closet from the inside and won't come out." } },
            { kind: 'search', id: 'meds', name: 'Medicine cabinet', sprite: 'fridge', at: { x: 76, y: 62 }, loot: MEDS },
          ] },
          { id: 'boathouse', name: 'Boathouse', backdrop: 'lake', travel: 3, spots: [
            { kind: 'item', id: 'hook_light', name: 'Flashlight on a hook', sprite: null, at: { x: 24, y: 62 }, item: 'flashlight' },
            { kind: 'friend', id: 'boathouse_friend', name: 'Someone', sprite: null, at: { x: 48, y: 54 } },
            { kind: 'search', id: 'lockers', name: 'Lifeguard lockers', sprite: 'crate', at: { x: 66, y: 74 }, loot: LOCKERS },
          ] },
          { id: 'range', name: 'Archery range', backdrop: 'woods', travel: 3, spots: [
            { kind: 'pick', id: 'rack', name: 'Equipment rack', sprite: 'crate', at: { x: 30, y: 72 },
              offers: { cards: d(3, 'blade', 'blunt'), count: 3 } },
            { kind: 'setup', id: 'trail', name: 'The trail', sprite: 'tripwire', at: { x: 52, y: 84 }, verb: 'String a tripwire',
              setup: { trap: [{ kind: 'stagger', amount: 3 }, { kind: 'hit', amount: 3 }] } },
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
            { kind: 'setup', id: 'doors', name: 'Lodge doors', sprite: 'planks', at: { x: 86, y: 82 }, verb: 'Barricade the doors',
              setup: { trap: [{ kind: 'weaken', amount: 1 }, { kind: 'blind', amount: 1 }] } },
          ] },
          { id: 'generator', name: 'Generator shed', backdrop: 'shed', travel: 3, spots: [
            { kind: 'item', id: 'gas', name: 'Gas can', sprite: null, at: { x: 28, y: 78 }, item: 'gas_can',
              leaves: { at: 10, text: 'The generator coughed back to life. The gas can is empty.' } },
            { kind: 'pick', id: 'plan', name: 'Last-ditch plan', sprite: null, at: { x: 66, y: 68 },
              offers: { mixed: d(3, 'fire', 'gear'), count: 1, skills: 2 } },
            { kind: 'setup', id: 'radio', name: 'CB radio', sprite: 'cb_radio', at: { x: 46, y: 52 }, verb: 'Fix the radio', setup: { dawn: 1 } },
            { kind: 'search', id: 'toolbox', name: 'Toolbox', sprite: 'crate', at: { x: 80, y: 82 }, loot: BENCH },
          ] },
          { id: 'bunkhouse', name: 'Bunkhouse', backdrop: 'cabin', travel: 3, spots: [
            { kind: 'search', id: 'footlocker', name: 'Footlocker', sprite: 'crate', at: { x: 34, y: 76 }, loot: TRUNK },
            { kind: 'search', id: 'bunks', name: 'Under the bunks', sprite: 'drawer', at: { x: 72, y: 70 }, loot: DRAWER },
            { kind: 'pick', id: 'stash', name: "Somebody's stash", sprite: null, at: { x: 20, y: 64 },
              offers: { cards: d(3, 'fire', 'throw', 'meds', 'gear'), count: 3 } },
            { kind: 'friend', id: 'bunk_friend', name: 'Someone', sprite: null, at: { x: 54, y: 58 } },
            { kind: 'search', id: 'duffel', name: "Counselor's duffel", sprite: 'crate', at: { x: 52, y: 84 }, loot: TACKLE },
            { kind: 'trash', id: 'bunk_trash', name: 'Trash can', sprite: 'trash_can', at: { x: 84, y: 88 } },
          ] },
        ],
      },
    ],
  },
};

/** Tapes on the shelf that can't be rented yet. */
export const SHELF_EXTRAS = ['cover_dial_tone', 'cover_howl_week', 'cover_lullaby_street', 'cover_shape_of_october', 'cover_the_thaw'];
