// The flavours on offer and the words that change with them. Colours, ingredients and label text
// live in flavours.json, because the Blender and label scripts read the same file.
import data from './flavours.json';

export type Ingredient = 'jeruk' | 'apel' | 'wortel' | 'lemon' | 'semangka' | 'nanas' | 'horenzo';
export type Colours = Record<'deep' | 'mid' | 'lite' | 'pulp' | 'bubble', string>;

export interface Flavour {
  id: string;
  /** As printed on the label. */
  name: string;
  /** As printed on the label, in that order. */
  ingredients: Ingredient[];
  /** Read from the product photo. */
  juice: Colours;
  foam: string[];
  theme: Record<'jus' | 'bara' | 'merah' | 'neon' | 'pith' | 'pithDeep', string>;
  rim: string[];
  lead: Ingredient;
  slice: Ingredient;
}

export const flavours = data as unknown as Flavour[];
export const first = flavours[0]!;
export const flavourOf = (id: string | null | undefined) => flavours.find((f) => f.id === id);

const numbers = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh'];
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const picture = (f: Flavour, name: string) => `/rasa/${f.id}/${name}.v1.webp`;

/** Every text on the page that belongs to one flavour, by its data-f name. */
export function wordsOf(f: Flavour) {
  const plain = f.ingredients.join(', ');
  const last = f.ingredients.at(-1);
  const list = `${f.ingredients.slice(0, -1).join(', ')}${f.ingredients.length > 2 ? ',' : ''} dan ${last}`;
  const count = `${numbers[f.ingredients.length]} bahan`;
  return {
    name: f.name,
    lead: `${capital(list)}. Tanpa tambahan gula. Pagi Anda dimulai dari satu botol.`,
    dark: `Isinya ${count}, dan Anda bisa menyebutkan semuanya.`,
    list: capital(plain),
    count: capital(count),
    number: String(f.ingredients.length),
    only: `${capital(list)}. Tidak lebih.`,
    fruit: capital(f.lead),
    row: `${capital(count)}, satu botol`,
    order: `Jus ${list} dalam satu botol. Tanpa tambahan gula.`,
    bottle: `Botol Start Bottle ${f.name} berisi jus ${list}. Seret, atau pakai tombol panah kiri dan kanan, untuk memutar.`,
  };
}
export type Word = keyof ReturnType<typeof wordsOf>;

export const pillsOf = (f: Flavour) => f.ingredients.map(capital);

/** Colours of the page around the bottle. */
export const themeOf = (f: Flavour) =>
  Object.entries(f.theme).map(([key, value]) => [`--${key === 'pithDeep' ? 'pith-deep' : key}`, value] as const);
