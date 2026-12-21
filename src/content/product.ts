// All copy and product data for the page. Never invent values: unknown ones are null and listed in TODO.
// Words that change with the flavour are in flavours.ts.
import { flavours } from './flavours';

export const product = {
  name: 'Start Bottle',
  volume: '250 ml',
  /** TODO: from the owner. Format the price like "Rp 00.000". */
  price: null as string | null,
  /** TODO: delivery cost and schedule, shown next to the price. */
  delivery: null as string | null,
};

export const site = { url: 'https://livera.id/', brand: 'Livera', app: 'https://app.livera.id/' };

/** Every order goes to the owner's WhatsApp (+62 857-7509-3271), with a first message already written. */
const whatsapp = '6285775093271';
const wa = (text: string) => `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;
/** The owner's first message, word for word; "dari Website" tells them where the order came from. */
const hello = 'Hai saya mau Diet Plan Dengan Livera nih! tahu Livera dari Website.';
export const order = {
  any: wa(hello),
  bottle: (_flavour: string) => wa(hello),
  /** The package the visitor picked, one fact a line under the greeting, so the admin can read it at a glance. */
  pack: (name: string, days: string, price: string, vegan = false) =>
    wa(`${hello}\n\nPaket: Detox ${name}${vegan ? ' (vegan)' : ''}\nLama: ${days}\nHarga: ${price}`),
};

export const film = {
  hero: {
    title: product.name,
    card: ['Dibuat', 'oleh Livera,', 'diisi dalam botol', '250 ml.'],
  },
  dark: {
    title: ['Bukan sekadar', 'jus.'],
  },
  fruit: {
    title: 'Diisi dari buah.',
    note: ['Tidak ada gula', 'yang ditambahkan.', 'Buahnya sudah cukup.'],
  },
  carry: {
    eyebrow: 'Cukup 250 ml,',
    word: 'siap dibawa',
    cover: { title: 'PAGI', issue: product.volume, lead: ['Semuanya', 'dimulai', 'di dapur.'], foot: 'Livera' },
  },
  kitchen: {
    steps: [
      // From the owner's Shopee description of Half Day Detox; 6 bottles a day, confirmed by the owner (21 Dec 2026). Its price is not known yet.
      { name: 'Half Day Detox', body: 'Untuk pemula yang belum siap detox seharian tanpa makanan padat. Pilih Basic (sayur dan buah, mengandung susu) atau Fruit (buah saja).', big: ['Enam botol', 'sehari'], side: 'Isi paket per hari', value: `6 × ${product.volume}` },
      { name: 'Waktu terbaik', body: 'Kocok sebentar. Buka. Minum selagi dingin.', big: ['Diminum', 'selagi dingin'], side: 'Ilustrasi suhu', value: 'bukan pengukuran' },
      { name: 'Bentuk yang sederhana', body: 'Badan lurus, bahu miring, dan tutup putar. Labelnya bening, jadi isinya selalu terlihat.', big: ['Tidak ada', 'yang disembunyikan'], side: 'Gambar garis dari model botol', value: product.name },
    ],
    room: 'Suhu ruang',
    chilled: 'Dingin',
  },
  shake: {
    eyebrow: 'Sebelum dibuka',
    title: ['Kocok', 'sebentar'],
    body: 'Tekan tombolnya, atau seret botolnya untuk melihat sisi lain.',
    button: 'Kocok botolnya',
  },
  dew: {
    eyebrow: 'Lebih dekat',
    title: ['Minum selagi', 'dingin'],
    body: 'Geser untuk mengatur embunnya.',
    slider: 'Ilustrasi suhu',
  },
  peel: {
    top: 'Paket detox',
    eyebrow: 'Sekarang',
        word: 'siap minum',
    body: (lowest: string) => ['8 - 10 botol.', 'Per hari atau tiga hari.', `Mulai ${lowest} per hari.`],
  },
  cards: {
    inside: 'Di dalam botol',
    count: { title: ['Jumlah', 'bahan'] },
    list: { title: ['Yang ada', 'di dalamnya'], body: 'Semuanya tertulis di label depan.' },
    sugar: { title: ['Gula yang', 'ditambahkan'], body: 'Manisnya datang dari buahnya sendiri.', value: 'Tidak ada' },
  },
  steps: {
    title: ['Tiga langkah', 'untuk satu pagi'],
    intro: 'Tidak perlu gelas, blender, atau waktu tambahan.',
    heads: ['Cara menikmati', product.name, 'Gambar'],
    rows: [
      { title: 'Kocok sebentar.', body: 'Supaya isinya tercampur rata.', src: 'kocok', alt: 'Botol dimiringkan' },
      { title: 'Buka tutupnya.', body: 'Putar, lalu angkat.', src: 'buka', alt: 'Tutup putih botol dari atas' },
      { title: 'Minum selagi dingin.', body: 'Langsung dari botolnya.', src: 'minum', alt: 'Botol di antara es batu' },
    ],
  },
  /** Pictures in public/galeri, made by scripts/gallery.py: pictures with the 10 bottles of a package, or 6. */
  posters: [
    { src: 'poster-1', wide: true, title: ['Dimulai', 'dari buah'], foot: 'Detox Basic, 10 botol', alt: 'Sepuluh botol Paket Detox Basic Level 1 dalam dua baris, latar terakota' },
    { src: 'poster-2', wide: false, title: null, foot: null, alt: 'Enam botol dari dekat, dalam dua baris' },
    { src: 'poster-3', wide: true, title: ['Selagi dingin'], foot: 'Kocok. Buka. Minum.', alt: 'Enam botol berjajar, latar biru tua' },
    { src: 'poster-4', wide: false, title: null, foot: null, alt: 'Sepuluh botol Paket Detox Basic Level 2 berbaris menjauh dalam empat baris' },
    { src: 'poster-5', wide: true, title: ['Sepuluh', 'botol'], foot: 'Paket Detox GERD Wanita', alt: 'Sepuluh botol Paket Detox GERD Wanita dalam tiga baris, latar kuning' },
  ],
  order: {
    eyebrow: 'Pesan',
    title: product.name,
    points: ['Tanpa tambahan gula', product.volume],
  },
  packs: {
    title: ['Pilih', 'paketnya'],
    body: '8 - 10 botol, harga per hari atau untuk tiga hari.',
    choose: 'Lama paket',
    prefix: 'Paket Detox',
    alt: 'Botol-botol di rak kayu: Paket Detox',
    flavours: 'Rasa:',
    rating: 'Rating ',
    day: 'Per hari',
    days: 'Untuk 3 hari',
    vegan: 'Versi vegan',
    veganPick: 'Pesan versi vegan',
    perDay: 'botol per hari',
    buy: 'Pesan',
  },
  /** The closing: member and ordering are in the Livera app. */
  end: { eyebrow: 'Livera App', title: ['Satu aplikasi', 'untuk member Livera'], body: 'Daftar sebagai member dan pesan produk Livera langsung dari aplikasi.', cta: 'Buka Livera App', host: 'app.livera.id' },
};

export const ui = {
  nav: [
    { label: 'Buah', href: '#buah', act: ['gelap', 'bahan', 'bawa'] },
    { label: 'Dapur', href: '#dapur', act: ['dapur', 'kocok', 'embun'] },
    { label: 'Paket', href: '#paket', act: ['kulit'] },
    { label: 'Isi', href: '#isi', act: ['isi', 'cara', 'poster'] },
    { label: 'Pesan', href: '#pesan', act: ['pesan', 'penutup'] },
  ],
  menu: 'Menu',
  scrollHint: 'Gulir untuk melanjutkan',
  orderTab: 'Pesan sekarang',
  orderNow: 'Pesan sekarang',
  orderNamed: `Pesan ${product.name}`,
  notFound: 'Halaman tidak ditemukan.',
  backHome: 'Kembali ke halaman utama',
  loading: 'Memuat',
  loadFailed: 'Tampilan 3D tidak bisa dimuat.',
  pickFlavour: 'Pilih rasa',
  flavour: 'Rasa',
  ingredients: 'Bahan',
  pageTitle: `Livera · ${product.name} ${product.volume}`,
  pageDescription: `Jus buah Livera dalam botol ${product.volume}: ${flavours.map((f) => f.name).join(', ')}. Tanpa tambahan gula.`,
};

/** Open items. Placeholders in use must never be presented as the real thing. */
export const TODO = [
  'Price of a single bottle',
  'Detox packages: which flavours are in the 10 and the 5 (the shelves show an example), and the price of each size',
  'Detox packages: prices kept up to date in packages.json (orders go to WhatsApp)',
  'Names and labels of three Level 1 bottles that are too small to read on the picture (level-1-a, -b, -c)',
  'Ingredients on the package pictures differ from the product photos (Summer Red, Orange Boost, Green Light); the photos are used',
  'Confirm that package names with a medical condition (GERD) may be used in advertising',
  'Real bottle diameter and height (52 x 156 mm is an estimate)',
  'Original label file (the current one comes from livera-3d-source)',
  'Photo of the open bottle neck (the neck is generic)',
  'The kitchen is a 3D set made for this page, not the real Livera kitchen',
  'Confirm that the drink is served cold, and that the no-added-sugar line may be used in advertising',
  'Photos, label text and ingredients of the other detox flavours (3 of 11 are in flavours.json)',
  'Whether every flavour has the same price and the same order link',
  'Real customer reviews with permission (the section shows how to drink it instead)',
  'Official Livera logo and brand colour',
];
