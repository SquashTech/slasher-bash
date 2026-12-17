/** `hurt` fires each time he slashes them and they are still standing. */
export type Trigger = 'carried' | 'battleStart' | 'hit' | 'hurt' | 'lowHealth' | 'use' | 'prep';

export type Effect =
  | { kind: 'addDamage'; amount: number }
  /** Percent faster swings; negative is slower. */
  | { kind: 'tempo'; amount: number }
  | { kind: 'armor'; amount: number }
  /** The first swing comes right away. */
  | { kind: 'alert' }
  | { kind: 'light' }
  | { kind: 'taunt' }
  | { kind: 'heal'; amount: number }
  | { kind: 'healParty'; amount: number }
  /** Heals the most hurt friend, or themselves when no one else is hurt. */
  | { kind: 'healAlly'; amount: number }
  /** Straight off his health, through any armor. */
  | { kind: 'damageKiller'; amount: number }
  /** His slashes take this much less for the rest of the fight. */
  | { kind: 'weakenKiller'; amount: number }
  | { kind: 'stunKiller'; ms: number }
  | { kind: 'blindKiller'; swings: number }
  /** He takes this much, then one less each second. Burns stack. */
  | { kind: 'burnKiller'; amount: number }
  | { kind: 'searchDraws'; amount: number }
  | { kind: 'cheaper'; action: 'search' | 'travel' | 'recruit'; amount: number };

export interface Hook { on: Trigger; effect: Effect; consume?: boolean }

export type Tag = 'blade' | 'blunt' | 'light' | 'fire' | 'throw' | 'gear' | 'food' | 'meds';

export interface ItemDef {
  id: string;
  name: string;
  /** 1 common to 3 rare. Also how a searcher with more than one find picks the best. */
  tier: number;
  tags: Tag[];
  icon: string | null;
  hooks: Hook[];
}

export interface SkillDef { id: string; name: string; hooks: Hook[] }

export type Role = 'lead' | 'heavy' | 'tank' | 'quick' | 'support';

export interface CharacterDef {
  id: string;
  name: string;
  sprite: string | null;
  archetype: string;
  role: Role;
  hp: number;
  damage: number;
  /** Milliseconds between swings. */
  interval: number;
  skill: string;
}

export interface KillerAttack {
  hp: number;
  damage: number;
  interval: number;
  armor: number;
  /** Without a light, the cast swings half as often. */
  dark: boolean;
  finale: boolean;
  /** How long he stays before he melts back into the dark (or the sun comes up). */
  lasts: number;
  tell: string;
}

export interface KillerDef { id: string; name: string; sprite: string; attacks: KillerAttack[] }

/** A random item of this tier carrying any of these tags. */
export interface Draw { tier: number; tags: Tag[] }

export interface LootEntry { item: string | Draw | null; weight: number }

export type Offer = { item: string } | { skill: string };

/** What a pick offers: fixed, or drawn fresh each run. */
export type OfferSource = { fixed: Offer[] } | { items: Draw; count: number } | { skills: number };

interface SpotBase {
  id: string;
  name: string;
  sprite: string | null;
  /** Percent across and down the scene. */
  at: { x: number; y: number };
  /** Gone once the counter reaches this time, with this line; {name} is the friend there. */
  leaves?: { at: number; text: string };
}

export type SpotDef =
  | (SpotBase & { kind: 'search'; loot: LootEntry[] })
  | (SpotBase & { kind: 'item'; item: string })
  /** The friend here is drawn from the film's pool each run. */
  | (SpotBase & { kind: 'friend' })
  | (SpotBase & { kind: 'pick'; offers: OfferSource });

export type Backdrop = 'cabin' | 'lake' | 'shed' | 'hall' | 'fire' | 'woods';

export interface PlaceDef { id: string; name: string; backdrop: Backdrop; travel: number; spots: SpotDef[] }

export interface ActDef { name: string; start: string; places: PlaceDef[] }

export interface Costs { search: number; take: number; recruit: number; pick: number; use: number }

export interface FilmDef {
  id: string;
  title: string;
  cover: string;
  runtime: number;
  /** Time left when he attacks; attack i ends act i. */
  marks: number[];
  killer: string;
  lead: string;
  /** Friends who might turn up; each run puts a different few at its friend spots. */
  friends: string[];
  acts: ActDef[];
  costs: Costs;
  slots: number;
  skillCap: number;
}

export interface Member {
  id: string;
  hp: number;
  maxHp: number;
  items: string[];
  skills: string[];
  alive: boolean;
}

export interface SpotState {
  done: boolean;
  gone: boolean;
  floor: string[];
  /** Who is waiting at a friend spot this run. */
  character?: string;
  /** What a pick offers this run. */
  offers?: Offer[];
}

export interface RunState {
  film: string;
  rng: number;
  time: number;
  /** Current act, which is also the index of the next attack. */
  act: number;
  place: string;
  cast: Member[];
  spots: Record<string, SpotState>;
  outcome: 'playing' | 'won' | 'lost';
}

export type Command =
  | { t: 'travel'; to: string }
  /** `option` picks an offer; `drop` names the slot to leave behind when hands are full. */
  | { t: 'interact'; who: string; spot: string; option?: number; drop?: number }
  /** `swap` names the slot that comes back when their hands are full. */
  | { t: 'hand'; who: string; slot: number; to: string; swap?: number }
  | { t: 'use'; who: string; slot: number }
  | { t: 'wait' };

export type Preview =
  | { ok: true; label: string; cost: number; timeBefore: number; timeAfter: number; attackAfter: boolean; loses: string[] }
  | { ok: false; reason: string; full?: boolean };

export interface FighterSnap {
  id: string; hp: number; maxHp: number; interval: number; next: number;
  damage: number; armor: number; loud: boolean; items: string[];
}

export type GameEvent =
  | { t: 'traveled'; to: string }
  | { t: 'spent'; before: number; after: number }
  | { t: 'searched'; who: string; spot: string; item: string | null; to: string | null }
  | { t: 'took'; who: string; spot: string; item: string; dropped: string | null }
  | { t: 'learned'; who: string; skill: string }
  | { t: 'recruited'; friend: string }
  | { t: 'handed'; who: string; to: string; item: string; back: string | null }
  | { t: 'used'; who: string; item: string; healed: number }
  | { t: 'left'; spot: string; text: string }
  | { t: 'actBreak'; act: number }
  | { t: 'battleStart'; at: number; attack: number; finale: boolean; dark: boolean; lit: boolean; backdrop: Backdrop;
      killer: { id: string; hp: number; maxHp: number; interval: number; next: number; armor: number; damage: number };
      party: FighterSnap[]; target: string; lasts: number }
  | { t: 'trigger'; at: number; who: string; source: string; effect: Effect }
  | { t: 'burn'; at: number; amount: number; killerHp: number }
  | { t: 'blast'; at: number; who: string; amount: number; killerHp: number }
  | { t: 'strike'; at: number; who: string; amount: number; killerHp: number; next: number }
  | { t: 'slash'; at: number; target: string; amount: number; hp: number; next: number }
  | { t: 'miss'; at: number; target: string; next: number }
  | { t: 'stunned'; at: number; next: number }
  | { t: 'aim'; at: number; target: string }
  | { t: 'healed'; at: number; who: string; amount: number; hp: number }
  | { t: 'down'; at: number; who: string }
  | { t: 'battleEnd'; at: number; outcome: 'fled' | 'killed' | 'dawn' | 'lost'; fallen: string[] };
