export type Brand = {
  name: string;
  domain: string;
  /** The brand's accent colour, used for its monogram when the logo can't load. */
  color: string;
  aliases?: string[];
};

/** Popular retailers, matched by name or alias. */
export const BRANDS: Brand[] = [
  { name: 'Zara', domain: 'zara.com', color: '#1B1B1B' },
  { name: 'IKEA', domain: 'ikea.com', color: '#0058A3' },
  { name: 'MediaMarkt', domain: 'mediamarkt.com', color: '#DF0000', aliases: ['media markt'] },
  { name: 'Bosch', domain: 'bosch.com', color: '#E20015' },
  { name: 'Apple', domain: 'apple.com', color: '#1D1D1F', aliases: ['apple store'] },
  { name: 'Amazon', domain: 'amazon.com', color: '#FF9900' },
  { name: 'Coolblue', domain: 'coolblue.nl', color: '#0090E3' },
  { name: 'Bol.com', domain: 'bol.com', color: '#0000A4', aliases: ['bol'] },
  { name: 'Decathlon', domain: 'decathlon.com', color: '#0082C3' },
  { name: 'H&M', domain: 'hm.com', color: '#E50010', aliases: ['h and m', 'hm', 'h&m'] },
  { name: 'Zalando', domain: 'zalando.com', color: '#FF6900' },
  { name: 'Nike', domain: 'nike.com', color: '#111111' },
];

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9&]/g, '');

const BY_KEY = new Map<string, Brand>();
for (const b of BRANDS) {
  BY_KEY.set(key(b.name), b);
  for (const a of b.aliases ?? []) BY_KEY.set(key(a), b);
}

export type ResolvedBrand = { domain: string | null; color: string | null; known: boolean };

/** Finds a known brand, or guesses a domain: "Corner Shop" → cornershop.com. */
export function resolveBrand(merchant: string): ResolvedBrand {
  const trimmed = merchant.trim();
  if (!trimmed) return { domain: null, color: null, known: false };
  const known = BY_KEY.get(key(trimmed));
  if (known) return { domain: known.domain, color: known.color, known: true };

  const slug = trimmed.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9.-]/g, '');
  if (!slug || !/[a-z0-9]/.test(slug)) return { domain: null, color: null, known: false };
  const domain = /\.[a-z]{2,}$/.test(slug) ? slug : `${slug}.com`;
  return { domain, color: null, known: false };
}

export function faviconUrl(domain: string) {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

/** 1–2 uppercase initials: "Media Markt" → "MM", "MediaMarkt" → "MM", "Zara" → "Z". */
export function initials(name: string) {
  const words = name
    .replace(/[^\p{L}\p{N}\s&]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) {
    const w = words[0];
    // CamelCase brands ("MediaMarkt") get both capitals.
    const caps = w.match(/\p{Lu}/gu);
    if (caps && caps.length >= 2 && w[0] === caps[0]) return (caps[0] + caps[1]).toUpperCase();
    return w.slice(0, 1).toUpperCase();
  }
  return (words[0][0] + words[1][0]).toUpperCase();
}

/** Soft slate/pastel tiles; the same name always gets the same one. */
const PASTELS = [
  { bg: '#E3E8EF', fg: '#3B4656' },
  { bg: '#DDEFE6', fg: '#1F5C43' },
  { bg: '#F6E7D3', fg: '#7A4E16' },
  { bg: '#E6E1F4', fg: '#4A3D7A' },
  { bg: '#F5DEDF', fg: '#7D2E35' },
  { bg: '#DCEAF4', fg: '#1F4E70' },
  { bg: '#EDEAE3', fg: '#55503F' },
  { bg: '#E0EEEE', fg: '#245858' },
];

export function monogramColors(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return PASTELS[h % PASTELS.length];
}
