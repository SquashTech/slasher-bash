export function art(name: string): string {
  return `${import.meta.env.BASE_URL}art/${name}.png`;
}

/** Two-letter stand-in for items the art pass hasn't drawn yet. */
export function initials(name: string): string {
  const words = name.split(' ');
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}
