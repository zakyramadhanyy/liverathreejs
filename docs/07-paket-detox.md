# Paket detox

Bagian jualan tepat setelah kulit jeruk terbuka (`kulit`) dan sebelum tiga kartu isi: empat paket, satu pengalih lama paket (1 hari atau 3 hari, harga dari pricelist), dan tombol ke Shopee. Semua tombol "Pesan" di halaman menuju ke sini selama botol satuan belum punya link sendiri.

## Mengubah isi

Semua data ada di `src/content/packages.json`: harga, potongan, rating, jumlah terjual, link produk (`url`), dan rasa di tiap rak (`back` dan `front`, kiri ke kanan). Kalau angka diperbarui, ubah juga tanggal di `checked`, karena tanggal itu tampil di halaman.

Kata raksasa "hemat 20%" dan "Mulai Rp ..." di atasnya dihitung dari file yang sama. Kalau potongan keempat paket tidak lagi sama, kata itu otomatis menjadi "siap minum".

Mode 6 botol memakai botol ke-1, 3, dan 5 dari tiap baris.

## Membuat gambar

```bash
npm run labels                                          # label tiap botol
python scripts/blender/packages.py <folder> [nama,nama] # botol dan rak, langsung ke public/paket
```

Botol dan rak dirender terpisah dengan kamera datar yang sama, lalu disusun di halaman. Jadi menambah atau menukar rasa di sebuah paket cukup lewat `packages.json`, tanpa render ulang.

## Galeri enam botol

Jendela di bab "siap dibawa" berisi enam foto (`public/galeri/1..6.v1.webp`), semuanya enam botol Paket Basic Level 2 dalam pilihan 6 botol, disusun enam cara. Strip poster yang bergeser ke samping (`public/galeri/poster-1..5.v1.webp`) dibuat dengan script yang sama: tiga poster berisi 12 botol (Basic Level 1, Basic Level 2, GERD Wanita, sesuai daftar di `packages.json`) dan dua berisi 6 botol. Posternya juga tidak berubah mengikuti rasa pilihan. Fotonya tidak berubah mengikuti rasa pilihan, karena semua rasa ada di dalamnya. Dibuat dengan `python scripts/gallery.py` (Pillow dan numpy) dari gambar botol dan rak di `public/paket`, jadi bukan render 3D. Teks tiap foto ada di `src/content/gallery.ts`. Kalau susunan rasa di `packages.json` berubah, jalankan lagi dan naikkan versi namanya.

## Sumber data

- Nama paket, harga, rating, jumlah terjual: tangkapan layar Shopee dari pemilik, 17 Desember 2026. Halaman Shopee meminta login, jadi tidak dibuka langsung.
- Rasa tiap paket: dibaca dari gambar paket. Gambar itu menampilkan 10 botol (GERD Wanita 8), sedangkan paketnya 12 dan 6. Susunan di halaman adalah contoh dan ditulis begitu. TODO: susunan pasti dari pemilik.
- Tiga botol di Level 1 namanya terlalu kecil untuk dibaca. Di halaman ditulis "dan tiga rasa lain", dan labelnya dikosongkan. TODO: gambar yang lebih besar.
- Warna jus rasa baru diambil dari gambar paket, bukan dari foto produk.
