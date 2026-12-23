# Spesifikasi UI: kelompok per mesin (mengutamakan HP)

Untuk Rani. Mencakup 3 halaman: **Direktori** (`/employees`), **Server mesin** (`/settings`), **Absensi/rekap** (`/attendance`).
Tidak ada kode yang diubah. Token memakai yang sudah ada di `globals.css` (`--primary`, `--success`, `--warning`, `--danger`, `--fg`, `--fg-muted`, `--border`); tidak ada warna baru.
Catatan: skill `ui-ux-pro-max` tidak ada di daftar skill sesi ini, jadi spesifikasi disusun langsung dari kode yang ada.

## 1. Prinsip
1. Pengguna awam bertanya: "Karyawan di mesin mana, dan mesinnya hidup atau tidak?" Jawabannya harus terlihat tanpa membuka apa pun.
2. Satu aksi utama per layar (tombol penuh warna). Sisanya `btn-ghost` atau masuk menu "Lainnya".
3. HP dulu (360–430 px). Desktop = HP yang diberi ruang, bukan tata letak lain.
4. Titik status selalu disertai teks. Warna saja tidak cukup.

## 2. Token & aturan umum
| Hal | Nilai |
|---|---|
| Area sentuh | min **44×44 px** (chip, tombol, baris yang bisa diketuk); jarak antar target ≥ 8 px |
| Teks isi | 14–16 px; label kecil min 12 px (jangan 11 px untuk info penting) |
| Kontras | teks ≥ 4.5:1 terhadap latar; titik status ≥ 3:1 |
| Titik status | 10 px. Hidup `--success`, Jarang/lama `--warning`, Mati/belum pernah `--danger`, Tanpa mesin `--fg-muted` (outline) |
| Chip | tinggi 44, radius penuh, padding-x 14, `border --border`; terpilih: isi `--primary` 12%, border `--primary`, teks `--fg` tebal |
| Jarak | kelipatan 4; antar blok 12 (HP) / 16 (desktop) |
| Gerak | transisi 150 ms hanya pada warna/opacity; hormati `prefers-reduced-motion` |

**Status mesin** (dihitung dari `lastSeenAt`; ambang online 10 menit sama dengan `app/api/machines/route.ts`):
- **Terhubung**: terlihat < 10 menit lalu. Titik hijau. Teks: "Terhubung".
- **Jarang terhubung**: terlihat 10 menit–24 jam lalu, atau mesin cloud yang mengecek perintah jarang. Titik kuning. Teks: "Terakhir 3 jam lalu".
- **Terputus**: > 24 jam. Titik merah. Teks: "Terakhir 2 hari lalu".
- **Belum pernah**: `lastSeenAt` kosong. Titik merah outline. Teks: "Belum pernah terhubung".
Waktu relatif ("3 jam lalu"); waktu lengkap muncul di `title`/ketukan lama dan di halaman Server mesin.

## 3. Komponen bersama

### 3.1 Chip mesin (`ChipMesin`)
Isi: `● Nama mesin · 12`. Titik status, nama (maks 18 karakter, dipotong …), jumlah karyawan aktif di mesin itu.
- Urutan: **Semua** → mesin (urut nama) → **Tanpa mesin** (selalu terakhir).
- **Semua** = jumlah karyawan unik (bukan jumlah dari tiap mesin; lihat aturan §5).
- Satu pilihan aktif sekali; pilihan tersimpan di URL (`?mesin=<id>|none`) supaya tombol Kembali dan refresh tidak mereset.
- HP: baris chip **bisa digeser mendatar** (scroll-snap, tanpa scrollbar tampak), menempel di bawah header (sticky). Tepi kanan memudar (gradient 24 px) sebagai petunjuk masih ada chip lain.
- Desktop: chip membungkus ke baris berikutnya (tidak digeser). Bila mesin > 8, sisanya masuk satu chip "Mesin lain ▾" berisi daftar.
- Hanya 1 mesin terdaftar: **tidak tampilkan baris chip**; cukup label mesin kecil di bawah judul. Tanpa mesin sama sekali: lihat §6.
- Aksesibilitas: `role="tablist"`, tiap chip `role="tab"` + `aria-selected`; label baca layar: "Toko Pusat, 12 karyawan, terhubung".

