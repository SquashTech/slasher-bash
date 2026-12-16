export interface Pos { x: number; y: number }

export type Trigger = 'battleStart' | 'carried' | 'lowHealth' | 'pickup' | 'use';

export type Effect =
  | { kind: 'addDamage'; amount: number }
  | { kind: 'armor'; amount: number }
  | { kind: 'heal'; amount: number }
  | { kind: 'healParty'; amount: number }
  | { kind: 'stunKiller'; rounds: number }
  | { kind: 'blindKiller'; swings: number }
  | { kind: 'burnKiller'; amount: number; rounds: number }
  | { kind: 'gainCarry'; amount: number }
  | { kind: 'gainPack'; amount: number };

export interface Hook { on: Trigger; effect: Effect; consume?: boolean }

export interface ItemDef {
  id: string;
  name: string;
  weight: number;
  /** Rank used when a searcher draws more than one and keeps the best. */
  value: number;
  icon: string | null;
  blurb: string;
  hooks: Hook[];
}

export interface CharacterDef {
  id: string;
  name: string;
  sprite: string;
  blurb: string;
  hp: number;
  damage: number;
  carry: number;
  /** Draws per search; the best draw is kept. */
  searchDraws: number;
  hooks: Hook[];
}

export interface KillerAttack { hp: number; damage: number; finale: boolean }

export interface KillerDef { id: string; name: string; sprite: string; attacks: KillerAttack[] }

export type TileKind = 'grass' | 'dirt' | 'floor' | 'lake' | 'wall' | 'pine';

export interface LootEntry { item: string | null; weight: number }

export type PlacedDef =
  | { kind: 'container'; id: string; name: string; sprite: string; at: Pos; pulls: number; loot: LootEntry[] }
  | { kind: 'item'; id: string; name: string; sprite: string; at: Pos; item: string }
  | { kind: 'friend'; id: string; at: Pos; character: string };

export interface Costs { walk: number; search: number; take: number; recruit: number; retrieve: number; use: number }

export interface FilmDef {
  id: string;
  title: string;
  cover: string;
  /** Runtime in minutes; the counter counts down from here to the credits. */
  runtime: number;
  /** Time remaining at which he attacks, one per entry of the killer's attacks. */
  marks: number[];
  killer: string;
  lead: string;
  map: string[];
  legend: Record<string, TileKind>;
  start: Pos;
  objects: PlacedDef[];
  costs: Costs;
  slotCap: number;
  packLimit: number;
}

export interface Member {
  id: string;
  hp: number;
  maxHp: number;
  damage: number;
  carry: number;
  pos: Pos;
  items: string[];
  alive: boolean;
}

export interface ObjectState { id: string; pullsLeft: number; floor: string[]; recruited: boolean }

export interface RunState {
  film: string;
  rng: number;
  time: number;
  /** Index of the next attack. */
  attack: number;
  cast: Member[];
  pack: string[];
  packLimit: number;
  objects: Record<string, ObjectState>;
  outcome: 'playing' | 'won' | 'lost';
}

export type Command =
  | { t: 'move'; who: string; to: Pos }
  | { t: 'interact'; who: string; object: string }
  | { t: 'send'; who: string; slot: number }
  | { t: 'retrieve'; who: string; index: number }
  | { t: 'use'; who: string; index: number }
  | { t: 'hand'; who: string; slot: number; to: string }
  | { t: 'wait' };

export type Preview =
  | { ok: true; label: string; cost: number; timeBefore: number; timeAfter: number; path: Pos[]; end: Pos | null; attackAfter: boolean }
  | { ok: false; reason: string };

export type Destination = 'hands' | 'pack' | 'floor';

export interface FighterSnap { id: string; hp: number; maxHp: number }

export type GameEvent =
  | { t: 'moved'; who: string; path: Pos[] }
  | { t: 'spent'; before: number; after: number }
  | { t: 'searched'; who: string; object: string; item: string | null; to: Destination | null }
  | { t: 'took'; who: string; object: string; item: string; to: Destination }
  | { t: 'recruited'; who: string; friend: string }
  | { t: 'sent'; who: string; item: string }
  | { t: 'retrieved'; who: string; item: string }
  | { t: 'used'; who: string; item: string }
  | { t: 'handed'; who: string; to: string; item: string }
  | { t: 'grew'; who: string; item: string; effect: Effect }
  | { t: 'battleStart'; attack: number; finale: boolean; killer: { id: string; hp: number; maxHp: number; damage: number }; party: FighterSnap[] }
  | { t: 'round'; n: number }
  | { t: 'trigger'; who: string; item: string | null; effect: Effect }
  | { t: 'burn'; amount: number; killerHp: number }
  | { t: 'strike'; who: string; amount: number; killerHp: number }
  | { t: 'slash'; target: string; amount: number; hp: number }
  | { t: 'miss'; target: string }
  | { t: 'stunned' }
  | { t: 'healed'; who: string; amount: number; hp: number }
  | { t: 'down'; who: string }
  | { t: 'battleEnd'; outcome: 'fled' | 'killed' | 'dawn' | 'lost'; fallen: string[] };
