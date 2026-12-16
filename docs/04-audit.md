# Phase 4: Audit 3D, GSAP, Three.js, dan detail kecil

Diperiksa di Chrome pada MacBook. Ukuran HP adalah emulasi 390×844, bukan HP asli.
Status: **Lolos**, **Sebagian**, atau **Belum dites**.

## 1. Yang diperbaiki

| Temuan | Perbaikan |
|---|---|
| Draw call 43 (anggaran 30) | Daun wortel dan tas digabung jadi satu benda masing-masing. Sekarang 27 |
| Segitiga di HP sampai 124.170 (anggaran 120.000) | Buah, ulir leher, dan tetesan embun dibuat lebih ringan. Sekarang 119.954 |
| Objek baru dibuat di setiap frame | Pose dan data bantu dipakai ulang |
| Dua shader baru disiapkan saat HP sedang digulir | Semua disiapkan saat halaman dimuat |
| Tanpa JavaScript, tombol "Pesan" menutupi teks dan tombol bab 10 | Tombol pindah ke header |
| Zoom 200%: teks menimpa botol | Layar sempit tetapi melebar memakai tata letak samping |
| Gerak minimal: buah atau botol berada di belakang judul "Empat bahan" | Posisi gambar diam dinaikkan dan dirapatkan |
| Mengganti setelan gerak saat halaman terbuka membuat tampilan campur | Halaman memuat ulang |
| Warna hover tertinggal setelah diketuk di layar sentuh | Hover hanya untuk perangkat dengan kursor |
| Poni layar saat HP miring dan garis bawah iPhone | Jarak aman ditambahkan (belum dicoba di perangkat asli) |
| Pudarnya teks memakai `scrub: true` | Menjadi `scrub: 1` |

## 2. Aset 3D

| Pemeriksaan | Status | Catatan |
|---|---|---|
| Siluet cocok dengan foto, meleset ≤ 2 px | Sebagian | Tutup dan badan dalam 2 px. Puncak tutup meleset 3 px. Bahu kanan dan sebagian alas tidak bisa diukur otomatis karena plastik bening dan bayangan; secara mata terlihat cocok |
| Label tajam saat dekat | Lolos | Diperiksa di bab 7 (desktop, DPR 2) dan bab 10 (HP, DPR 3) |
| Warna jus tidak bergeser | Lolos | Empat titik dibandingkan dengan foto: rona beda paling banyak 4°, nilai warna beda paling banyak sekitar 20 dari 255 |
| Model awal < 1,5 MB | Lolos | 420 KB |
| Tekstur tidak berlebihan | Lolos | Jus 2048×1024, label 1024×2048, embun 1024×1024. Tidak diubah |

## 3. GSAP dan scroll

| Pemeriksaan | Status | Catatan |
|---|---|---|
| Satu timeline per bab, `scrub: 1`, `ease: "none"` | Sebagian | `scrub: 1` dan `ease: "none"` terpenuhi. Susunannya satu tween per nilai, bukan satu timeline per bab |
| Satu properti hanya dikendalikan satu animasi | Lolos | |
| Hanya `transform`, `opacity`, dan nilai 3D; blur hanya judul | Lolos | |
| Lenis dan ScrollTrigger satu loop | Lolos | |
| `ScrollTrigger.refresh()` setelah font dan model | Lolos | |
| `gsap.matchMedia()` untuk desktop, mobile, reduced motion | Sebagian | Dipakai untuk reduced motion. Desktop dan mobile dibedakan lewat ukuran layar |
| `markers` mati | Lolos | |

## 4. Three.js

| Pemeriksaan | Status | Catatan |
|---|---|---|
| Ukur fps, frame terburuk, `renderer.info` | Sebagian | Sebelum perbaikan: desktop 57–59 fps, HP emulasi 60 fps, terburuk 34 ms. Sesudahnya fps tidak bisa diukur ulang: baterai lemah membatasi layar di 30 Hz |
| Tanpa jeda > 50 ms saat scroll | Sebagian | Satu kali jeda 51 ms pada prosesor yang diperlambat 4×. Selain itu tidak ada |
| Minimal 30 fps di Android menengah | Belum dites | Prosesor diperlambat 4× tetap mengikuti 30 Hz, tetapi itu bukan pengganti HP asli |
| Tidak membuat objek baru di loop | Lolos | Untuk loop 3D |
| Shader dan tekstur siap sebelum bab muncul | Lolos | 21 program, tidak bertambah saat digulir |
| Memori tidak naik setelah lima kali bolak-balik | Lolos | 22 geometri, 16 tekstur, tetap |