### 3.2 Kolom pencarian cepat (`CariCepat`)
- Satu kolom penuh lebar, tinggi 44, di atas chip. Placeholder: **"Cari nama, kode, atau PIN"**.
- Ikon kaca pembesar kiri; tombol ✕ (44 px area sentuh) muncul bila ada isi.
- Menyaring langsung (debounce 200 ms) **di dalam chip yang aktif**. Bila hasil di chip aktif kosong tetapi ada di mesin lain, tampilkan petunjuk: "Tidak ada di *Toko Pusat*. Ada 2 hasil di mesin lain. [Cari di Semua]".
- `inputMode="search"`, `enterkeyhint="search"`, tanpa autofocus di HP (agar papan ketik tidak menutup daftar).

### 3.3 Label mesin di baris (`LabelMesin`)
Teks kecil 12 px, `--fg-muted`, titik status 8 px di depannya: `● Toko Pusat`.
- 1 mesin: nama mesin.
- ≥ 2 mesin: nama mesin pertama + `+1` (jumlah sisa), mis. `● Toko Pusat +1`. Ketuk membuka daftar mesinnya (bottom sheet di HP, popover di desktop).
- Tanpa mesin: `○ Tanpa mesin` warna `--warning`, bukan merah (ini perlu perhatian, bukan kesalahan).
- Saat chip mesin tertentu aktif, label **disembunyikan** untuk mesin itu (sudah jelas); tetap tampil bila karyawan juga ada di mesin lain (`+ juga di Gudang`).

### 3.4 Tombol utama vs jarang dipakai
- **Satu tombol utama** per halaman (`btn-primary`, tinggi 44, lebar penuh di HP, di kanan atas di desktop).
- Aksi jarang dipakai masuk menu **"Lainnya ⋯"** (tombol 44 px, `aria-haspopup`): impor, ekspor, tarik dari mesin, info teknis.
- Kolom jarang dipakai (PIN mesin, SN, IP, port, jumlah scan) disembunyikan di HP; muncul di panel **"Detail"** per baris dan sebagai kolom di desktop ≥ 1024 px.

## 4. Halaman

### 4.1 Direktori (`/employees`)
Tujuan: menemukan seorang karyawan dan memastikan ia terdaftar di mesin yang benar.

**HP (< 640 px)** dari atas ke bawah:
1. Judul "Karyawan" + tombol utama **"+ Tambah karyawan"** (lebar penuh di bawah judul).
2. `CariCepat`.
3. Baris `ChipMesin` (sticky).
4. Daftar **kartu** satu kolom (bukan tabel). Tiap kartu (min tinggi 64, seluruh kartu bisa diketuk membuka detail): foto/inisial 40 px · **Nama** (16 px, tebal) · baris kedua: kode · `LabelMesin` · di kanan `Aktif/Nonaktif` hanya bila nonaktif.
5. Aksi Edit/Hapus/PIN tidak tampil di kartu; ada di layar detail dan menu `⋯` kartu.
6. Menu "Lainnya ⋯" di header: Tarik dari mesin (komponen `StatusMesin` yang sudah ada), Impor, Ekspor.

**Desktop (≥ 1024 px)**: tabel dengan kolom Nama, Kode, **Mesin** (`LabelMesin`), Departemen, Status; kolom PIN mesin dan Jadwal hanya di ≥ 1280 px. `CariCepat` lebar maks 360 di kiri, tombol utama di kanan, chip di bawahnya. Tablet (640–1023): kartu dua kolom.

**Kelompok `Tanpa mesin`**: lihat §5. Di Direktori, chip ini membawa hitungan dan, bila > 0, titik `--warning` (bukan titik status mesin). Di atas daftar saat chip ini aktif, tampilkan banner ringan:
> "Karyawan ini belum terdaftar di mesin mana pun, jadi absensi dari mesin tidak akan masuk. Daftarkan jarinya di mesin lalu tekan **Tarik dari mesin**, atau isi PIN mesin secara manual."

