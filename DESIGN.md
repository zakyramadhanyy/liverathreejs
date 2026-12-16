# DESIGN.md: Livera

Acuan visual, gerak, dan copywriting untuk website scroll 3D Livera. Versi 2.0, menggantikan DESIGN.md sebelumnya yang bergaya playful.

Dipakai bersama `PROMPT-LIVERA.md`: file ini mengatur **tampilan, cerita, dan kata-kata**; prompt mengatur **teknis dan cara kerja**.

Tanda `[konfirmasi]` berarti isinya masuk akal tapi belum dipastikan pemilik. Teks bertanda itu tidak boleh tayang sebelum dikonfirmasi.

---

## 1. Ide utama

**Satu botol, dari dapur sampai ke tangan Anda.**

Pengunjung mengikuti botol yang sama sepanjang halaman. Ia melihat bahannya, melihat botol diisi, ditutup, diberi label, didinginkan, diantar, lalu diterima. Di akhir perjalanan, botol itu ditawarkan kepadanya.

Cahaya ikut bercerita: fajar di dapur, pagi terang saat botol jadi, redup di perjalanan, lalu hangat saat pintu dibuka.

### Tiga prinsip

1. **Botol adalah tokohnya.** Hanya satu hal bergerak penting dalam satu waktu. Selebihnya tenang.
2. **Mahal karena teliti, bukan karena ramai.** Ruang kosong, huruf besar, kalimat pendek, detail yang benar.
3. **Jujur.** Setiap kalimat bisa dibuktikan. Harga tinggi dijelaskan lewat proses, bukan kata sifat.

### Yang diambil dari Oryzo, dan yang dibalik

| | Oryzo | Livera |
|---|---|---|
| Objek | Satu objek 3D dari awal sampai akhir | Sama |
| Huruf | Satu sans, kata raksasa selebar layar, isi kecil | Sama, dengan Instrument Sans |
| Warna teks | Satu warna krem di hampir semua bagian | Satu warna cokelat espresso |
| Latar | Hampir semua gelap, satu bab terang | Hampir semua pastel terang, **satu bab gelap** |
| Isi | Fitur lelucon | Proses pembuatan yang nyata |
| Nada | Satire | Tenang, percaya diri |
| Panjang | Sekitar 63 layar | Sekitar 24 layar |

Pola geraknya boleh sama. Kode, aset, teks, dan komposisinya tidak boleh disalin.

---

## 2. Warna

Pastelnya diturunkan dari isi botol, jadi tiap warna punya alasan. Oranye jus adalah satu-satunya warna jenuh, dan tugasnya satu: menunjuk ke produk.

### 2.1 Token

| Token | Hex | Asal | Dipakai untuk |
|---|---|---|---|
| `--susu` | `#FFFBF4` | Putih cetakan label | Latar utama, teks di atas gelap |
| `--krem` | `#FBF1E3` | Kertas, meja kayu muda | Latar kedua |
| `--aprikot` | `#FFDDBF` | Busa jus | Bab Peras |
| `--persik` | `#FFCDB2` | Jus kena cahaya | Bab Tuang |
| `--lemon` | `#FBEEB8` | Lemon | Bahan |
| `--apel` | `#DDE8CB` | Apel | Bahan |
| `--wortel` | `#F9C9A8` | Wortel | Bahan |
| `--kabut` | `#E9E4EC` | Uap dingin | Bab Dingin |
| `--espresso` | `#2E1D12` | Kayu tua | Teks utama, tombol, bab Perjalanan |
| `--kayu` | `#6B5243` | Kayu | Teks pendukung |
| `--bakar` | `#A84300` | Oranye tua | Link dan aksen teks |
| `--jus` | `#F27A05` | Warna jus di foto | Bidang dan garis aksen, **bukan teks** |

Warna logo resmi Livera belum saya terima. Kalau ada, sesuaikan `--jus` dan `--bakar`, lalu hitung ulang kontrasnya.

### 2.2 Kontras (sudah dihitung, WCAG)

| Latar | `--espresso` | `--kayu` | `--bakar` | `--jus` |
|---|---|---|---|---|
| susu | 15,65 | 6,99 | 5,87 | 2,69 |
| krem | 14,45 | 6,45 | 5,42 | 2,49 |
| aprikot | 12,57 | 5,61 | 4,71 | 2,16 |
| persik | 11,25 | 5,02 | 4,22 | 1,93 |
| lemon | 13,86 | 6,19 | 5,20 | 2,38 |
| apel | 12,67 | 5,66 | 4,75 | 2,18 |
| wortel | 10,72 | 4,79 | 4,02 | 1,84 |
| kabut | 12,90 | 5,76 | 4,84 | 2,22 |

