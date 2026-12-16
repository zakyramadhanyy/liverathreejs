# Prompt: website scroll 3D Livera

Kamu senior creative developer (Three.js, GSAP, Astro). Bangun website satu halaman untuk **Livera**, produk jus asli yang dijual ke pelanggan, dengan pengalaman scroll sinematik dari awal sampai akhir.

Jawab dan tulis copy dalam Bahasa Indonesia. Kode, nama file, dan commit dalam bahasa Inggris.

## 1. Tujuan

1. Pengunjung paham produknya dan menekan tombol **Pesan** (ukuran 250 ml atau 1 liter).
2. Botol 3D di layar sama dengan botol yang diterima pelanggan.
3. Interaksinya setara https://oryzo.ai/: satu objek 3D yang terus hidup dan bertransformasi dari hero sampai footer.

**Batas dengan Oryzo:** ambil pola interaksi dan ritmenya saja. Jangan menyalin kode, aset, model, teks, atau komposisi visualnya. Oryzo adalah satire produk fiktif, sedangkan Livera produk sungguhan, jadi jangan memakai klaim bercanda.

## 2. Aset dan sumber kebenaran

Aset ada di `livera-3d-source/`:

| File | Isi |
|---|---|
| `foto-referensi.jpg` | Foto produk asli 250 ml |
| `start-bottle.glb` | Model 250 ml. Mesh: `Juice`, `Shell`, `Cap`, `Label` |
| `build.py` | Script Python (Blender `bpy`) pembuat model |
| `label.svg`, `label.png` | Label yang digambar ulang dari foto (sementara) |
| `cam.json` | Posisi kamera foto, untuk membandingkan model dengan foto |
| `view.js` | Contoh viewer: pencahayaan studio, material, kamera foto |

Kalau ada pertentangan, urutannya: **foto dan file label asli > `DESIGN.md` untuk tampilan, cerita, dan copy > prompt ini untuk teknis**. Baca `DESIGN.md` sampai selesai sebelum menulis kode.

**Dilarang mengarang** harga, stok, testimoni, rating, sertifikasi, kandungan gizi, masa simpan, link toko, atau klaim kesehatan. Yang belum ada ditulis `TODO:` di `src/content/product.ts` dan didaftar di akhir tiap phase. Section tanpa data asli disembunyikan, bukan diisi contoh.

Fakta yang sudah pasti dari label: Start Bottle by Livera, varian Orange Boost, 250 ml, bahan jeruk, apel, wortel, lemon, tulisan "All fresh, no added sugar". Klaim "Detoxing", "Boost Immunity", dan "Rich in Vitamin C" hanya tampil sebagai bagian label. Jangan diangkat jadi copy sampai pemilik memastikan klaimnya boleh dipakai untuk iklan.

## 3. Tech stack

| Kebutuhan | Pilihan | Versi |
|---|---|---|
| Framework | Astro (statis) + TypeScript strict | 7.5.2 |
| 3D | Three.js, `WebGLRenderer` | 0.187.0 |
| Animasi scroll | GSAP + ScrollTrigger | 3.15.1 |
| Smooth scroll | Lenis | 1.3.30 |
| Efek visual | postprocessing | 6.39.6 |
| Kompresi model | glTF Transform CLI | 4.5.1 |
| Tes | Playwright | 1.66.0 |
| Pipeline 3D | Python 3.13 + `bpy` | 5.3.1 |
| Setelah versi pertama | Rive / Spark | 2.60.0 / 2.4.0 |

- Node 22.23.4 ke atas. Kunci versi persis, tanpa `^`.
- Jangan naikkan Three.js ke 0.188: `postprocessing` 6.39.6 belum mendukungnya.
- Tanpa React atau Vue. Pakai komponen Astro dan modul TypeScript biasa.
- Pilih versi TypeScript yang didukung `astro check`, lalu kunci.

**Peran Python:** Python tidak berjalan di browser. Ia hanya dipakai offline untuk membuat model di Blender dan mengekspor GLB. Semua animasi di website memakai Three.js dan GSAP.

