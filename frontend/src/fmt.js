export const span = (sec) => {
  const m = Math.max(1, Math.round(sec / 60));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`;
};

// Stable number from a string. Used for book cover colours, shelf heights and avatars.
export const hue = (s) => {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
};

const ANIMALS = ['🦊', '🐼', '🦉', '🐙', '🦔', '🐢', '🦋', '🐧', '🦁', '🐨', '🐸', '🦄'];
export const avatar = (name) => ANIMALS[hue(name) % ANIMALS.length];