- `--espresso` dan `--kayu` aman untuk semua ukuran teks di semua pastel.
- `--bakar` di atas persik dan wortel hanya untuk teks 24 px ke atas.
- `--jus` tidak pernah dipakai untuk teks di latar terang. Di atas espresso boleh (5,81).

### 2.3 Aturan

- Satu bab, satu pastel, memenuhi layar dari tepi ke tepi. Jangan mencampur dua pastel dalam satu layar, kecuali saat berpindah.
- Perbandingan dalam satu layar: 85% pastel, 12% espresso, 3% oranye (di luar botol).
- Tanpa gradien pelangi, tanpa warna neon, tanpa hitam murni.
- Pastel mudah terlihat seperti produk anak-anak. Penangkalnya: teks espresso yang pekat, ruang kosong yang luas, dan tanpa bentuk gelembung atau sudut terlalu bulat.

```css
:root {
  --susu: #FFFBF4;  --krem: #FBF1E3;   --aprikot: #FFDDBF; --persik: #FFCDB2;
  --lemon: #FBEEB8; --apel: #DDE8CB;   --wortel: #F9C9A8;  --kabut: #E9E4EC;
  --espresso: #2E1D12; --kayu: #6B5243; --bakar: #A84300;  --jus: #F27A05;
  --garis: rgb(46 29 18 / .16);
}
```

---

## 3. Tipografi

**Instrument Sans** untuk semuanya. Lisensi OFL, gratis untuk komersial. Satu file variabel (latin, sekitar 57 KB) dengan tebal 400 sampai 700 dan lebar 75 sampai 100. Paket: `@fontsource-variable/instrument-sans` 5.3.1.

Kesan premium datang dari perbedaan ukuran yang ekstrem, bukan dari banyak font.

| Token | Ukuran | Tebal | Tinggi baris | Spasi huruf | Dipakai untuk |
|---|---|---|---|---|---|
| `--t-raksasa` | `clamp(4.5rem, 15vw, 15rem)` | 600 | 0,9 | -0,045em | Satu kata selebar layar |
| `--t-judul` | `clamp(2.5rem, 6vw, 6rem)` | 500 | 1,0 | -0,035em | Judul bab |
| `--t-sub` | `clamp(1.5rem, 2.6vw, 2.5rem)` | 500 | 1,15 | -0,02em | Kalimat pembuka, harga |
| `--t-isi` | `clamp(1.0625rem, 1.25vw, 1.25rem)` | 400 | 1,5 | 0 | Paragraf |
| `--t-kecil` | `0.9375rem` | 500 | 1,4 | 0 | Navigasi, tombol, keterangan |

- Tulis dalam **sentence case**. Tanpa huruf kapital semua dan tanpa label kecil berspasi lebar.
- Paragraf maksimal 46 karakter per baris dan 3 baris.
- Kata raksasa boleh memakai `font-stretch: 85%` supaya muat tanpa mengecilkan huruf.
- Harga dan volume memakai `font-variant-numeric: tabular-nums`.
- Judul memakai `text-wrap: balance`.
- Tidak ada miring, garis bawah dekoratif, atau teks bergradien.

---

## 4. Tata letak

- Grid 12 kolom, gutter 24 px, margin `max(4vw, 20px)`. Lebar isi maksimal 1440 px, sedangkan kata raksasa dan 3D melewati batas itu.
- Spasi kelipatan 8: 8, 16, 24, 40, 64, 104, 168.
- Botol di tengah atau sepertiga kanan. Teks di kiri bawah atau kiri atas, tidak pernah menutupi label.
- Satu layar maksimal memuat satu judul, satu paragraf, dan satu tindakan.
- Minimal 40% layar kosong.
- Mobile (di bawah 768 px): botol di dua pertiga atas, teks di sepertiga bawah, tombol Beli menempel di bawah layar.
- Sudut: 0 untuk foto dan bidang besar, 10 px untuk tombol dan input.
- Tanpa bayangan pada elemen UI. Bayangan hanya ada di dunia 3D.
- Garis pembatas 1 px `--garis`.

---

## 5. Alur cerita

Panjang dalam tinggi layar (desktop / mobile). Totalnya sekitar 24 / 18.