```bash
pip install bpy==5.3.1 numpy scipy opencv-python-headless
python build.py    # menghasilkan start-bottle.glb
npx @gltf-transform/cli@4.5.1 optimize start-bottle.glb public/models/bottle-250.glb \
  --compress meshopt --texture-compress webp \
  --join false --flatten false --simplify false --palette false --instance false
```

Perintah ini sudah diuji: 1,97 MB menjadi sekitar 420 KB, dan nama mesh tetap utuh. Pasang `MeshoptDecoder` di `GLTFLoader`.

## 4. Produk 3D

**250 ml:** pakai model yang ada. Jangan mengubah proporsi, warna jus, atau label demi gaya.

**1 liter:** foto dan ukurannya belum ada. Jangan memperbesar botol 250 ml, karena bentuk dan labelnya bisa berbeda. Sampai referensinya diberikan, pakai siluet netral bertanda "Segera hadir" dan buat strukturnya siap diganti dengan `bottle-1l.glb`.

**Keaslian:**
- Pencahayaan berangkat dari `view.js`. Render dengan `NoToneMapping` supaya warna jus tidak bergeser.
- Bloom, grain, dan color grading tidak boleh mengenai label atau mengubah warna jus di bab Pilih ukuran.
- Label terbaca jelas saat kamera dekat. Aktifkan anisotropic filtering.
- Embun, percikan, dan potongan buah adalah dekorasi, bukan bagian produk.

## 5. Arah visual dan copy

Ikuti `DESIGN.md` sepenuhnya: warna pastel, Instrument Sans, tata letak, gerak, dan naskah. Pakai token di sana, jangan menulis nilai warna atau ukuran langsung di komponen. Teks bertanda `[konfirmasi]` masuk ke daftar `TODO` dan tidak boleh tayang sebelum disetujui pemilik.

## 6. Alur scroll

Ceritanya: satu botol, dari dapur sampai ke tangan pelanggan. Dua belas bab beserta panjang, latar, cahaya, adegan, dan interaksinya ada di `DESIGN.md` bagian 5. Totalnya sekitar 24 layar di desktop dan 18 di mobile.

Satu `<canvas>` fixed untuk seluruh halaman. Botol yang sama berpindah pose antar-bab tanpa potongan, dan dirakit bertahap:

| Bab | `Shell` | `Juice` | `Cap` | `Label` |
|---|---|---|---|---|
| 1 Pembuka | ada | penuh | terpasang | terpasang |
| 2 sampai 4 | ada | kosong | lepas | lepas |
| 5 Tuang | ada | terisi mengikuti scroll (clipping plane) | lepas | lepas |
| 6 Tutup dan label | ada | penuh | berputar turun | membungkus badan |
| 7 sampai 11 | ada | penuh | terpasang | terpasang |
| 12 Penutup | ada | kosong | lepas | terpasang |

Leher botol di model sekarang belum punya ulir. Tambahkan di `build.py` setelah ada foto botol terbuka. Sebelum itu, jaga sudut kamera supaya bagian tersebut tidak terlihat dekat.

**Selalu terlihat setelah hero:** navbar ringkas dengan lompatan ke bab dan tombol **Pesan**. Pengunjung tidak boleh dipaksa menonton semuanya untuk membeli.

## 7. Aturan gerak

- Scroll adalah garis waktu: digulir naik, animasi mundur dengan mulus. Semua scrub memakai `scrub: 1`.
- Pose botol (posisi, rotasi, skala, kamera, cahaya) disimpan sebagai keyframe di satu file `src/scene/poses.ts`, dengan varian desktop dan mobile. Jangan menyebar angka di banyak file.
- Input kursor diredam secara frame-rate independent dan ditambahkan di atas pose scroll, bukan menggantikannya.
- Easing, durasi, dan cara teks masuk mengikuti `DESIGN.md` bagian 7.
- Jangan membajak scroll: tanpa snap paksa, dan kecepatan scroll tetap milik pengguna.
- `prefers-reduced-motion`: tanpa Lenis, pin, dan scrub. Tiap bab tampil sebagai pose diam dengan isi lengkap.

Satukan Lenis dan ScrollTrigger dalam satu loop:

```ts
const lenis = new Lenis({ autoRaf: false });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
```

## 8. Arsitektur