| Angka | Desktop | HP emulasi |
|---|---|---|
| LCP lokal / jaringan diperlambat | 0,07 / 0,66 detik | 0,05 / 0,68 detik |
| 3D aktif, jaringan diperlambat | 5,4 detik | 5,4 detik |
| CLS | 0,002 | 0,005 |
| Segitiga tertinggi | 118.710 | 119.954 |
| Draw call tertinggi | 27 | 27 |

JavaScript awal 52 KB (gzip), bagian 3D 174 KB (gzip), seluruh hasil build 1,4 MB.

## 5. Kejelasan

| Bab | Satu gerak utama |
|---|---|
| 1 | Botol diam, cahaya jendela bergeser |
| 2 | Tutup dan label lepas, jus surut |
| 3 | Bahan lewat satu per satu |
| 4 | Bahan menjadi garis jus |
| 5 | Botol terisi |
| 6 | Tutup berputar turun, label menempel |
| 7 | Kamera mendekat, embun muncul |
| 8 | Tas muncul, lampu jalan lewat |
| 9 | Cahaya pintu membuka |
| 10 | Botol kembali ke pose foto produk |
| 12 | Jus surut dan tutup terbuka |

| Pemeriksaan | Status | Catatan |
|---|---|---|
| Petunjuk gulir di hero | Lolos | |
| Tidak ada layar yang terasa macet atau kosong | Sebagian | Ada jeda diam sekitar 0,5–1 layar: setelah bab 4 (botol kosong), setelah label menempel, dan di akhir bab 9 dan 10. Perlu keputusan pemilik |
| Tombol Pesan terlihat setelah hero | Lolos | Di HP, tombol menempel bersembunyi saat bab punya tombol sendiri |

## 6. Detail kecil

| Pemeriksaan | Status | Catatan |
|---|---|---|
| Favicon, ikon layar utama, gambar saat dibagikan | Sebagian | File ada. Pratinjau WhatsApp baru bisa dicoba setelah ada alamat publik. Favicon masih buatan sendiri |
| Judul, deskripsi, `lang="id"`, `theme-color`, 404 | Lolos | |
| Muat ulang di tengah, tombol kembali, link ke bab | Lolos | |
| Putar layar, `svh`, poni | Sebagian | 844×390 diperiksa. Bilah alamat dan poni belum dicoba di perangkat asli |
| Hover di layar sentuh, seret botol tidak mengunci scroll | Belum dites | Kode sudah disiapkan (`touch-action: pan-y`) |
| Fokus keyboard, zoom 200% | Lolos | Zoom ditiru dengan jendela 720×450 |
| Font tidak meloncat, ejaan | Lolos | Format harga belum bisa dicek karena harga belum ada |
| JavaScript mati, WebGL mati, model gagal dimuat | Sebagian | Isi tetap ada. Tombol Pesan ada tetapi nonaktif karena link belum ada |
| Console bersih | Lolos | |

## 7. Keputusan yang menunggu pemilik

1. Jeda diam di bagian 5: dipendekkan atau dibiarkan sebagai waktu membaca.
2. Pesan saat 3D gagal dimuat menyebut "Anda tetap bisa memesan", padahal link belum ada.
3. Di bab 12, label putih pada botol kosong hampir tidak terlihat.
4. Di HP, teks yang baru masuk sempat lewat di bawah tombol "Pesan".

## Catatan untuk Phase 5

Hasil build masih memuat `console.log` milik pustaka Three.js (bukan kode proyek). Phase 5 mensyaratkan build tanpa `console.log`, jadi ini perlu dibuang lewat pengaturan build.

Tes: `npm run check` tanpa error, `npm run test` 17/17 lolos.