| # | Bab | Panjang | Latar | Cahaya | Adegan 3D | Interaksi |
|---|---|---|---|---|---|---|
| 0 | Loader | - | susu | - | Garis luar botol terisi jus sesuai unduhan asli | - |
| 1 | Pembuka | 1 / 1 | krem | Pagi, dari kanan | Botol jadi di meja dapur, bayangan jendela bergerak pelan | Botol mengikuti kursor, seret untuk memutar |
| 2 | Dapur | 1,5 / 1 | krem ke susu | Mundur ke fajar | Waktu mundur: tutup terangkat, label terlepas, jus surut sampai botol kosong. Kamera turun ke meja | Scrub |
| 3 | Bahan | 3,5 / 2,4 | jeruk: aprikot, lalu apel, wortel, lemon | Fajar lembut | Empat bahan datang bergantian, latar ikut berganti warna | Hover atau tap memutar bahan |
| 4 | Peras | 2 / 1,4 | aprikot | Menghangat | Bahan menjadi aliran jus yang membentuk garis lengkung | Scrub |
| 5 | Tuang | 2,5 / 1,8 | persik | Pagi penuh, tembus jus | Jus mengisi botol dari dasar ke leher, busa naik | Scroll mengatur isi botol |
| 6 | Tutup dan label | 2 / 1,4 | susu | Studio terang | Tutup berputar turun, label membungkus badan botol | Seret untuk melihat label |
| 7 | Dingin | 2 / 1,4 | kabut | Sejuk, kebiruan tipis | Embun muncul, kamera sangat dekat | Slider suhu mengatur embun |
| 8 | Perjalanan | 2 / 1,4 | **espresso** | Lampu jalan lewat bergantian | Botol di dalam tas antar, cahaya menyapu permukaannya | Geser horizontal |
| 9 | Di tangan Anda | 2 / 1,4 | krem | Pintu terbuka, cahaya hangat masuk | Tangan menerima botol, tutup menghadap pengunjung | Scrub |
| 10 | Pilih ukuran | 2,5 / 1,8 | susu | Studio seperti foto produk | 250 ml dan 1 liter dengan skala asli | Toggle ukuran, seret untuk memutar |
| 11 | Momen | 2 / 1,6 | lemon | - | Botol menepi, foto pelanggan bergeser horizontal | Geser horizontal |
| 12 | Penutup | 1 / 1 | persik | Sore | Botol kosong di meja yang sama dengan bab 1 | - |

**Momen yang paling penting adalah bab 5 dan 9.** Kalau waktu terbatas, bab lain disederhanakan, dua bab ini tidak.

### Cara membuat adegannya

- **Botol, jus, tutup, label:** 3D real-time. Mesh-nya sudah terpisah, jadi perakitan di bab 5 dan 6 bisa dilakukan.
- **Leher botol:** model sekarang belum punya ulir karena tertutup tutup. Perlu ditambah di `build.py` dari foto botol terbuka.
- **Pengisian jus:** potong mesh `Juice` dengan clipping plane, lalu tutup permukaannya dengan satu bidang bertekstur busa. Tidak perlu simulasi cairan.
- **Dapur dan pintu:** foto atau render diam sebagai latar, diberi paralaks halus. Jangan membangun seluruh dapur secara real-time.
- **Tangan:** video atau foto tangan sungguhan. Tangan 3D buatan mudah terlihat palsu dan langsung merusak kesan premium.

---

## 6. Copywriting

### 6.1 Suara

Seperti pemilik dapur yang tenang dan bangga pada pekerjaannya. Ia tidak membujuk, ia menunjukkan.

- Sapaan **Anda**.
- Kalimat pendek dengan titik. Satu kalimat, satu gagasan.
- Kata benda dan kata kerja konkret. Kata sifat hampir tidak ada.
- Tidak pernah meminta maaf atas harga, dan tidak pernah menyebutnya murah.

| Hindari | Sebabnya | Pakai |
|---|---|---|
| Premium, berkualitas tinggi, terbaik | Menyebut diri mahal justru terdengar murah | Tunjukkan detailnya |
| Promo, hemat, murah, diskon | Merusak posisi harga | Harga apa adanya |
| Segar banget, yuk, kak, tanda seru | Nada pasar | Kalimat biasa dengan titik |
| Detoks, imun, menyembuhkan | Klaim kesehatan, perlu dasar dan izin | Rasa, bahan, proses |
| Nikmati sensasi kesegaran alami | Bisa dipakai merek mana pun | "Empat bahan. Anda bisa menyebutkan semuanya." |

### 6.2 Naskah

