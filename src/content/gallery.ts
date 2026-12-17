// The gallery of the 'siap dibawa' window: six photos of the six Detox Half Day bottles, made by
// scripts/gallery.py. They do not change with the chosen flavour, because every flavour is in them.
import { saving } from './packages';

const photo = (n: number) => `/galeri/${n}.v1.webp`;

export const gallery: { src: string; alt: string; name: string; line: string }[] = [
  { src: photo(1), alt: 'Enam botol Paket Detox Half Day berjajar di rak kayu', name: 'Detox Half Day', line: '6 botol 250 ml' },
  { src: photo(2), alt: 'Enam botol disusun seperti piramida di atas lantai terakota', name: 'Satu paket', line: 'Enam botol, enam rasa.' },
  { src: photo(3), alt: 'Botol Orange Boost di depan lima botol lainnya, latar hijau tua', name: 'Orange Boost', line: 'Bersama lima rasa lain.' },
  { src: photo(4), alt: 'Enam botol berbaris menjauh di atas latar kuning', name: 'Dari merah ke hijau', line: 'Summer Red sampai Green Glow.' },
  { src: photo(5), alt: 'Enam botol membuka seperti kipas di depan lingkaran krem', name: 'Enam warna', line: 'Tiap rasa punya warnanya sendiri.' },
  { src: photo(6), alt: 'Dua baris botol, yang depan dekat dan terpotong bingkai, latar oranye', name: 'Paket Detox Half Day', line: saving ? `Hemat ${saving} di Shopee.` : 'Beli di Shopee.' },
];
