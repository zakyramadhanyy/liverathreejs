# Phase 1: Amati, Tiru, Modifikasi

Referensi: https://oryzo.ai/ (dibuat studio Lusion, produknya fiktif). Diamati 16 Desember 2026.

## 0. Cara mengamati dan batasnya

| Hal | Cara |
|---|---|
| Desktop 1440×900 | Chrome 159 headless, GPU Apple M1. Digulir bertahap dengan roda, direkam tiap setengah layar, turun 125 posisi lalu naik lagi |
| Mobile 390×844 | Emulasi iPhone di Chrome yang sama. Digulir bertahap lewat `scrollBy`, turun 121 posisi lalu naik lagi |
| Cek silang | Chrome biasa (viewport 1440×705) untuk navbar dan slider suhu |

**Belum atau tidak bisa diamati:**

- HP fisik, Safari, dan Firefox. Angka mobile berasal dari emulasi di Mac, jadi terlalu optimistis untuk Android menengah.
- Gulir dan seret dengan jari. Event sentuh sintetis macet di headless.
- Video perkenalan di hero tidak terbuka saat diklik dalam tes otomatis.
- Suara. Tidak ada file audio yang termuat.
- fps. Belum diukur.
- Gerak halus antara dua gambar rekaman. Transisi disimpulkan dari gambar berurutan, bukan video.

Posisi ditulis dalam "layar" (tinggi viewport) pada desktop.

## 1. Kesan pertama

Urutan saat memuat:

1. Bidang hijau zaitun polos.
2. Garis bantu dan lingkaran kecil bergaya alat desain vektor.
3. Lingkaran membesar, lalu terisi melingkar seperti penunjuk kemajuan.
4. Lingkaran itu **persis di posisi dan ukuran benda 3D**, lalu berubah menjadi bendanya. Latar meja muncul dari buram.
5. Nama raksasa dan teks masuk terakhir.

| Kondisi (profil kosong) | Loader hilang | LCP | Terunduh awal | CLS |
|---|---|---|---|---|
| Desktop, muatan pertama | 9,0 detik | 8,7 detik | 14,9 MB, 141 request | 0 |
| Desktop, muatan kedua (cache mati) | 3,1 detik | 2,6 detik | 14,9 MB | 0 |
| Mobile, tanpa batas jaringan | 2,9 detik | 2,4 detik | 9,1 MB, 116 request | 0 |
| Mobile, simulasi Fast 4G | 7,1 detik | 6,7 detik | 9,1 MB, masih mengunduh sampai detik 22 | 0 |

Selisih dua muatan desktop besar, kemungkinan karena cache CDN atau jaringan. Jangan dijadikan patokan tunggal.

**Tiru:** loader yang berubah menjadi benda utama tanpa potongan, dan halaman dibuka sebelum semua aset selesai.
**Jangan tiru:** ukuran unduhan dan layar polos 3 detik tanpa informasi apa pun (muatan pertama desktop).

## 2. Teknologi

### Pasti (terbaca dari halaman, script, atau jaringan)

| Temuan | Bukti |
|---|---|
| Three.js r178, dimodifikasi Lusion | `window.__THREE__` dan bundle |
| GSAP **SplitText** 3.14.2 | Header lisensi di bundle |
| Rive | `rive.wasm` 661 KB dan `oryzo.riv` |
| Gaussian splat | 2 file `.sog`, ada versi `_MOBILE` |
| Geometri format biner sendiri | 25 file `.buf`, termasuk animasi kamera dan benda. Tidak ada GLB |
| Tekstur WebP dan AVIF | Banyak yang punya versi `_MOBILE` |
| 2 video MP4, dimuat tanpa suara | Galeri |
| Font Halyard Display (Adobe Fonts), Literata, DM Mono | CSS |
| 6 canvas | 1 WebGL utama (fixed), loader, galeri, kurva, 2 Rive |
| Pixel ratio canvas utama dibatasi 1,5 | Ukuran buffer di DPR 2 dan 3 |
| Folder `_astro/`, hosting dengan Cloudflare Insights | URL aset dan request |

Total setelah digulir sampai habis: 18,2 MB (desktop) dan 16,3 MB (mobile). Bundle JS sekitar 1,1 MB (297 KB terkompresi).

### Dugaan