| Bab | Judul | Isi |
|---|---|---|
| 1 Pembuka | **Start Bottle** (raksasa) | Jeruk, apel, wortel, dan lemon. Tanpa tambahan gula. |
| 2 Dapur | Semuanya dimulai di dapur. | Sebelum ada botol, ada meja, pisau, dan buah yang dipilih satu per satu. `[konfirmasi]` |
| 3 Bahan | Empat bahan. | Anda bisa menyebutkan semuanya. |
| 3a Jeruk | Jeruk | Rasa yang pertama Anda kenali. |
| 3b Apel | Apel | Manis yang datang dari buahnya sendiri. |
| 3c Wortel | Wortel | Memberi badan, dan warna yang lebih dalam. `[konfirmasi]` |
| 3d Lemon | Lemon | Penutup yang bersih. |
| 4 Peras | **Diperas.** (raksasa) | Tidak ada gula yang ditambahkan. Buahnya sudah cukup. |
| 5 Tuang | Diisi sampai ke leher. | 250 ml jus, dan busa tipis yang naik sendiri. |
| 6 Tutup dan label | Ditutup. Diberi nama. | Semua isinya tertulis di depan, bukan di belakang. `[konfirmasi]` |
| 7 Dingin | Dijaga tetap dingin. | Dari dapur kami sampai ke pintu Anda. `[konfirmasi]` |
| 8 Perjalanan | **Berangkat.** (raksasa) | Satu botol, menuju satu alamat. `[konfirmasi]` |
| 9 Di tangan Anda | Sekarang milik Anda. | Kocok sebentar. Buka. Minum selagi dingin. |
| 10 Pilih ukuran | Pilih botol Anda. | 250 ml, untuk satu orang. 1 liter, untuk satu meja. |
| 11 Momen | Di meja mereka. | Foto pelanggan asli dengan izin. Sembunyikan bab kalau belum ada. |
| 12 Penutup | Besok pagi, satu lagi? | Pesan Start Bottle |

### 6.3 Teks antarmuka

| Tempat | Teks |
|---|---|
| Tombol utama | Pesan sekarang |
| Tombol di navigasi | Pesan |
| Navigasi | Dapur, Bahan, Perjalanan, Pilih botol |
| Petunjuk hero | Gulir untuk mengikuti botolnya |
| Petunjuk seret | Seret untuk memutar |
| 1 liter belum tersedia | Segera hadir. Beri tahu saya |
| Stok habis | Habis hari ini. Pesan untuk besok `[konfirmasi]` |
| Model gagal dimuat | Tampilan 3D tidak bisa dimuat. Anda tetap bisa memesan. |

### 6.4 Menjual dengan harga berkelas

- Harga muncul di bab 10, setelah prosesnya terlihat. Pengunjung yang terburu-buru tetap bisa langsung ke sana dari tombol Pesan.
- Tulis harga satu baris, ukuran `--t-sub`, warna espresso: `Rp 00.000`. Tanpa harga coret, tanpa angka 9 di belakang, tanpa label promo, tanpa hitung mundur.
- Di bawah harga, satu baris alasan yang bisa dibuktikan: "Empat bahan. Tanpa tambahan gula. 250 ml."
- Bandingkan ukuran lewat kegunaan, bukan penghematan.
- Ongkos kirim dan jadwal antar ditulis di tempat yang sama. Biaya kejutan lebih merusak kesan premium daripada harga tinggi.

Desain tidak bisa menopang harga sendirian. Yang diterima pelanggan harus setara: botol bersih, label lurus, dingin saat tiba, dan kemasan antar yang rapi.

---

## 7. Gerak