**Keadaan kosong**
- Tidak ada karyawan sama sekali: "Belum ada karyawan. Tambahkan satu, atau tarik daftar dari mesin absensi." [Tambah karyawan] [Tarik dari mesin].
- Tidak ada hasil pencarian: "Tidak ada karyawan bernama '<kata>'." + tombol "Hapus pencarian".
- Mesin terpilih belum punya karyawan: "Belum ada karyawan di *<mesin>*. Daftarkan jari di mesin itu, lalu tarik daftarnya."
- `Tanpa mesin` kosong: "Semua karyawan sudah punya mesin." (nada positif, ikon centang `--success`).

**Galat**: gagal memuat → "Daftar karyawan belum bisa dimuat. Periksa koneksi, lalu coba lagi." [Coba lagi]. Jangan tampilkan kode teknis.

### 4.2 Server mesin (`/settings`, bagian mesin)
Tujuan: tahu setiap mesin hidup atau tidak, dan memperbaikinya bila tidak. Halaman ini pemilik-teknis; kelompok chip **tidak dipakai** di sini karena daftar mesin itu sendiri adalah kelompoknya.

**HP**: kartu mesin satu kolom, mesin bermasalah **diurutkan paling atas** (Belum pernah > Terputus > Jarang > Terhubung).
Kartu mesin:
- Baris 1: titik status + **Nama mesin** + lencana mode (`Cloud`/`LAN`).
- Baris 2: status teks ("Terhubung" / "Terakhir 3 jam lalu") · "12 karyawan".
- Bila status ≠ Terhubung: kotak petunjuk (§7) langsung di kartu, bukan tersembunyi.
- Tombol utama kartu: mode LAN → **"Tarik sekarang"**; mode cloud → **"Tarik daftar karyawan"**. Satu tombol, lebar penuh.
- Disembunyikan di "Detail teknis ▾" (lipat): SN, IP/Port, Host terakhir, jadwal tarik otomatis, jumlah scan, Info Mesin, Ganti nama, Hapus.
- Hapus mesin: hanya di dalam Detail teknis, gaya `--danger`, wajib konfirmasi: "Hapus *<mesin>*? Riwayat absensi tetap ada, tetapi karyawan di mesin ini jadi 'Tanpa mesin' bila tidak ada mesin lain."

**Desktop**: tabel/kartu dua kolom; kolom Detail teknis tampil sebagai kolom (SN, IP, Host terakhir) di ≥ 1024 px. Tombol utama halaman: **"+ Tambah mesin"** (satu-satunya tombol penuh warna di halaman; tombol per kartu memakai `btn-ghost` di desktop agar tidak bersaing).

**Keadaan kosong**: "Belum ada mesin absensi. Tambahkan mesin supaya scan jari masuk ke absensi otomatis." [+ Tambah mesin]. Dua pilihan di form tambah diberi bahasa awam: **Cloud** = "Mesin mengirim sendiri lewat internet (paling umum)"; **LAN** = "Aplikasi menarik data lewat jaringan toko (perlu alamat IP mesin)".

### 4.3 Absensi / rekap (`/attendance`)
Tujuan: melihat siapa hadir, dan dari mesin mana catatan berasal (kolom `machineName` sudah ada).

**HP**: judul + filter tanggal (satu kontrol, bukan dua kolom) → `CariCepat` → `ChipMesin` → daftar kartu per hari/karyawan. Kartu: **Nama** · jam masuk–pulang (16 px, tebal) · baris kecil `LabelMesin` (mesin tempat scan) · status (Hadir/Terlambat/…).
- Tombol utama: **"Ekspor rekap"** (HP: ikon + teks di header; Impor, Tambah manual, dan pengaturan lain masuk "Lainnya ⋯").
- Chip di sini menyaring menurut **mesin tempat scan terjadi** (`Attendance.machineId`), bukan mesin tempat karyawan terdaftar. Beri keterangan kecil di bawah chip: "Menampilkan scan dari <mesin>".
- Baris tanpa mesin (absen HP, input manual, impor): label `Tanpa mesin` diganti sumbernya: "Absen HP", "Input manual", "Impor". Chip **Tanpa mesin** di halaman ini bermakna "bukan dari mesin".
- Hitungan di chip = jumlah baris hari terpilih, bukan jumlah karyawan.

