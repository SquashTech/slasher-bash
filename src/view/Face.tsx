import { CAST } from '../data/cast';
import { art } from './art';

/** A friend's sprite, or a silhouette in their role's colour until the art pass draws them. */
export function Face({ id, className = '' }: { id: string; className?: string }) {
  const c = CAST[id];
  if (c.sprite) return <img className={`px ${className}`} src={art(c.sprite)} alt="" />;
  return (
    <svg className={`stand r-${c.role} ${className}`} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="11" r="6" fill="currentColor" />
      <path d="M5 31c0-7 5-11 11-11s11 4 11 11z" fill="currentColor" />
    </svg>
  );
}
