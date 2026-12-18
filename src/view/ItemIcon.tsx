import { CARDS } from '../data/items';
import type { Hook } from '../engine/types';
import { art, initials } from './art';
import { Glyph, glyphOf, keyword } from './Notation';

export function ItemIcon({ id }: { id: string }) {
  const c = CARDS[id];
  if (c.icon) return <img className="px" src={art(c.icon)} alt={c.name} />;
  return <span className="ph" aria-label={c.name}>{initials(c.name)}</span>;
}

/** What a card does when played, as compact keywords. */
function PlayLine({ hooks }: { hooks: Hook[] }) {
  return (
    <span className="cline">
      {hooks.filter((h) => h.on === 'play').map((h, i) => {
        const k = keyword(h.effect);
        return <span key={i} className={`f-${k.family}`}><Glyph k={glyphOf(k.key)} size={11} />{k.text}</span>;
      })}
    </span>
  );
}

/** A card face: cost top-left, speed top-right, edge colour by lean. Used-up cards have a dashed edge. */
export function Card({ id, dim, ready, onClick, className = '' }: { id: string; dim?: boolean; ready?: number; onClick?: () => void; className?: string }) {
  const c = CARDS[id];
  const speed = ready ?? c.speed;
  return (
    <button className={`cardface l-${c.lean}${c.once ? ' once' : ''}${dim ? ' dim' : ''} ${className}`} onClick={onClick} aria-label={c.name}>
      <span className="cost">{c.cost}</span>
      <span className={`speed${speed > c.speed ? ' slow' : ''}`}>{speed}+</span>
      {c.quick && <span className="quickmark"><Glyph k="quick" size={10} /></span>}
      <span className="art"><ItemIcon id={id} /></span>
      <span className="cname">{c.name}</span>
      <PlayLine hooks={c.hooks} />
    </button>
  );
}