**Desktop**: tabel; kolom **Mesin** tampil (sudah ada, ganti `—` dengan sumber di atas); kolom Lembur/Durasi di ≥ 1280 px. Filter tanggal + `CariCepat` + chip dalam satu baris toolbar.

**Keadaan kosong**: "Belum ada absensi pada tanggal ini." Bila mesin yang dipilih sedang Jarang/Terputus, tambahkan: "Mesin *<nama>* terakhir terhubung 3 jam lalu, jadi scan terbaru mungkin belum masuk." (tautan ke Server mesin).

## 5. Aturan kelompok

### 5.1 `Tanpa mesin`
- Definisi: karyawan aktif **tanpa satu pun** `MachineEnrollment`. Memiliki `machinePin` terisi tetapi tanpa enrollment tetap termasuk (PIN tanpa mesin tidak bisa dipastikan milik mesin mana).
- Selalu chip terakhir; selalu tampil (walau 0) bila ada ≥ 1 mesin; tidak tampil bila belum ada mesin sama sekali (semua karyawan otomatis "belum ada mesin", tidak perlu kelompok).
- Karyawan nonaktif tidak dihitung di chip, tetap bisa dicari lewat `CariCepat` dengan filter "Tampilkan nonaktif".
- Karyawan bertipe freelance/magang/absen-HP yang memang tidak memakai mesin: **tidak dihitung "Tanpa mesin"** bila `absenHp` menyala atau `jenis = freelance`; mereka diberi label `Absen HP` / `Freelance`. Jika tidak, kelompok ini penuh orang yang memang tidak butuh mesin dan petunjuknya jadi diabaikan.
- Mesin dihapus: karyawan yang hanya ada di mesin itu otomatis pindah ke `Tanpa mesin`; karyawannya sendiri tidak dihapus.

### 5.2 Karyawan di banyak mesin
- Muncul di **setiap** chip mesinnya, sehingga jumlah chip bisa dijumlahkan > jumlah total.
- **Semua** menghitung orang unik; angka di Semua boleh lebih kecil dari jumlah semua chip. Beri satu baris penjelasan kecil di bawah baris chip hanya bila ada karyawan di banyak mesin: "Sebagian karyawan terdaftar di lebih dari satu mesin, jadi jumlah per mesin bila dijumlah bisa lebih besar dari total."
- Di daftar **Semua** satu karyawan tampil **satu baris** (tidak digandakan) dengan label `Mesin A +1`.
- Di chip mesin tertentu ia tampil sekali, label menyebut mesin lainnya: `juga di Mesin B`.
- PIN bisa berbeda per mesin (enrollment). Detail karyawan menampilkan daftar "Terdaftar di": `Mesin A · PIN 5`, `Mesin B · PIN 12`, masing-masing dengan status mesin.
- Di Absensi, satu orang yang scan di dua mesin pada hari sama tampil sebagai dua catatan mesin tetapi **satu baris rekap** per hari; kolom Mesin berisi "Mesin A, Mesin B".

## 6. Keadaan global
| Keadaan | Perilaku |
|---|---|
| Belum ada mesin | Tidak ada chip, tidak ada label mesin; banner satu kali di Direktori: "Belum ada mesin terhubung. Tambahkan di Pengaturan → Server mesin." |
| 1 mesin | Tanpa baris chip; label mesin di judul; kolom Mesin di Absensi disembunyikan |
| Memuat | Skeleton 5 kartu; chip tampil sebagai 3 kotak abu; jangan tampilkan "0" sementara |
| Mesin berubah saat dipilih (dihapus) | Chip kembali ke Semua, toast: "Mesin itu sudah dihapus. Menampilkan semua karyawan." |

## 7. Petunjuk untuk mesin yang jarang terhubung

