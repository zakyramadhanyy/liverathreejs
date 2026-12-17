# Ganti rasa

Pengunjung memilih rasa di dua tempat: kartu di layar pembuka dan bagian Pesan. Keduanya selalu sama. Pilihan tersimpan di alamat halaman (`?rasa=summer-red`), jadi tautannya bisa dibagikan dan tetap berlaku setelah dimuat ulang.

## Yang berubah

| Bagian | Cara berubahnya |
|---|---|
| Jus | Warna baru naik dari dasar botol ke leher |
| Label | Berganti saat botol berputar dan label membelakangi kamera |
| Meja dapur | Buah dan bayangannya berganti, menyebar dari arah botol |
| Adegan buah, cairan yang dituang, busa, irisan yang jatuh | Mengikuti bahan dan warna rasa |
| Teks | Daftar bahan, jumlah bahan, nama rasa, keterangan untuk pembaca layar |
| Foto | Galeri, langkah, poster, dan kulit yang terbuka |
| Warna halaman | Aksen dan cahaya latar |

Bentuk botol dan tutup tidak pernah berubah. Berkas rasa lain baru diunduh saat dipilih.

## Menambah rasa

1. Tambahkan satu entri di `src/content/flavours.json`: nama, bahan (urutan label), isi label, warna jus dari foto produk, dan warna halaman. Pemilih rasa, teks, dan jumlah bahan mengikuti dengan sendirinya.
2. Kalau ada bahan baru, tambahkan:
   - namanya di `Ingredient` dan satu keterangan di `src/content/flavours.ts`
   - bentuk 3D-nya di `src/scene/Fruits.ts`
   - model untuk foto dan meja di `scripts/blender/flavours.py`, `near_set`, dan `stills.py`
3. `npm run labels` mencetak labelnya. Bandingkan dengan foto.
4. Buat meja dan fotonya dengan perintah di `docs/05-oryzo-style.md`, lalu `npm run poster`.
5. `npm run test` memeriksa bahwa semua berkas tiap rasa ada.

## Sumber data

- Nama, bahan, dan warna ketiga rasa dibaca dari foto produk pemilik.
- Bahan kelima Green Light tercetak "Horenzo" di label. Halaman memakai ejaan itu, dan modelnya dibuat sebagai bayam Jepang. TODO: dikonfirmasi pemilik.
- Ikon dan tulisan "CLEAN INGREDIENTS" di label baru digambar ulang dari foto Green Light, karena di foto Summer Red tidak terbaca. TODO: ganti dengan berkas label asli.
- Buah-buahannya model buatan sendiri, bukan foto bahan yang dipakai Livera.

## Hasil ukur, 17 Desember 2026

Diukur di satu Mac dengan Chrome; layarnya sedang dibatasi 30 Hz, jadi 30 fps adalah batas atas saat itu. "HP" berarti ukuran layar 390×844 dengan prosesor diperlambat 4 kali, bukan HP sungguhan.

| | Desktop | HP |
|---|---|---|
| Unduhan halaman penuh, satu rasa | 3,5 MB | 2,6 MB |
| Tambahan per rasa baru | 1,3 sampai 1,7 MB | 0,7 sampai 1,0 MB |
| Jeda dari klik sampai warna mulai berubah (server lokal) | 0,6 detik | 0,4 detik |
| Frame terlama saat berganti rasa | 35 ms | 66 ms, satu kali |
| Tekstur di memori setelah 40 kali ganti cepat | 32, tidak naik | tidak diukur |

Gambar meja dikirim ke GPU per potongan 512 piksel (`upload` di `src/scene/Bottle.ts`). Dikirim sekaligus, satu gambar menghentikan halaman sekitar 0,1 detik.
