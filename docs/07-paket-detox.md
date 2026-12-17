# Paket detox

Bagian jualan setelah "Pesan": empat paket, satu pengalih jumlah (Detox Basic 12 botol, Detox Half Day 6 botol), dan tombol ke Shopee. Semua tombol "Pesan" di halaman menuju ke sini selama botol satuan belum punya link sendiri.

## Mengubah isi

Semua data ada di `src/content/packages.json`: harga, potongan, rating, jumlah terjual, link produk (`url`), dan rasa di tiap rak (`back` dan `front`, kiri ke kanan). Kalau angka diperbarui, ubah juga tanggal di `checked`, karena tanggal itu tampil di halaman.

Mode 6 botol memakai botol ke-1, 3, dan 5 dari tiap baris.

## Membuat gambar

```bash
npm run labels                                          # label tiap botol
python scripts/blender/packages.py <folder> [nama,nama] # botol dan rak, langsung ke public/paket
```

Botol dan rak dirender terpisah dengan kamera datar yang sama, lalu disusun di halaman. Jadi menambah atau menukar rasa di sebuah paket cukup lewat `packages.json`, tanpa render ulang.

## Sumber data

- Nama paket, harga, rating, jumlah terjual: tangkapan layar Shopee dari pemilik, 17 Desember 2026. Halaman Shopee meminta login, jadi tidak dibuka langsung.
- Rasa tiap paket: dibaca dari gambar paket. Gambar itu menampilkan 10 botol (GERD Wanita 8), sedangkan paketnya 12 dan 6. Susunan di halaman adalah contoh dan ditulis begitu. TODO: susunan pasti dari pemilik.
- Tiga botol di Level 1 namanya terlalu kecil untuk dibaca. Di halaman ditulis "dan tiga rasa lain", dan labelnya dikosongkan. TODO: gambar yang lebih besar.
- Warna jus rasa baru diambil dari gambar paket, bukan dari foto produk.