```
src/
  pages/index.astro
  components/chapters/     satu .astro per bab (HTML dan CSS)
  content/product.ts       semua copy, harga, link, TODO
  scene/
    Stage.ts               renderer, kamera, loop, resize, kualitas
    Bottle.ts              muat GLB, material, embun
    lighting.ts            studio dari view.js
    poses.ts               keyframe pose
    chapters/*.ts          enter / update(progress) / exit / dispose
  lib/scroll.ts            Lenis, ScrollTrigger, reduced motion
pipeline/                  build.py dan aset sumber
tests/
```

- Teks, harga, dan tombol selalu HTML asli, bukan digambar di canvas.
- HTML dan gambar poster tampil lebih dulu. Three.js dimuat setelahnya dengan dynamic import.
- Render hanya saat ada perubahan dan canvas terlihat. Berhenti saat tab tersembunyi.
- Tangani `webglcontextlost`, model gagal dimuat, dan browser tanpa WebGL: tampilkan poster, dan tombol Pesan tetap berfungsi.
- Buang geometri, material, dan tekstur yang tidak dipakai lagi.

## 9. Target kualitas

| Ukuran | Target |
|---|---|
| LCP / CLS / INP | < 2,5 detik / < 0,1 / < 200 ms |
| Frame rate | 60 fps di desktop, minimal 30 fps di HP Android menengah |
| JavaScript awal | < 100 KB gzip, di luar chunk 3D |
| Semua model awal | < 1,5 MB |
| Pixel ratio | maks. 2 di desktop, 1,5 di mobile, turun otomatis saat fps rendah |
| Browser | dua versi terakhir Chrome, Safari, Firefox, Edge |

Di mobile, matikan depth of field dan ganti material `transmission` dengan versi transparan biasa kalau fps di bawah target.

Aksesibilitas: navigasi keyboard lengkap, fokus terlihat, slider dan toggle bisa dipakai tanpa mouse, canvas punya deskripsi. SEO: meta, Open Graph, dan data terstruktur `Product` yang hanya berisi data asli.

## 10. Cara kerja

Urutan kerja, isi tiap phase, dan syarat lolosnya ada di `CLAUDE.md`. Selesaikan satu phase, laporkan, lalu tunggu persetujuan pemilik. Rive, Spark, dan suara tidak dikerjakan sebelum versi pertama tayang.

## 11. Dianggap selesai kalau

- [ ] `astro check`, build, dan semua tes Playwright lolos tanpa error di console.
- [ ] Dengan kamera dari `cam.json`, tepi botol meleset paling banyak 2 piksel dari foto pada lebar botol 268 piksel.
- [ ] Scroll turun, naik, dan lompat lewat navbar selalu berakhir di pose yang sama.
- [ ] Resize dan putar layar tidak merusak posisi.
- [ ] Tombol Pesan terlihat dan berfungsi di semua bab, juga saat WebGL mati.
- [ ] Mode reduced motion menampilkan semua isi.
- [ ] Sudah dites di HP fisik, bukan hanya emulator. Kalau tidak bisa, katakan terus terang.
- [ ] Tidak ada data karangan, dan semua `TODO` terdaftar.

## 12. Data dari pemilik

Isi sebelum Phase 3C. Yang bertanda bintang dibutuhkan lebih awal.

- [ ] ★ File label asli (AI, PDF, SVG, atau Figma)
- [ ] ★ Foto botol 1 liter: depan, samping, belakang, atas tutup
- [ ] ★ Diameter dan tinggi asli kedua botol (250 ml sekarang diperkirakan 52 × 156 mm)
- [ ] Foto 250 ml: belakang, samping, atas tutup, dan leher botol tanpa tutup
- [ ] Jawaban untuk daftar konfirmasi di `DESIGN.md` bagian 12 (proses dapur, penyimpanan dingin, pengantaran)
- [ ] Foto atau video dapur, dan tangan yang menerima botol
- [ ] Logo Livera dan warna brand
- [ ] Harga 250 ml dan 1 liter
- [ ] Link beli (WhatsApp, marketplace, atau toko sendiri)
- [ ] Varian rasa selain Orange Boost
- [ ] Cara simpan, masa simpan, izin edar, status halal
- [ ] Foto suasana dan testimoni asli yang boleh dipakai
