# Versi gaya Oryzo

Dibuat 16 Desember 2026 atas permintaan pemilik: halaman harus serupa dengan https://oryzo.ai/ dalam gaya, latar, gerak, dan animasi, dengan botol Livera sebagai produknya. Permintaan ini menggantikan aturan 3 di `CLAUDE.md` untuk **komposisi dan gerak**. Yang tetap berlaku: kode, shader, model 3D, gambar, dan teks dibuat sendiri; tidak ada yang diambil dari situs Oryzo.

`docs/02-motion-3d.md` dan `docs/04-audit.md` menjelaskan versi sebelumnya.

## Adegan

| Act | Di Oryzo | Di Livera |
|---|---|---|
| Layar muat | Garis bantu membentuk tatakan, terisi sesuai kemajuan | Garis bantu membentuk botol, terisi sesuai kemajuan |
| `pembuka` | Meja dari atas, judul raksasa, kartu kaca | Meja dapur dari atas: kain hijau, buah, pisau. Awalnya tiga botol (Orange Boost, Summer Red, Green Light); saat digulir hanya botol pilihan di panel kiri yang ikut |
| `gelap` | Ruangan meredup, tatakan berputar | Ruangan meredup, botol berputar |
| `bahan` | Tangan, judul muncul per huruf, tepi layar menyala | Botol kosong, empat buah masuk ke aliran jus, tepi layar menyala |
| `bawa` | Kata raksasa di belakang produk, bingkai, galeri, sampul majalah yang membuka ke meja | Sama, dengan foto produk Livera dan sampul "PAGI" yang membuka ke dapur |
| `dapur` | Panel buram kiri, tiga keunggulan, pandangan panas, gambar garis, nama merek | Panel buram kiri, dapur dengan enam rasa berjajar (`onTable` di `src/content/packages.ts`; botol utama 3D, lima lainnya gambar dari `public/paket`), pandangan dingin, gambar garis botol menjadi huruf I di LIVERA |
| `kocok` | Kamera turun, tombol pesan rahasia | Kamera turun, botol berdiri, tombol "Kocok botolnya" |
| `embun` | Makro hitam putih, kartu penggeser | Makro embun, ruangan hitam putih, penggeser suhu |
| `kulit` | Kulit kayu terbelah, kata raksasa, berubah krem | Kulit jeruk terbelah, "hemat 20%", berubah krem, paket detox, tiga kartu |
| `cara` | Ulasan pelanggan | Tiga langkah menikmati. Ulasan menunggu ulasan asli |
| `poster` | Poster bergeser mendatar | Lima poster dari model botol |
| `pesan` | Pilihan model dan tabel | Botol 250 ml, tombol Pesan, tabel isi |
| `penutup` | Biji kopi berjatuhan | Irisan jeruk berjatuhan |

## Cara kerjanya

- Satu angka waktu dihitung dari posisi gulir. `src/scene/timeline.ts` mengubahnya menjadi pose botol, kamera, dan cahaya. `src/lib/film.ts` mengubahnya menjadi teks. Menggulir mundur memutar adegan yang sama ke belakang.
- Dapurnya set 3D dengan cahaya yang sudah dipanggang ke tekstur (`src/scene/Kitchen.ts`), jadi HP hanya menggambar tekstur, tidak menghitung bayangan.
- Canvas transparan. Kata raksasa berada di belakangnya, teks lain di depannya.
- Gerak dikurangi: tiap adegan menjadi satu gambar diam. Tanpa WebGL atau JavaScript: gambar pembuka dan semua teks tetap ada.

## Membuat ulang aset

Perlu Python 3.13 dengan paket `bpy` 5.x (Blender tanpa jendela), `numpy`, dan `Pillow`.

```bash
cd scripts/blender
python bake.py  <bake>                     # ruangan: set.glb, dinding, rak, bayangan botol
python bake.py  <bake>/<rasa> <rasa>       # isi meja satu rasa, sekitar 9 menit di M1
python stills.py <foto>/<rasa> <rasa>      # foto produk satu rasa, sekitar 8 menit
python pack.py  <bake> <kosong>            # ke public/kitchen
python pack.py  <bake>/<rasa> <foto>/<rasa> <rasa>   # ke public/rasa/<rasa>
cd ../..
npx gltf-transform optimize <bake>/set.glb public/models/kitchen.v2.glb --compress meshopt --join false --flatten false --simplify false --palette false --instance false
npx gltf-transform optimize <bake>/<rasa>/near.glb public/rasa/<rasa>/near.v2.glb --compress meshopt --join false --flatten false --simplify false --palette false --instance false
npm run labels                             # label tiap rasa dari label.svg
npm run build && npm run preview           # lalu, di terminal lain:
npm run poster                             # gambar pembuka tiap rasa, gambar saat dibagikan, ikon
```

Satu grup saja: `python bake.py <bake>/<rasa> <rasa> near,glb`. Cara menambah rasa ada di `docs/06-ganti-rasa.md`. Nama file memakai versi (`.v1.`); naikkan versinya kalau isi berubah setelah tayang.