Rasanya seperti menuang jus: mulai pelan, mengalir, lalu mengendap. Tidak memantul dan tidak menyentak.

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--e-tuang` | `cubic-bezier(.22, .8, .24, 1)` | Teks dan elemen masuk |
| `--e-kamera` | `cubic-bezier(.65, 0, .35, 1)` | Perpindahan kamera |
| `--d-cepat` | 180 ms | Hover, fokus |
| `--d-sedang` | 480 ms | Toggle, panel |
| `--d-lambat` | 900 ms | Judul masuk |

| Gerak | Cara |
|---|---|
| Scroll ke adegan | `scrub: 1`, pergantian bab saling menimpa 15% |
| Judul | Per kata: blur 12 px ke 0, naik 0,3em, jeda 60 ms |
| Kata raksasa | Terbuka dari balik botol, bergeser 4% berlawanan arah scroll |
| Paragraf | Opacity saja, 480 ms, setelah judul selesai |
| Pergantian latar | Warna bercampur selama 30% layar, jangan dipotong |
| Judul hero ke logo | Mengecil mengikuti scroll sampai menempel di navigasi |
| Botol mengikuti kursor | Maksimal 6 derajat, redaman halus |
| Bingkai foto | Membesar dari 40% lebar ke penuh |
| Tombol | Latar berganti espresso ke bakar dalam 180 ms, tanpa membesar |

**Reduced motion:** tanpa pin, scrub, blur, dan paralaks. Tiap bab menjadi gambar diam dengan teks lengkap.

---

## 8. Komponen

**Navigasi.** Setinggi 64 px, tanpa latar, teks espresso. Di bab Perjalanan berubah menjadi susu. Logo di kiri, empat tautan di tengah, tombol Pesan di kanan. Di mobile hanya logo dan menu.

**Tombol utama.** Latar espresso, teks susu, tinggi 52 px, padding samping 28 px, sudut 10 px. Hover: bakar. Fokus: garis luar 3 px espresso dengan jarak 3 px. Satu per layar.

**Tautan teks.** Warna bakar, garis bawah 1 px dengan jarak 4 px.

**Toggle ukuran.** Dua pilihan teks besar berdampingan, "250 ml" dan "1 liter". Yang aktif espresso penuh, yang lain kayu. Garis oranye 2 px bergeser di bawahnya. Bisa dipakai dengan tombol panah.

**Slider suhu.** Garis 1 px, pegangan 28 px susu dengan tepi espresso, area sentuh 44 px. Beri keterangan "Ilustrasi", karena ini visual, bukan pengukuran.

**Spesifikasi produk.** Daftar dua kolom dengan garis pembatas: isi, bahan, cara simpan, masa simpan. Tanpa ikon.

**Form "Beri tahu saya".** Satu input nomor WhatsApp atau email, satu tombol, satu baris tentang pemakaian datanya.

---

## 9. Foto dan 3D

- Cahaya dari satu jendela di kanan, seperti foto produk asli. Bayangan lembut ke kiri.
- Permukaan: kayu muda, linen, keramik polos, batu terang. Tanpa plastik warna-warni.
- Buah utuh atau sekali potong, dengan kulit yang nyata. Tanpa cipratan berlebihan dan buah melayang tanpa alasan.
- Orang: tangan, pakaian polos, gerak wajar. Tanpa pose tersenyum ke kamera.
- Warna jus tidak boleh diubah oleh grading. Acuannya `foto-referensi.jpg`.
- Label selalu tajam dan terbaca. Bloom dan blur tidak boleh mengenainya.

---

## 10. Lakukan dan jangan

| Lakukan | Jangan |
|---|---|
| Biarkan satu layar hanya berisi botol dan satu kata | Mengisi ruang kosong dengan ikon atau badge |
| Ganti warna saat cerita berganti | Ganti warna hanya supaya ramai |
| Tunjukkan proses yang benar-benar terjadi | Mengarang mesin, kebun, atau jam produksi |
| Satu bab gelap sebagai jeda | Menambah bab gelap karena terlihat mewah |
| Kutipan pelanggan asli, atau kosong | Testimoni dan rating contoh |

---

## 11. Pemeriksaan akhir

- [ ] Tanpa suara dan tanpa membaca, urutan dapur sampai tangan pelanggan tetap dipahami.
- [ ] Semua teks lolos kontras sesuai tabel 2.2.
- [ ] Hanya Instrument Sans yang dimuat.
- [ ] Tiap layar punya satu judul dan paling banyak satu tombol utama.
- [ ] Botol cocok dengan foto produk.
- [ ] Tidak ada kata dari daftar "Hindari".
- [ ] Semua `[konfirmasi]` sudah dijawab pemilik atau teksnya dihapus.
- [ ] Nyaman dibaca di layar 360 px.

## 12. Yang perlu dikonfirmasi pemilik

1. Proses sebenarnya: bagaimana buah dipilih, dicuci, diperas, dan dikemas?
2. Apakah jus disimpan dan dikirim dalam keadaan dingin sampai ke pelanggan?
3. Siapa yang mengantar, dan memakai kemasan apa?
4. Peran wortel dan bahan lain dalam rasa, menurut pembuatnya.
5. Logo dan warna resmi Livera.
6. Harga, jadwal antar, dan wilayah pengiriman.
7. Izin mengambil foto atau video di dapur asli. Ini aset paling berharga untuk cerita ini.
