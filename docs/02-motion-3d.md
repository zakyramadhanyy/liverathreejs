# Phase 2: Kebutuhan motion dan 3D

Tanggal: 16 Desember 2026.

## 0. Keputusan yang berlaku

Kalau berbeda dengan `DESIGN.md` atau `PROMPT-LIVERA.md`, bagian ini yang dipakai.

| # | Keputusan |
|---|---|
| 1 | Hanya botol 250 ml. Semua hal tentang 1 liter diabaikan, termasuk toggle ukuran dan form "Beri tahu saya" |
| 2 | Bab 10 berisi botol, harga, dan tombol Pesan. Judul "Start Bottle, 250 ml.", tautan navigasi "Pesan botol" |
| 3 | Label bukan lilitan. Ia bidang depan sekitar 97°, datang dari depan lalu menempel |
| 4 | Mobile: tombol "Pesan" menempel di bawah, disembunyikan saat bab punya tombol sendiri |
| 5 | Klaim hanya tampil sebagai bagian label, tidak menjadi copy sampai dipastikan boleh |
| 6 | Busa mengikuti tinggi isi. Embun dimatikan sebelum bab 7 |
| 7 | `build.py` dijalankan di salinan folder. `livera-3d-source/` satu-satunya sumber model |
| 8 | Node 24.x |
| 9 | Latar berganti dengan silang-pudar `opacity`. Scroll linear, easing kamera ditanam di jarak antar-keyframe |
| 10 | Loader hanya di area botol, teks langsung terbaca |
| 11 | (3A) Bab 2 di mobile 1,5 layar, bukan 1, supaya teksnya tidak menimpa botol |
| 12 | (3B) Bab 7 di mobile 1,8 layar, bukan 1,4, supaya slider masih terlihat saat embun muncul |

Pengganti sementara (**TODO**, bukan bentuk asli): leher botol generik, label dari `livera-3d-source/`, ukuran 52 × 156 mm.

## 1. Tabel motion

Aturan umum:

- Pemicu scroll memakai `ScrollTrigger` dengan `scrub: 1`, `ease: "none"`. Pergantian bab saling menimpa 15%.
- Teks masuk berdasarkan waktu: judul per kata (blur 12 px ke 0, naik 0,3em, jeda 60 ms, 900 ms, `--e-tuang`), paragraf `opacity` 480 ms sesudahnya.
- Latar berbaur selama 30% layar.
- Mobile: botol di dua pertiga atas, teks di sepertiga bawah. Desktop: botol di tengah atau sepertiga kanan.
- Reduced motion: tanpa Lenis, pin, scrub, blur, paralaks, dan gerak kursor. Tiap bab satu layar berisi pose diam dan teks lengkap.

Panjang ditulis desktop / mobile dalam tinggi layar.