| Temuan | Alasan hanya dugaan |
|---|---|
| Situs dibangun dengan Astro | Hanya dari pola nama folder |
| Bloom, SMAA, teks MSDF, clipping, transmission, Web Worker | Kata kuncinya ada di bundle, tetapi pemakaiannya tidak dipastikan |
| Gulir memakai kode sendiri | Jejak Lenis dan ScrollTrigger tidak ditemukan |
| Animasi memakai mesin buatan sendiri | Jejak inti GSAP selain SplitText tidak ditemukan. Bisa juga tersamarkan |

Catatan Lusion: PBR real-time sempat dicoba tetapi belum mencapai mutu yang mereka mau, sehingga sebagian memakai splat dari render offline. Bagian 4 sampai 7 artikelnya belum terbit saat dicek.

## 3. Bab per bab: Amati, Tiru, Modifikasi

Desktop 63 layar, mobile 61 layar.

| Bab Oryzo | Desktop | Mobile | Bab Livera |
|---|---|---|---|
| Loader | - | - | 0 |
| Hero | 1 | 1 | 1 |
| AI | 8 | 8 | 2, 9 |
| Wearable | 13,3 | 13,3 | 4, 11 |
| Features | 10,5 | 10,5 | 3, 7 |
| Encryption | 4 | 4 | 6, 12 |
| Grip | 4 | 4 | 7 |
| Sustainability | 5,7 | 6,9 | 8 |
| Testimonies | 2,5 | 2,7 | 11 |
| Social | 8,5 | 4,8 | 8, 11 |
| Product | 3,2 | 2,4 | 10 |
| Open weight + footer | 2,3 | 3,3 | 12 |

Tingkat kesulitan di bawah adalah perkiraan untuk membuat versi Livera, bukan untuk meniru Oryzo.

### Hero
- **Amati:** benda dilihat tegak lurus dari atas di meja kerja. Nama raksasa kiri atas, satu kalimat di kanan, petunjuk gulir di bawah. Tampil begitu loader selesai. Gerak kursor tidak menggeser benda secara terlihat (hanya kartu video yang miring). Menyeret benda malah menyorot teks.
- **Tiru:** satu benda di tengah, satu nama raksasa, satu kalimat, satu petunjuk.
- **Modifikasi (bab 1):** botol di meja dapur, cahaya pagi dari kanan, "Start Bottle" raksasa. Tambahan khas Livera: botol mengikuti kursor maksimal 6 derajat dan bisa diseret.
- **Kesulitan: sedang.** Botol bening dan label tajam lebih sulit daripada benda buram. Seret tidak boleh mengunci scroll di HP.

### AI
- **Amati:** dipicu gulir. Meja meredup jadi cokelat gelap, benda tetap di tengah, nama mengecil menjadi logo di navbar. Benda berputar salto dengan satu cahaya tepi (layar 1,5 sampai 3). Judul muncul dari buram, lalu tangan naik dari bawah dan memegang benda (4 sampai 8). Bingkai warna bergerak sendiri berdasarkan waktu.
- **Tiru:** lingkungan berganti sementara benda tetap; judul hero menjadi logo; teks dari buram; tangan datang dari bawah menerima benda.
- **Modifikasi (bab 2):** judul menempel ke navbar, lalu waktu mundur: tutup terangkat, label lepas, jus surut. Latar tetap terang (krem ke susu).
- **Modifikasi (bab 9):** tangan naik dan menerima botol, memakai **video atau foto tangan asli**, bukan tangan 3D.
- **Kesulitan: sedang (bab 2), sulit (bab 9).** Bab 9 harus menyambungkan botol 3D dengan rekaman tangan: perspektif, cahaya, dan skala harus cocok, dan bergantung pada foto dari pemilik.

### Wearable
- **Amati:** kata raksasa masuk dari kanan dan berada di belakang benda. Benda dibungkus, sobek, lalu masuk ke bingkai foto. Foto berganti dengan sapuan horizontal saat digulir, dengan thumbnail di kiri dan kanan. Bingkai terakhir membesar menjadi layar penuh.
- **Tiru:** kata raksasa berlapis dengan benda 3D; bingkai membesar menjadi adegan; galeri yang digerakkan gulir vertikal.
- **Modifikasi (bab 4):** "Diperas." di belakang aliran jus. **(Bab 11):** galeri foto pelanggan, bingkai 40% ke penuh.
- **Kesulitan: sedang.** Lapisan teks di belakang canvas mudah. Aliran jus yang meyakinkan di bab 4 adalah bagian sulitnya dan tidak punya contoh di Oryzo.

