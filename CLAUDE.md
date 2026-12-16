# CLAUDE.md: Livera landing page

Landing page satu halaman untuk jus Livera (livera.id). Pengunjung mengikuti satu botol 3D dari dapur sampai ke tangannya, lalu memesan. Gaya interaksinya mengacu pada https://oryzo.ai/.

Jawab pemilik dalam Bahasa Indonesia. Kode, nama file, dan commit dalam bahasa Inggris.

## Baca sebelum bekerja

| File | Mengatur |
|---|---|
| `DESIGN.md` | Tampilan, cerita 12 bab, warna, huruf, gerak, naskah |
| `PROMPT-LIVERA.md` | Tech stack, arsitektur, target kualitas, data yang kurang |
| `docs/01-amati-oryzo.md` | Catatan pengamatan Oryzo |
| `livera-3d-source/` | Model, script Blender, label, foto produk |

Kalau bertentangan: foto dan label asli > `DESIGN.md` > `PROMPT-LIVERA.md`. Urutan kerja mengikuti file ini.

## Aturan tetap

1. **Tiga hal harus jelas di setiap layar:** apa yang sedang bergerak, ke mana harus menggulir, dan apa yang bisa dilakukan pengunjung (memesan).
2. **Hanya landing page.** Satu halaman, tanpa keranjang, login, CMS, blog, atau database. Tombol Pesan mengarah ke link dari pemilik.
3. **Tiru polanya, bukan barangnya.** Jangan menyalin kode, shader, model, gambar, teks, atau komposisi Oryzo.
4. **Botol harus sama dengan produk asli.** Jangan mengubah bentuk, warna jus, atau label demi gaya.
5. **Jangan mengarang** harga, klaim, testimoni, proses produksi, atau link. Tulis `TODO` di `src/content/product.ts`. Teks `[konfirmasi]` tidak boleh tayang.
6. **Satu phase dalam satu waktu.** Di akhir phase, laporkan lalu berhenti sampai pemilik menyetujui.
7. **Laporkan apa adanya.** Sebut yang gagal, yang belum dites, dan angka yang tidak tercapai.
8. Jangan menambah library atau menaikkan versi tanpa bertanya. Three.js tetap di 0.187.0.

## Perintah

```bash
npm run dev        # server lokal
npm run check      # astro check
npm run build      # hasil ke dist/
npm run preview    # cek hasil build
npm run test       # Playwright
npm run model      # kompres GLB ke public/models/
```

Buat semua script ini di awal Phase 3. Node 24.x.

---

## Phase 1: Amati, Tiru, Modifikasi

**Tujuan:** paham kenapa Oryzo terasa hidup, sebelum menulis kode.

1. Baca `docs/01-amati-oryzo.md`, lalu buka https://oryzo.ai/ di browser. Gulir pelan dari atas ke bawah, lalu naik lagi, di desktop dan mobile.
2. Verifikasi catatan itu dan lengkapi yang belum teramati: transisi antar-bab, perilaku saat digulir mundur, versi mobile, dan waktu muat.
3. Untuk tiap bab, isi tiga kolom: **Amati** (apa yang terjadi), **Tiru** (pola yang diambil), **Modifikasi** (wujudnya di Livera).
4. Susun daftar yang perlu dipelajari, urut dari yang paling berisiko bagi proyek ini.

**Hasil:** `docs/01-amati-oryzo.md` lengkap. **Belum ada kode website.**

**Lolos kalau:** tiap bab Livera di `DESIGN.md` punya pola asal yang jelas, atau alasan kenapa tidak memakai pola Oryzo.

Kalau browser tidak tersedia, katakan, dan pakai catatan yang ada. Jangan mengarang hasil pengamatan.

## Phase 2: Kebutuhan motion dan 3D

**Tujuan:** tahu persis apa yang harus dibuat, dan membuktikan bagian tersulitnya.

1. Buat tabel motion per bab: pemicu, yang bergerak, dari mana ke mana, panjang scroll, easing, versi mobile, versi reduced motion.
2. Buat daftar aset 3D: sudah ada, perlu diubah, perlu dibuat, perlu foto atau video dari pemilik. Cantumkan anggaran segitiga dan ukuran file.
3. Jalankan `build.py` dan kompres model. Pastikan mesh `Juice`, `Shell`, `Cap`, `Label` tetap terpisah.
4. Buat satu percobaan kecil di `spikes/pour/`: botol kosong terisi jus mengikuti scroll, maju dan mundur. Ini adegan paling berisiko.

**Hasil:** `docs/02-motion-3d.md` dan percobaan yang bisa dibuka.

**Lolos kalau:** pengisian jus terlihat wajar dari sudut kamera yang direncanakan, dan mulus saat digulir bolak-balik.

## Phase 3: Desain dan bangun

**Tujuan:** website utuh sesuai `PROMPT-LIVERA.md` dan `DESIGN.md`. Dibagi tiga, masing-masing berhenti untuk persetujuan.

| Bagian | Isi |
|---|---|
| **3A Fondasi** | Setup proyek, token desain, `Stage`, `Bottle`, scroll, bab 1, 2, dan 5 |
| **3B Cerita** | Bab 3, 4, dan 6 sampai 9 |
| **3C Jualan** | Bab 10 sampai 12, navigasi, tombol Pesan, SEO, data produk |

Urutan di tiap bab: HTML dan copy dulu, lalu pose botol diam, lalu scroll, terakhir interaksi kursor. Dengan begitu bab tetap terbaca walau animasinya belum jadi.