| Bab | Pemicu | Yang bergerak | Dari → ke | Panjang | Easing | Versi mobile | Reduced motion |
|---|---|---|---|---|---|---|---|
| 0 Loader | Unduhan model | Isi garis botol | Kosong → penuh sesuai byte terunduh, lalu silang-pudar ke botol 3D di posisi sama | - | linear | Sama, lebih kecil | Tanpa garis: poster lalu botol |
| 1 Pembuka | Muat; scroll; kursor; seret | Bayangan jendela; botol | Botol ikut kursor maks. 6°, seret memutar; "Start Bottle" mengecil ke logo | 1 / 1 | `--e-tuang`, redaman kursor | Tanpa kursor. Seret horizontal saja (`touch-action: pan-y`) | Botol diam, judul besar, logo tetap |
| 2 Dapur | Scroll | Tutup, label, jus, kamera | Tutup naik dan menepi; label maju lepas; jus penuh → kosong; kamera turun; latar krem → susu | 1,5 / 1 | linear | Tutup dan label menepi lebih dekat | Botol kosong, tutup dan label di samping |
| 3 Bahan | Scroll; hover atau tap | Empat bahan, latar | Bahan masuk bergantian dari kanan, keluar ke kiri; latar aprikot → apel → wortel → lemon. **Botol kosong mengecil di sisi kiri** (usul) | 3,5 / 2,4 | linear; putar bahan `--e-tuang` | Bahan di atas, botol disembunyikan | Empat bahan berjajar |
| 4 Peras | Scroll | Aliran jus, kata "Diperas." | Bahan menyatu jadi garis lengkung yang tergambar menuju mulut botol; kata bergeser 4% berlawanan scroll | 2 / 1,4 | linear | Lengkung vertikal pendek | Gambar aliran utuh |
| 5 Tuang | Scroll | Isi botol, busa, aliran | Kosong → penuh. Laju volume tetap, jadi naik lebih cepat di leher | 2,5 / 1,8 | linear | Sama | Botol penuh |
| 6 Tutup dan label | Scroll; seret | Tutup, label | Tutup turun sambil berputar 2 putaran; label datang dari depan lalu menempel | 2 / 1,4 | linear | Seret horizontal saja | Botol lengkap |
| 7 Dingin | Scroll; slider | Kamera, embun | Kamera mendekat; kekuatan normal map 0 → 1; slider mengatur embun | 2 / 1,4 | antar-keyframe `--e-kamera` | Slider di bawah, area sentuh 44 px | Dekat, embun tetap, slider berfungsi tanpa transisi |
| 8 Perjalanan | Scroll | Tas, cahaya, kata "Berangkat." | Botol masuk tas; sorot lampu menyapu kiri ↔ kanan; geser horizontal | 2 / 1,4 | linear | Sapuan lebih sedikit | Botol di tas, satu cahaya |
| 9 Di tangan Anda | Scroll | Cahaya pintu, video tangan, botol | Cahaya hangat melebar; waktu video mengikuti scroll; botol 3D diganti botol di rekaman atau ditempel ke tangan (menunggu rekaman) | 2 / 1,4 | linear | Potongan video vertikal | Foto tangan memegang botol |
| 10 Pesan botol | Scroll; seret | Botol, harga | Botol naik ke pose foto produk; seret memutar | **1,5 / 1,2** (usul, dulu 2,5 / 1,8) | `--e-kamera` | Tombol di bawah harga | Pose foto |
| 11 Momen | Scroll | Foto pelanggan | Botol menepi; foto bergeser horizontal; bingkai 40% → penuh | 2 / 1,6 | linear | Satu foto per layar dengan penanda | Foto ditumpuk. Disembunyikan kalau tanpa data |
| 12 Penutup | Scroll | Kamera, tutup | Kembali ke meja bab 1; botol kosong, label terpasang, cahaya sore | 1 / 1 | `--e-kamera` | Sama | Pose diam |

Total: 23 layar desktop dan 17 mobile (dengan bab 10 usulan).

### Keadaan bagian botol

| Bab | `Shell` | `Juice` | `Cap` | `Label` | Embun |
|---|---|---|---|---|---|
| 1 | ada | penuh | terpasang | terpasang | 0 (lihat catatan) |
| 2 (transisi) | ada | penuh → kosong | terpasang → lepas | terpasang → lepas | 0 |
| 3, 4 | ada | kosong | lepas | lepas | 0 |
| 5 | ada | mengikuti scroll | lepas | lepas | 0 |
| 6 | ada | penuh | turun | menempel | 0 |
| 7 | ada | penuh | terpasang | terpasang | 0 → 1 |
| 8 sampai 11 | ada | penuh | terpasang | terpasang | 1 → 0 |
| 12 | ada | kosong | lepas | terpasang | 0 |

Catatan: foto produk memperlihatkan sedikit butiran air. Apakah bab 1 memakai embun tipis diputuskan di 3A saat dibandingkan dengan foto.

## 2. Aset 3D

### Sudah ada

| Aset | Segitiga | Catatan |
|---|---|---|
| `Cap` | 20.640 | 37% dari total, bisa diturunkan |
| `Juice` | 17.408 | |
| `Shell` | 18.304 | |
| `Label` | 96 | |
| **Total** | **56.448** | GLB 1,97 MB → **420 KB** (246 KB gzip) |

Tekstur setelah kompresi: jus 70 KB, label 61 KB, embun 56 KB (WebP).

### Perlu diubah

| Perubahan | Kapan |
|---|---|
| Leher berulir di `build.py` | Setelah ada foto botol terbuka |
| Ukuran botol (`R` di `build.py`) | Setelah ada ukuran asli |
| Label dari file asli | Setelah diterima |
| Segitiga `Cap` turun ke sekitar 10.000 | 3A, kalau siluet tetap sama |
| Cek ketajaman label setelah kompresi WebP | 3A |

### Perlu dibuat

| Aset | Bab | Anggaran |
|---|---|---|
| Cakram permukaan jus dan tekstur busa (sudah ada versi spike) | 5 | < 500 segitiga, tekstur dibuat di kode |
| Aliran tuang | 5 | < 200 segitiga |
| Jeruk, apel, wortel, lemon | 3, 4 | ≤ 8.000 segitiga dan ≤ 150 KB per buah. **Atau foto** |
| Garis aliran jus | 4 | ≤ 5.000 segitiga, dibuat di kode |
| Tas antar netral | 8 | ≤ 10.000 segitiga, ≤ 150 KB |
| Poster botol (dirender dari model) | 0, 1, fallback | ≤ 60 KB |