### Features
- **Amati:** panel kiri tetap, adegan kanan berganti tiga kali: cangkir di meja, tampilan warna panas, lalu gambar teknik. Di tampilan panas ada slider suhu vertikal. Saat diseret, saya tidak melihat perubahan gambar yang jelas. Di mobile, panel menjadi kartu di bawah dan label kecil di atas.
- **Tiru:** panel teks tetap dengan adegan berganti; slider di samping benda.
- **Modifikasi (bab 3):** judul "Empat bahan." tetap, bahan dan warna latar berganti. **(Bab 7):** slider suhu yang jelas mengubah embun, garis 1 px, area sentuh 44 px, keterangan "Ilustrasi".
- **Kesulitan: sedang.** Butuh empat model atau foto bahan dengan gaya yang sama.

### Encryption
- **Amati:** kembali ke meja terang, kamera miring 3/4. Ada input dan satu tombol; menekannya membuat benda melayang, terbalik, dan memperlihatkan ukiran di bawahnya.
- **Tiru:** satu tindakan kecil yang membalik benda untuk memperlihatkan sisi lain; kembali ke meja yang sudah dikenal.
- **Modifikasi (bab 6):** tutup berputar turun, label membungkus, lalu seret untuk melihat label. **(Bab 12):** kembali ke meja bab 1.
- **Kesulitan: sedang.** Label harus membungkus tanpa melar dan tetap terbaca.

### Grip
- **Amati:** kamera menukik ke sisi benda sampai tekstur memenuhi layar, warna hilang menjadi hitam putih. Kartu kecil berisi angka, dan titik yang bisa diseret di bawahnya.
- **Tiru:** satu bidikan makro sebagai pergantian suasana.
- **Modifikasi (bab 7):** kamera sangat dekat ke dinding botol, embun muncul, latar kabut. Warna jus tidak dihilangkan.
- **Kesulitan: sulit.** Embun dekat butuh normal map dan material yang tidak merusak label.

### Sustainability
- **Amati:** tekstur kulit kayu memenuhi layar, lalu **terbelah seperti tirai** memperlihatkan satu kata selebar layar. Latar gelap kemudian berbalik menjadi krem, warna teks ikut terbalik. Setelah itu tiga kartu bergulir biasa.
- **Tiru:** satu kata selebar layar; pembalikan terang dan gelap sebagai jeda.
- **Modifikasi (bab 8):** kebalikannya, satu-satunya bab gelap, dengan "Berangkat." raksasa dan lampu jalan menyapu botol.
- **Kesulitan: mudah** untuk warna dan kata, **sedang** untuk sapuan cahaya.

### Testimonies
- **Amati:** benda berputar di tengah, kutipan di kiri, foto di kanan, baris aktif terang dan lainnya redup. Di mobile jadi satu kolom dan benda berada **di belakang kutipan**, sehingga sebagian sulit dibaca.
- **Tiru:** satu kutipan aktif pada satu waktu.
- **Modifikasi (bab 11):** kutipan hanya kalau asli dan berizin. Botol menepi, tidak menutupi teks.
- **Kesulitan: mudah.**

### Social
- **Amati:** panel gambar besar bergeser ke samping mengikuti gulir vertikal. Di mobile satu kartu penuh dengan garis penanda posisi, dan panjangnya turun dari 8,5 ke 4,8 layar.
- **Tiru:** geser horizontal dengan penanda posisi.
- **Modifikasi (bab 8 dan 11):** adegan perjalanan dan foto momen.
- **Kesulitan: mudah.** `pin` dan `x` di ScrollTrigger.

### Product
- **Amati:** benda naik ke tengah, nama raksasa, tiga tombol varian. Memilih varian mengubah model 3D (jumlah tumpukan), deskripsi, dan tiga poin. Di bawahnya tabel perbandingan, yang **dihapus di mobile**.
- **Tiru:** pemilih varian yang langsung mengubah benda di layar.
- **Modifikasi (bab 10):** botol 250 ml, harga satu baris, tombol Pesan. Tanpa pilihan ukuran (keputusan Phase 2).
- **Kesulitan: mudah.**