**Lolos kalau:** pemilik bisa menggulir di HP-nya sendiri lewat link preview, dan ceritanya dipahami tanpa penjelasan.

## Phase 4: Periksa 3D, GSAP, Three.js, dan detail kecil

**Tujuan:** halus, jelas, dan rapi. Perbaiki yang ditemukan, jangan hanya mencatatnya. Hasil di `docs/04-audit.md`.

**Aset 3D**
- [ ] Siluet cocok dengan foto memakai kamera `cam.json`: meleset paling banyak 2 piksel
- [ ] Label tajam saat dekat, warna jus tidak bergeser
- [ ] Model awal di bawah 1,5 MB, dan tidak ada tekstur lebih besar dari kebutuhan

**GSAP dan scroll**
- [ ] Satu timeline per bab, `scrub: 1`, dan `ease: "none"` untuk gerak yang terikat scroll
- [ ] Satu properti hanya dikendalikan satu timeline
- [ ] Hanya menganimasikan `transform`, `opacity`, dan nilai 3D. `filter: blur` hanya untuk judul
- [ ] Lenis dan ScrollTrigger memakai satu loop (`gsap.ticker`)
- [ ] `ScrollTrigger.refresh()` setelah font dan model dimuat. `gsap.matchMedia()` untuk desktop, mobile, dan reduced motion
- [ ] `markers` mati di build produksi

**Three.js**
- [ ] Ukur, jangan mengira: rekam Performance di Chrome saat menggulir seluruh halaman. Catat fps rata-rata, frame terburuk, dan `renderer.info`
- [ ] Target: 60 fps desktop, minimal 30 fps di HP Android menengah, tanpa jeda lebih dari 50 ms saat scroll
- [ ] Tidak membuat objek baru di dalam loop. Shader dan tekstur disiapkan sebelum bab muncul (`compileAsync`, `initTexture`)
- [ ] Memori tidak naik setelah lima kali gulir bolak-balik

**Kejelasan**
- [ ] Tiap bab punya satu gerak utama yang bisa disebut dalam satu kalimat
- [ ] Petunjuk gulir terlihat di hero, dan tidak ada layar yang terasa macet atau kosong
- [ ] Tombol Pesan selalu terlihat setelah hero

**Detail kecil yang sering terlewat**
- [ ] Favicon, ikon layar utama, gambar dan teks saat link dibagikan di WhatsApp
- [ ] Judul tab, deskripsi, `lang="id"`, `theme-color`, halaman 404
- [ ] Muat ulang di tengah halaman, tombol kembali, dan link langsung ke bab
- [ ] Putar layar HP, bilah alamat mobile yang muncul dan hilang (`svh`), poni layar
- [ ] Hover tidak tersangkut di layar sentuh, dan menyeret botol tidak mengunci scroll
- [ ] Fokus keyboard terlihat, zoom 200% tetap terbaca
- [ ] Font tidak meloncat saat dimuat, format harga `Rp 00.000`, ejaan benar
- [ ] Koneksi lambat, JavaScript mati, WebGL mati: isi dan tombol Pesan tetap ada
- [ ] Console bersih

Temuan di luar daftar ini boleh langsung diperbaiki kalau kecil dan tidak mengubah desain. Yang mengubah tampilan, copy, atau cakupan ditanyakan dulu.

## Phase 5: Cek ulang dan tayang di Vercel

**Tujuan:** aman ditayangkan. Kerjakan pemeriksaan ini dari awal, jangan mengandalkan hasil Phase 4.

**Sebelum deploy**
- [ ] `npm ci && npm run check && npm run build && npm run test` lolos di clone yang bersih
- [ ] Tidak ada `TODO`, `[konfirmasi]`, teks contoh, atau `console.log` di hasil build
- [ ] Harga, link Pesan, kontak, dan izin foto sudah dikonfirmasi pemilik
- [ ] Klaim di label dan copy sudah dipastikan boleh dipakai untuk iklan
- [ ] Tidak ada file rahasia atau aset mentah (`.blend`, `.psd`) di repo publik

**Pengaturan Vercel**
- Astro statis tidak memerlukan adapter. Build: `npm run build`, output: `dist`.
- Di `package.json`: `"engines": { "node": "24.x" }`.
- File di `/models/` diberi nama ber-hash atau versi, dengan cache panjang lewat `vercel.json`.
- Paket **Hobby hanya untuk pemakaian non-komersial**. Livera berjualan, jadi siapkan paket **Pro** sebelum tayang.

**Urutan tayang**
1. Deploy **preview**, lalu kirim link-nya ke pemilik.
2. Tes preview: Chrome, Safari, Firefox, satu Android fisik, satu iPhone fisik, dan Lighthouse mobile.
3. Klik semua link dan tombol Pesan sampai ke tujuan.
4. **Tunggu persetujuan tertulis pemilik** sebelum deploy produksi atau mengubah domain livera.id.
5. Setelah tayang: cek HTTPS, `www` dan non-`www`, gambar saat dibagikan, dan catat cara kembali ke versi sebelumnya.

**Hasil:** `docs/05-rilis.md` berisi hasil tes, masalah yang tersisa, dan cara rollback.

---

## Format laporan akhir phase

1. Hasil: apa yang jadi, dengan link atau screenshot (1440×900 dan 390×844)
2. Angka: fps, ukuran file, LCP, CLS
3. Belum beres atau belum dites
4. Yang dibutuhkan dari pemilik
5. Satu pertanyaan: lanjut ke phase berikutnya?
