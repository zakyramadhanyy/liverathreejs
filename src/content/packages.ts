// The detox packages on sale. The data is in packages.json, because the Blender script reads it too.
// Prices, ratings and sales were read from the owner's Shopee page on `checked`; update them together.
import data from './packages.json';
import { flavours } from './flavours';

export const { shop, checked, sizes, packages } = data;
const { shelf, bottles } = data;

/** "20%" while every package has the same cut, otherwise null: the headline must be true for all four. */
export const saving = packages.every((p) => p.discount && p.discount === packages[0]!.discount) ? packages[0]!.discount.replace('-', '') : null;
const rupiah = (price: string) => Number(price.replace(/\D/g, ''));
export const lowest = packages.reduce((a, b) => (rupiah(b.price) < rupiah(a.price) ? b : a)).price;

const numbers = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan'];
/** Null when the name could not be read on the owner's picture. */
const nameOf = (id: string) => [...flavours, ...bottles].find((b) => b.id === id)?.name ?? null;

/** Flavour names of a package. Ones without a confirmed name are only counted. */
export function flavoursIn(pack: (typeof packages)[number]) {
  const ids = [...new Set([...pack.back, ...pack.front])];
  const names = ids.map(nameOf).filter((n) => n !== null);
  const rest = ids.length - names.length;
  return rest ? `${names.join(', ')}, dan ${numbers[rest]} rasa lain` : `${names.slice(0, -1).join(', ')}, dan ${names.at(-1)}`;
}

// Same flat camera as scripts/blender/packages.py, in hundredths of the shelf's width.
const unit = 100 / shelf.width, tilt = (shelf.tilt * Math.PI) / 180;
const [cutWidth, cutHeight] = shelf.cut as [number, number];
export const size = { width: cutWidth * unit, height: cutHeight * unit };
/** The cut-out of one bottle, in metres. */
export const cut = { width: cutWidth, height: cutHeight, centre: shelf.cutCentre };
/** The six bottles on the kitchen table, in the order they arrive. The visitor's own flavour is the 3D one. */
export const onTable = ['orange-boost', 'summer-red', 'green-light', 'pinacolada', 'super-green', 'golden-elixir'];
export const ratio = shelf.width / shelf.height;

/** Every bottle with its place among 12 and among 6. The smaller package keeps every second one. */
export const placesIn = (pack: (typeof packages)[number]) =>
  (['back', 'front'] as const).flatMap((row) => {
    const up = ((row === 'back' ? shelf.step : 0) + shelf.cutCentre - shelf.centre) * Math.cos(tilt) + shelf[row] * Math.sin(tilt);
    const y = (shelf.height / 2 + up - cutHeight / 2) * unit;
    const x = (metres: number) => (shelf.width / 2 + metres - cutWidth / 2) * unit;
    return pack[row].map((id, i) => ({ id, row, y, x: x((i - 2.5) * shelf.gap), half: i % 2 ? null : x((i / 2 - 1) * shelf.gapHalf) }));
  });