### Open weight dan footer
- **Amati:** halaman dokumen biasa bergaya makalah, ajakan penutup, partikel biji kopi, form email, dan pernyataan bahwa produknya fiktif.
- **Tiru:** penutup yang tenang dengan satu ajakan.
- **Modifikasi (bab 12):** botol kosong di meja bab 1, penutup berupa ajakan "Satu aplikasi untuk member Livera" dengan tombol ke app.livera.id.
- **Kesulitan: mudah.**

## 4. Transisi antar-bab

| Pindah (layar) | Benda | Kamera | Cahaya | Latar | Teks |
|---|---|---|---|---|---|
| Loader → Hero | Lingkaran menjadi benda | Diam, dari atas | Buram ke tajam hangat | Zaitun ke meja | Masuk terakhir |
| Hero → AI (0 ke 1,2) | Tetap di tengah, sedikit membesar | Diam | Meja padam, tersisa cahaya tepi | Meja ke cokelat gelap | Teks hero hilang (selesai di 0,45), teks baru masuk (dari 0,6), nama jadi logo |
| AI → Wearable (7,7 ke 9,2) | Lepas dari tangan, berputar miring | Diam | Tetap redup | Tetap gelap | Teks pudar, bingkai penunjuk muncul, kata raksasa masuk dari kanan |
| Wearable → Features (20 ke 22) | Muncul sebagai alas cangkir | Bingkai membesar ke penuh | Studio gelap ke siang | Gelap ke meja | Panel kiri muncul |
| Features → Encryption (31 ke 33) | Kembali utuh di meja | Dari atas ke miring 3/4 | Gelap ke siang | Logo besar mengecil, meja muncul | Judul tengah dari buram |
| Encryption → Grip (35 ke 36,5) | Membesar sampai jadi tekstur | Menukik dekat | Hangat ke netral | Warna ke hitam putih | Judul dari buram |
| Grip → Sustainability (39 ke 42) | Berganti kulit kayu | Makro | Tepi kayu menyala saat terbelah | Terbelah ke gelap | Kata raksasa tersingkap dari kiri |
| Gelap → krem (43) | - | - | Terang | Warna bercampur | Warna teks terbalik |
| Testimonies → Social (48,5) | Terdorong ke atas | - | - | Panel gambar naik | Gulir biasa |
| Social → Product (57) | Naik ke tengah | Miring ke depan | Sorot hangat dan sketsa merah | Gelap | Nama raksasa naik |

**Pola umum:** hampir setiap perpindahan mengubah paling banyak satu hal besar pada benda, sementara latar berbaur. Teks lama selalu hilang lebih dulu sebelum teks baru masuk.

## 5. Gulir mundur

- Sebagian besar posisi terlihat sama saat turun dan naik. Adegan memang terikat pada posisi gulir.
- **Tidak sepenuhnya.** Di layar 25,5 dan 32,5, hasilnya berbeda menurut arah datang, walau sudah ditunggu 4 detik (satu arah masih warna panas, arah lain sudah meja). Sebagian transisi tampaknya dipicu ambang dan berjalan dengan waktu.
- Gerak yang berjalan sendiri: bingkai warna, video, sapuan galeri.
- Desktop: satu dorongan roda 600 px hanya menggerakkan 200 px, lalu berhenti dalam sekitar 0,4 detik. Jadi gulirnya diredam kode. Tidak ada snap ke bab.
- Mobile memakai gulir bawaan browser.

**Untuk Livera:** pose harus murni fungsi posisi gulir. Lompat lewat navbar dan gulir naik harus berakhir di pose yang sama (sudah tercantum di `PROMPT-LIVERA.md` bagian 11).

## 6. Interaksi

