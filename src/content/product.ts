// All copy and product data for the page. Never invent values: unknown ones are null and listed in TODO.
// Words that change with the flavour are in flavours.ts.
import { flavours } from './flavours';

export const product = {
  name: 'Start Bottle',
  volume: '250 ml',
  /** TODO: from the owner. Format the price like "Rp 00.000". */
  price: null as string | null,
  /** TODO: where a single bottle is ordered. Until then the order buttons go to the packages. */
  orderUrl: null as string | null,
  /** TODO: delivery cost and schedule, shown next to the price. */
  delivery: null as string | null,
};

export const site = { url: 'https://livera.id/', brand: 'Livera' };

export const film = {
  hero: {
    eyebrow: 'Dari buah. Untuk pagi Anda.',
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
      { name: 'Semuanya dimulai di dapur', body: 'Meja, pisau, dan buah. Botolnya berdiri di antara bahan yang mengisinya.', big: ['Satu botol', 'di meja Anda'], side: 'Isi bersih', value: product.volume },
      { name: 'Waktu terbaik', body: 'Kocok sebentar. Buka. Minum selagi dingin.', big: ['Diminum', 'selagi dingin'], side: 'Ilustrasi suhu', value: 'bukan pengukuran' },
      { name: 'Bentuk yang sederhana', body: 'Badan lurus, bahu miring, dan tutup putar. Labelnya bening, jadi isinya selalu terlihat.', big: ['Tidak ada', 'yang disembunyikan'], side: 'Gambar garis dari model botol', value: product.name },
    ],
    warm: 'Hangat',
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
    top: 'Isinya',
    eyebrow: 'Tetap',
    word: 'sederhana',
    body: ['Tanpa tambahan gula.', 'Anda bisa menyebutkan semuanya.'],
  },
  cards: {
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
  /** `word` names a text from flavours.ts. */
  posters: [
    { src: 'buah', wide: true, title: ['Dimulai', 'dari buah'], word: null, foot: null, alt: 'Botol di meja kayu dengan potongan buah' },
    { src: 'belahan', wide: false, title: null, word: null, foot: null, alt: 'Potongan buah dari dekat' },
    { src: 'dingin', wide: true, title: ['Selagi dingin'], word: null, foot: 'Kocok. Buka. Minum.', alt: 'Botol di antara es batu, cahaya biru' },
    { src: 'jajar', wide: false, title: null, word: null, foot: null, alt: 'Deretan botol dilihat dari atas' },
    { src: 'bahan', wide: true, title: null, word: 'row', foot: null, alt: 'Semua bahan dan botolnya berjajar' },
  ],
  order: {
    eyebrow: 'Pesan',
    title: product.name,
    points: ['Tanpa tambahan gula', product.volume],
    spec: [
      ['Isi', product.volume],
      ['Gula tambahan', 'Tidak ada'],
    ],
  },
  packs: {
    eyebrow: 'Paket detox',
    title: 'Pilih paketnya',
    body: 'Empat susunan rasa, dua pilihan jumlah.',
    choose: 'Jumlah botol',
    prefix: 'Paket Detox',
    alt: 'Botol-botol di rak kayu: Paket Detox',
    flavours: 'Rasa:',
    rating: 'Rating ',
    from: 'Mulai',
    buy: 'Beli di Shopee',
    source: (date: string) => `Harga, potongan, rating, dan jumlah terjual dilihat di Shopee pada ${date} dan bisa berubah. Gambar menunjukkan contoh susunan. Harga tiap pilihan dan rasa yang dikirim mengikuti halaman produk di Shopee.`,
  },
  end: { title: ['Besok pagi,', 'satu lagi?'], body: ['Satu botol di meja dapur,', 'sebelum hari dimulai.'] },
};

export const ui = {
  nav: [
    { label: 'Buah', href: '#buah', act: ['gelap', 'bahan', 'bawa'] },
    { label: 'Dapur', href: '#dapur', act: ['dapur', 'kocok', 'embun'] },
    { label: 'Isi', href: '#isi', act: ['kulit', 'cara', 'poster'] },
    { label: 'Pesan', href: '#pesan', act: ['pesan'] },
    { label: 'Paket', href: '#paket', act: ['paket', 'penutup'] },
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
  'Price and order link of a single bottle',
  'Detox packages: which flavours are in the 12 and the 6 (the shelves show an example), and the price of each size',
  'Detox packages: product links on Shopee (the buttons open the shop), and prices kept up to date in packages.json',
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