Mesin cloud mengecek perintah ke server kira-kira tiap 20 detik saat sehat. Bila `lastSeenAt` lama, penyebabnya hampir selalu di sisi mesin atau jaringan toko. Petunjuk tampil **di tempat masalahnya terlihat** (kartu mesin, banner Direktori saat chip mesin itu aktif, keadaan kosong Absensi), bukan hanya di Pengaturan.

**Teks per status** (gunakan persis, ubah hanya nama dan waktu):

- **Jarang terhubung** (10 menit–24 jam):
  > **Mesin *<nama>* jarang terhubung** (terakhir <3 jam lalu).
  > Perintah dari aplikasi, seperti menarik daftar karyawan, baru dikerjakan saat mesin mengecek ke server. Itu bisa tertunda. Data scan tetap aman di mesin dan masuk begitu mesin terhubung.
  > Sementara menunggu: pastikan mesin menyala dan kabel jaringan terpasang. [Cara memeriksa]

- **Terputus** (> 24 jam):
  > **Mesin *<nama>* tidak terhubung** sejak <2 hari lalu.
  > Scan terbaru belum masuk ke absensi. Periksa: (1) mesin menyala, (2) internet toko hidup, (3) alamat server di mesin masih benar. [Cara memeriksa] [Lihat Info Mesin]

- **Belum pernah**:
  > **Mesin *<nama>* belum pernah terhubung.**
  > Cek bahwa nomor seri (SN) di sini sama dengan yang tertera di mesin, dan alamat server di mesin sudah diisi. [Cara memeriksa]

- **Saat menekan "Tarik dari mesin" pada mesin Jarang/Terputus** (konfirmasi sebelum antre, satu baris):
  > "Mesin ini jarang terhubung. Perintah akan menunggu sampai mesin mengecek berikutnya (bisa beberapa menit sampai jam). Anda boleh menutup halaman ini; hasilnya muncul di sini setelah selesai." [Tetap tarik] [Batal]

- **Sedang menunggu mesin** (menggantikan "menunggu mesin mengambil perintah…" di `StatusMesin`): "Menunggu *<nama>* mengambil perintah. Mesin yang sehat butuh sekitar 20 detik; bila lebih dari 5 menit, lihat petunjuk mesin di Server mesin."

**"Cara memeriksa"** membuka lembar bawah (HP) / popover (desktop) berisi daftar bernomor, maks 4 langkah, kalimat pendek, tanpa istilah teknis di tingkat pertama. Istilah teknis (Host, IP publik, SN) hanya di "Lihat Info Mesin".

Aturan tampilan petunjuk: warna latar `--warning` 10% (Jarang) atau `--danger` 10% (Terputus/Belum pernah), ikon + teks (jangan hanya warna), bisa ditutup per sesi (✕ 44 px), muncul lagi bila status memburuk.

## 8. Bahasa
- "Mesin absensi" (bukan "device"/"terminal"); "Terhubung" (bukan "Online"); "Tarik dari mesin" (sudah dipakai, pertahankan).
- Hindari: PIN scan, SN, push/pull, cloud/LAN di tingkat pertama. Jika perlu, taruh di Detail teknis atau beri penjelasan awam (§4.2).
- Tombol berupa kata kerja ("Tambah karyawan", "Tarik sekarang"), bukan "OK"/"Submit". Pesan galat menyebut apa yang bisa dilakukan, bukan kode.

## 9. Catatan untuk implementasi (Rani)
- Data sudah cukup tanpa skema baru: `Machine.lastSeenAt`, `MachineEnrollment` (karyawan↔mesin, PIN per mesin), `Attendance.machineId`, `Employee.absenHp/jenis`. Perlu endpoint/kueri hitung karyawan per mesin + Tanpa mesin (aturan §5.1).
- `ChipMesin`, `LabelMesin`, `CariCepat`, `PetunjukMesin` sebaiknya jadi komponen bersama (mis. `components/mesin/`), dipakai ketiga halaman.
- Ambang status (10 menit / 24 jam) satu konstanta bersama; jangan salin angka di tiap halaman.
- Uji visual di 375 px dan 1280 px; periksa tidak ada gulir mendatar pada halaman (hanya baris chip yang boleh).