### Perlu foto atau video dari pemilik

| Aset | Bab | Anggaran |
|---|---|---|
| Dapur dan meja | 1, 2, 12 | ≤ 200 KB per gambar |
| Pintu | 9 | ≤ 200 KB |
| Tangan menerima botol | 9 | video ≤ 1,5 MB, dimuat belakangan |
| Foto pelanggan berizin | 11 | ≤ 150 KB per foto |
| Leher botol, belakang, samping, atas tutup | model | - |

### Anggaran keseluruhan

- Model yang dimuat di awal: di bawah 1,5 MB (botol sekarang 420 KB).
- Segitiga di layar: paling banyak 120.000, termasuk pass `transmission` yang menggambar benda buram dua kali.
- Draw call: paling banyak 30.

## 3. Pipeline model: hasil

`build.py` dijalankan di salinan folder dengan Python 3.13.18 dan `bpy` 5.3.1.

- Keluaran: 56.448 segitiga, diameter 52 mm, tinggi 156 mm, 254 ml sampai garis busa.
- Dibanding `start-bottle.glb` asli: JSON sama, hanya satu buffer normal yang beda (paling besar 0,0004).
- Kompresi dengan perintah di `PROMPT-LIVERA.md` §3: 420 KB. Mesh `Juice`, `Shell`, `Cap`, `Label` tetap terpisah.

Untuk mengulang (tanpa `python3.13` di sistem, pakai `uv`):

```bash
uv venv -p 3.13 .venv && uv pip install -p .venv/bin/python bpy==5.3.1 numpy scipy opencv-python-headless
cp livera-3d-source/{build.py,cam.json,label.png} <folder-kerja>/ && cd <folder-kerja> && python build.py
```

## 4. Percobaan tuang: `spikes/pour/`

```bash
cd spikes/pour
npm install
npm run dev      # lalu buka alamat yang tercetak
```

Cara kerjanya:

- Jus dipotong dengan `clippingPlanes`. Tingginya dihitung dari volume, jadi laju tuang tetap.
- Cakram berbusa menutup permukaan. Jari-jarinya dibaca dari mesh `Juice`.
- Shader jus menggeser pita busa mengikuti permukaan, lebih tipis saat menuang, dan kembali ke tekstur asli saat penuh.
- Leher generik (`TODO`) dibuat di kode. `build.py` tidak diubah.
- Ada dua kotak centang: aliran tuang, serta tutup dan label. `?plain` mematikan perubahan shader untuk membandingkan warna.

### Hasil

| Uji | Hasil |
|---|---|
| Turun dan naik di 8 posisi | Tinggi isi sama (selisih ≤ 0,2 mm, dari pembulatan posisi scroll) |
| Gulir terus 4 detik turun, 4 detik naik | Tidak ada gerak berbalik; lompatan terbesar 0,7% per frame |
| Waktu frame, desktop 1440×900 DPR 2 | Median dan p95 16,7 ms. Satu frame 83 ms di putaran pertama, tidak muncul lagi di dua ulangan |
| Waktu frame, emulasi mobile 390×844 | Median dan p95 16,7 ms, terburuk 16,8 ms |
| `renderer.info` | 7 draw call, 43.650 segitiga, 26 geometri, 10 tekstur |
| Penuh + tutup + label, dibanding model tanpa perubahan shader | Selisih rata-rata 0,01 dari 255 |
| Reduced motion | Satu layar, botol penuh |
| Ukuran build | JS 781 KB (214 KB gzip), model 420 KB |

Angka waktu frame berasal dari Chrome headless di Mac M1, bukan HP.

![Desktop](img/pour-desktop-1440x900.jpg)
![Mobile](img/pour-mobile-390x844.jpg)

### Belum dibuktikan

- Bentuk leher asli, dan apakah ulirnya mengganggu pandangan ke jus.
- HP Android menengah, iPhone, Safari, Firefox.
- Lenis. Belum dipasang, spike memakai scroll bawaan.
- Font Instrument Sans. Spike memakai font sistem.
- Botol yang miring atau berpindah. Bidang potong dan busa dihitung di ruang dunia dan menganggap botol tegak di titik nol. Di Phase 3 harus dipindah ke ruang botol.

## 5. Catatan untuk Phase 3

- Shader jus bergantung pada pemetaan `v = z / 5.4` di `build.py`. Kalau profil botol berubah, angka `FULL` dan `5.4` ikut diperiksa.
- JS awal harus di bawah 100 KB gzip, jadi Three.js dimuat dengan dynamic import setelah HTML dan poster.
