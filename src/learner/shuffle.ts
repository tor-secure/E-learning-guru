/** Fisher–Yates shuffle (mutates and returns the same array). */
export function shuffleInPlace<T>(items: T[]): T[] {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    const temp = items[index];
    items[index] = items[swap];
    items[swap] = temp;
  }
  return items;
}

export function pickRandom<T>(items: T[], count: number): T[] {
  if (count <= 0 || items.length === 0) return [];
  const copy = [...items];
  shuffleInPlace(copy);
  return copy.slice(0, Math.min(count, copy.length));
}