| Interaksi | Hasil pengamatan | Untuk Livera |
|---|---|---|
| Kursor di hero | Benda tidak bergeser secara terlihat | Botol mengikuti kursor (ide Livera sendiri) |
| Seret benda | Tidak memutar benda secara berarti. Di hero malah menyorot teks | Seret harus benar-benar memutar, `user-select: none` |
| Hover tangan ("try to hover") | Tidak terlihat perubahan di gambar diam | Jangan andalkan hover tersembunyi |
| Slider suhu | Lebar area 9 px, tanpa peran ARIA, efek tidak jelas | Area 44 px, efek nyata, bisa keyboard |
| Titik seret di Grip | Titik berpindah | Tidak dipakai |
| Tombol balik | Berfungsi, benda terbalik | Pola umpan balik yang baik |
| Pemilih varian | Berfungsi, model dan teks berganti | Tidak dipakai, hanya ada satu ukuran |
| Navbar | Lompat cepat (kurang dari 0,5 detik) dengan pudar. **Sesudahnya tampilan tetap redup**, juga setelah digulir. Terjadi di headless dan Chrome biasa | Tes wajib: hasil lompat sama dengan hasil gulir |
| Menu mobile | Laci dari kanan, empat tautan besar | Dipakai |
| Keyboard | Tab pertama langsung ke footer, tautan navbar terlewat. PageDown dan Spasi menggulir satu layar | Urutan fokus dimulai dari navbar |
| Reduced motion | Tinggi halaman dan tampilan tidak berubah | Wajib dibuat versi diam |

Petunjuk "scroll to continue" muncul di banyak bab dan hilang saat ada panel atau kontrol.

## 7. Mobile dibanding desktop

| Bagian | Di mobile |
|---|---|
| Navbar | Logo dan tombol Menu |
| Tata letak | Judul di atas, benda di tengah, paragraf di bawah. Benda lebih besar relatif ke layar |
| Kata raksasa | Dipecah dua baris atau dikecilkan |
| Galeri Wearable | Thumbnail samping dihapus, tinggal satu bingkai |
| Features | Panel kiri menjadi kartu bawah dan label atas |
| Social | Satu kartu penuh, 8,5 ke 4,8 layar |
| Product | Tabel perbandingan dihapus, 3,2 ke 2,4 layar |
| Testimonies | Satu kolom, benda menimpa kutipan |
| Aset | Tekstur, splat, dan sebagian model versi `_MOBILE`. Unduhan awal 9,1 MB |
| Panjang total | Hampir sama (61 layar). Bab 3D tidak dipersingkat |

## 8. Peta cakupan bab Livera

| Bab Livera | Pola asal dari Oryzo | Kalau tidak ada atau berbeda | Kesulitan |
|---|---|---|---|
| 0 Loader | Loader berubah menjadi benda | Garis botol terisi sesuai unduhan asli | Sedang |
| 1 Pembuka | Hero | Kursor dan seret adalah tambahan Livera | Sedang |
| 2 Dapur | AI: judul jadi logo, lingkungan berganti | Waktu mundur khas Livera; latar tidak digelapkan | Sedang |
| 3 Bahan | Features: panel tetap, adegan berganti | Empat bahan berwarna adalah khas Livera | Sedang |
| 4 Peras | Wearable: kata raksasa di belakang benda | Aliran jus tidak ada padanannya | Sulit |
| 5 Tuang | **Tidak ada** | Oryzo tidak punya benda yang terisi atau cairan yang naik. Dirancang sendiri | Sulit |
| 6 Tutup dan label | Encryption: benda dibalik dan dimainkan | Perakitan tutup dan label khas Livera | Sedang |
| 7 Dingin | Grip (makro) dan slider Features | Warna tidak dihilangkan; slider harus terasa | Sulit |
| 8 Perjalanan | Sustainability (pembalikan, kata raksasa) dan Social (geser) | Gelap menjadi pengecualian, bukan dasar | Sedang |
| 9 Di tangan Anda | AI: tangan naik memegang benda | Tangan asli, bukan 3D | Sulit |
| 10 Pesan botol | Product: benda naik ke tengah | Tanpa pilihan ukuran dan tabel perbandingan | Mudah |
| 11 Momen | Wearable (galeri), Social, Testimonies | Sembunyikan kalau belum ada data asli | Mudah |
| 12 Penutup | Footer, dan "kembali ke meja" dari Encryption | Botol kosong di meja bab 1 | Mudah |

## 9. Pola Oryzo yang sebaiknya tidak dipakai

