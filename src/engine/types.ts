/**
 * When a hook fires. `play`: her card lands on its beat. `use`: spent in Prep for Time.
 * `act`: the friend takes a turn. `hurt`: he hits them and they stay up.
 */
export type Trigger = 'passive' | 'prep' | 'play' | 'use' | 'fightStart' | 'roundStart' | 'act' | 'hurt' | 'lowHealth';

export type Effect =
  /** Straight off his health. */
  | { kind: 'hit'; amount: number }
  /** He takes N at the end of each round, then one less. Burns stack. */
  | { kind: 'burn'; amount: number }
  /** His next N marks miss. */
  | { kind: 'blind'; amount: number }
  /** His next mark lands N beats later; past beat 8 it is lost. */
  | { kind: 'stagger'; amount: number }
  /** His hits take N less for the rest of the fight. */
  | { kind: 'weaken'; amount: number }
  /** His next hit this round, on anyone, lands N softer. */
  | { kind: 'brace'; amount: number }
  | { kind: 'heal'; amount: number }
  | { kind: 'healAll'; amount: number }
  /** The most hurt one heals. */
  | { kind: 'patch'; amount: number }
  /** Every friend takes a turn right now. */
  | { kind: 'rally' }
  /** Friends hit N harder for the rest of the round. */
  | { kind: 'pep'; amount: number }
  /** Passive: their hits land N harder. */
  | { kind: 'strong'; amount: number }
  /** Passive: his hits on them land N softer. */
  | { kind: 'guard'; amount: number }
  /** Passive: he goes for them first. */
  | { kind: 'loud' }
  /** Passive: they also act on beat 1. */
  | { kind: 'alert' }
  /** Passive: the dark slows nobody. */
  | { kind: 'light' }
  | { kind: 'searchDraws'; amount: number }
  | { kind: 'cheaper'; action: 'search' | 'travel' | 'recruit'; amount: number };

export interface Hook { on: Trigger; effect: Effect }

export type Tag = 'blade' | 'blunt' | 'light' | 'fire' | 'throw' | 'gear' | 'food' | 'meds';

/** Which of the three fantasies a card leans toward; drawn as its edge colour. */
export type Lean = 'muscle' | 'outsmart' | 'survive';

export interface CardDef {
  id: string;
  name: string;
  /** 1 common to 3 rare; 0 for her starting cards, which are never found. */
  tier: number;
  tags: Tag[];
  icon: string | null;
  cost: number;
  /** Ready at this beat or later. */
  speed: number;
  /** Lands before him when they share a beat. */
  quick?: boolean;
  /** Gone from her deck once played or used. */
  once?: boolean;
  lean: Lean;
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
  /** What one of their turns takes off him. */
  damage: number;
  /** The beats they act on each round. */
  beats: number[];
  skill: string;
}

export interface MarkDef { beat: number; damage: number }

export interface KillerAttack {
  /** His rounds, in order; past the end the last one repeats. */
  rounds: MarkDef[][];
  /** Every hit lands this much softer, to a floor of 1. */
  armor: number;
  /** Without a light, friends act a beat later and her cards are a beat slower. */
  dark: boolean;
  finale: boolean;
  tell: string;
}

export interface KillerDef {
  id: string;
  name: string;
  sprite: string;
  /** His health for the whole film. */
  hp: number;
  /** Where each mid-film fight ends on his bar, in order. */
  notches: number[];
  attacks: KillerAttack[];
}

/** A random card of this tier carrying any of these tags. */
export interface Draw { tier: number; tags: Tag[] }

export interface LootEntry { item: string | Draw | null; weight: number }

export type Offer = { card: string } | { skill: string };

/** What a pick offers: fixed, or drawn fresh each run. */
export type OfferSource = { fixed: Offer[] } | { cards: Draw; count: number } | { mixed: Draw; count: number; skills: number };

/** Time spent in Prep for something waiting at a later fight. */
export type Setup = { trap: Effect[] } | { dawn: number };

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
  | (SpotBase & { kind: 'pick'; offers: OfferSource })
  | (SpotBase & { kind: 'setup'; setup: Setup; verb: string })
  | (SpotBase & { kind: 'trash' });

