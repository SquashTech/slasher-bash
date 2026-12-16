import { ITEMS } from '../data/items';
import { art, initials } from './art';

export function ItemIcon({ id }: { id: string }) {
  const item = ITEMS[id];
  if (item.icon) return <img className="px" src={art(item.icon)} alt={item.name} />;
  return <span className="ph" aria-label={item.name}>{initials(item.name)}</span>;
}