| Pola | Alasan |
|---|---|
| Panjang 63 layar | Orang datang untuk membeli jus. Target Livera 24 / 18 |
| Lelucon, angka, dan klaim satire | Livera produk sungguhan; semua klaim harus bisa dibuktikan |
| Latar gelap dominan | Bertentangan dengan pastel terang di `DESIGN.md`, dan gelap membuat jus tampak kusam |
| Teks redup atau tertimpa benda | Sulit dibaca, terlihat di Testimonies mobile |
| Transisi berbasis ambang dan waktu untuk adegan utama | Pose bisa berbeda antara naik dan turun. Bab 5 harus tepat mengikuti scroll |
| Gulir diredam kode sendiri | `PROMPT-LIVERA.md` melarang membajak kecepatan scroll |
| Unduhan awal 9 sampai 15 MB, splat, video otomatis | Target Livera: LCP di bawah 2,5 detik, model di bawah 1,5 MB |
| Splat, Rive, format model sendiri | Butuh produksi aset dan waktu yang tidak dimiliki versi pertama |
| Mengabaikan reduced motion dan keyboard | Target aksesibilitas Livera lebih tinggi |
| Bingkai warna pelangi, filter warna panas, hitam putih | Mengubah warna produk |

## 10. Yang perlu dipelajari, dari yang paling berisiko

| # | Topik | Kenapa berisiko | Dokumentasi resmi |
|---|---|---|---|
| 1 | Jus mengisi botol: clipping plane dan penutup permukaan | Adegan terpenting, tanpa contoh di Oryzo, dan sudut leher botol harus pas | [Contoh clipping stencil](https://threejs.org/examples/webgl_clipping_stencil.html), [Material: clippingPlanes](https://threejs.org/docs/pages/Material.html), [WebGLRenderer: localClippingEnabled](https://threejs.org/docs/pages/WebGLRenderer.html) |
| 2 | Botol bening, warna jus akurat, label tajam | Aturan tetap: harus sama dengan produk. `transmission` mahal di HP | [MeshPhysicalMaterial](https://threejs.org/docs/pages/MeshPhysicalMaterial.html), [Color management](https://threejs.org/manual/#en/color-management), [PMREMGenerator](https://threejs.org/docs/pages/PMREMGenerator.html) |
| 3 | Kinerja di HP: kompresi, pemanasan shader, memori | Target 30 fps di Android menengah, belum ada angka apa pun | [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html), [glTF Transform](https://gltf-transform.dev/), [compileAsync dan initTexture](https://threejs.org/docs/pages/WebGLRenderer.html), [Dispose](https://threejs.org/manual/#en/how-to-dispose-of-objects) |
| 4 | Pose yang murni mengikuti scroll, termasuk lompat navbar | Kelemahan yang terlihat di Oryzo | [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/), [gsap.matchMedia](https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/), [Lenis](https://github.com/darkroomengineering/lenis) |
| 5 | Tangan dan dapur asli yang menyatu dengan botol 3D | Momen terpenting kedua, bergantung pada rekaman pemilik | [Blender Render Baking](https://docs.blender.org/manual/en/latest/render/cycles/baking.html), [VideoTexture](https://threejs.org/docs/pages/VideoTexture.html) |
| 6 | Muat cepat walau ada 3D | LCP Oryzo sendiri 6,7 detik di simulasi 4G | [LCP](https://web.dev/articles/lcp), [CLS](https://web.dev/articles/optimize-cls), [Script di Astro](https://docs.astro.build/en/guides/client-side-scripts/) |
| 7 | Sentuh, reduced motion, tinggi layar mobile, WebGL mati | Sering terlewat dan baru ketahuan di HP asli | [touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action), [prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion), [Satuan svh](https://developer.mozilla.org/en-US/docs/Web/CSS/length), [webglcontextlost](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextlost_event) |
| 8 | Judul per kata dengan blur dan kata raksasa berlapis | Risiko rendah, pola jelas | [SplitText](https://gsap.com/docs/v3/Plugins/SplitText/) |

Catatan pembuatan Oryzo: [bagian 1](https://blog.lusion.co/oryzo-bts-part-1-7-concept-and-creative-direction), [bagian 2](https://blog.lusion.co/oryzo-bts-part-2-7-3d-design-and-motion-graphics), [bagian 3](https://blog.lusion.co/oryzo-bts-part-3-7-website-ux-ui-and-illustrations).