export type Backdrop = 'cabin' | 'lake' | 'shed' | 'hall' | 'fire' | 'woods';

export interface PlaceDef { id: string; name: string; backdrop: Backdrop; travel: number; spots: SpotDef[] }

export interface ActDef { name: string; start: string; places: PlaceDef[] }

export interface Costs { search: number; take: number; recruit: number; pick: number; use: number; setup: number; trash: number }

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
  /** Her starting deck. */
  deck: string[];
  acts: ActDef[];
  costs: Costs;
  /** Skills a friend can hold, their own included. */
  skillCap: number;
  /** Finale rounds until the sun comes up. */
  dawn: number;
}

export interface Member {
  id: string;
  hp: number;
  maxHp: number;
  skills: string[];
  alive: boolean;
}

export interface SpotState {
  done: boolean;
  gone: boolean;
  /** Who is waiting at a friend spot this run. */
  character?: string;
  /** What a pick offers this run. */
  offers?: Offer[];
}

export interface Mark { beat: number; damage: number; target: string }

export interface FightState {
  attack: number;
  round: number;
  /** He staggers off once his health reaches this; 0 in the finale. */
  notch: number;
  draw: string[];
  hand: string[];
  discard: string[];
  energy: number;
  marks: Mark[];
  burn: number;
  blind: number;
  weak: number;
  /** Close calls already spent this fight. */
  spent: string[];
  /** Rounds left until dawn; null outside the finale. */
  dawnIn: number | null;
}

export interface RunState {
  film: string;
  rng: number;
  time: number;
  /** Current act, which is also the index of the next attack. */
  act: number;
  place: string;
  cast: Member[];
  deck: string[];
  killerHp: number;
  traps: Effect[];
  dawnSooner: number;
  spots: Record<string, SpotState>;
  fight: FightState | null;
  outcome: 'playing' | 'won' | 'lost';
}

/** A card from her hand, placed on a beat. */
export interface Play { card: number; beat: number }

export type Command =
  | { t: 'travel'; to: string }
  /** `option` picks an offer or names the deck card to trash; `who` is the friend a trait goes to. */
  | { t: 'interact'; spot: string; option?: number; who?: string }
  | { t: 'use'; card: number }
  | { t: 'wait' }
  | { t: 'commit'; plays: Play[] };

export type Preview =
  | { ok: true; label: string; cost: number; timeBefore: number; timeAfter: number; attackAfter: boolean; loses: string[] }
  | { ok: false; reason: string; pick?: boolean; who?: boolean };

export type FightEnd = 'fled' | 'killed' | 'dawn' | 'lost';

export type GameEvent =
  | { t: 'traveled'; to: string }
  | { t: 'spent'; before: number; after: number }
  | { t: 'searched'; spot: string; card: string | null }
  | { t: 'took'; spot: string; card: string }
  | { t: 'learned'; who: string; skill: string }
  | { t: 'recruited'; friend: string }
  | { t: 'used'; card: string; healed: number }
  | { t: 'set'; spot: string }
  | { t: 'trashed'; card: string }
  | { t: 'left'; spot: string; text: string }
  | { t: 'actBreak'; act: number }
  | { t: 'fightStart'; attack: number; finale: boolean; dark: boolean; lit: boolean; backdrop: Backdrop; killerHp: number; notch: number }
  | { t: 'roundStart'; round: number }
  /** Everything below happens on a beat; 0 is before beat 1, 9 is after beat 8. */
  | { t: 'played'; beat: number; card: string }
  | { t: 'trigger'; beat: number; who: string; source: string; effect: Effect }
  | { t: 'strike'; beat: number; who: string; amount: number; killerHp: number }
  | { t: 'slash'; beat: number; mark: number; target: string; amount: number; hp: number }
  | { t: 'miss'; beat: number; mark: number; target: string }
  | { t: 'staggered'; beat: number; mark: number; from: number; to: number | null }
  | { t: 'burn'; beat: number; amount: number; killerHp: number }
  | { t: 'healed'; beat: number; who: string; amount: number; hp: number }
  | { t: 'down'; beat: number; who: string }
  | { t: 'fightEnd'; beat: number; outcome: FightEnd; fallen: string[] };
