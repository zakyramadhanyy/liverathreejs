// The detox packages on sale. The data is in packages.json, because the Blender script reads it too.
// Prices, ratings and sales were read from the owner's Shopee page on `checked`; update them together.
import data from './packages.json';

export const { shop, checked, pricelist, sizes, packages } = data;
const { shelf } = data;
/** The shelf shows 10 bottles, five in each row, whatever the package. The shelf data holds a sixth per row for the gallery pictures. */
const PER_ROW = 5;

const rupiah = (price: string) => Number(price.replace(/\D/g, ''));
/** The lowest price for one day, from the owner's pricelist. */
export const lowest = packages.reduce((a, b) => (rupiah(b.price) < rupiah(a.price) ? b : a)).price;

// Same flat camera as scripts/blender/packages.py, in hundredths of the shelf's width.
const unit = 100 / shelf.width, tilt = (shelf.tilt * Math.PI) / 180;
const [cutWidth, cutHeight] = shelf.cut as [number, number];
export const size = { width: cutWidth * unit, height: cutHeight * unit };
/** The cut-out of one bottle, in metres. */
export const cut = { width: cutWidth, height: cutHeight, centre: shelf.cutCentre };
/** The six bottles on the kitchen table, in the order they arrive. The visitor's own flavour is the 3D one. */
export const onTable = ['orange-boost', 'summer-red', 'green-light', 'pinacolada', 'super-green', 'golden-elixir'];
export const ratio = shelf.width / shelf.height;

/** Every bottle of the shelf with its place. */
export const placesIn = (pack: (typeof packages)[number]) =>
  (['back', 'front'] as const).flatMap((row) => {
    const up = ((row === 'back' ? shelf.step : 0) + shelf.cutCentre - shelf.centre) * Math.cos(tilt) + shelf[row] * Math.sin(tilt);
    const y = (shelf.height / 2 + up - cutHeight / 2) * unit;
    const x = (metres: number) => (shelf.width / 2 + metres - cutWidth / 2) * unit;
    return pack[row].slice(0, PER_ROW).map((id, i) => ({
      id, row, y, x: x((i - (PER_ROW - 1) / 2) * shelf.gap),
    }));
  });
