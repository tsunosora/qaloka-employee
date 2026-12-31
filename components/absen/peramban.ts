/**
 * Pembantu PERAMBAN untuk halaman absen HP (/absen/[token]) — dipakai absen HP biasa dan layar
 * "Absen tim" PIC. Tidak boleh mengimpor lib/services/absen-hp/aturan (berkas itu memakai
 * node:crypto, tidak bisa dimuat di peramban).
 */

const KUNCI_PERANGKAT = "qe-absen-hp-perangkat";

/** Id acak HP ini; server cuma menyimpan sidiknya. Hilang kalau data peramban dihapus. */
export function idPerangkat(): string {
  try {
    let id = localStorage.getItem(KUNCI_PERANGKAT);
    if (!id) {
      id = crypto.randomUUID() + crypto.randomUUID().slice(0, 8);
      localStorage.setItem(KUNCI_PERANGKAT, id);
    }
    return id;
  } catch {
    return "";
  }
}

/** Sama dengan FOTO_MAKS_BITA di server. */
const MAKS_BITA = 6 * 1024 * 1024;

function keKanvas(sumber: CanvasImageSource, lebar: number, tinggi: number): Promise<Blob> {
  const skala = Math.min(1, 1280 / Math.max(lebar, tinggi));
  const c = document.createElement("canvas");
  c.width = Math.round(lebar * skala);
  c.height = Math.round(tinggi * skala);
  const g = c.getContext("2d");
  if (!g || !c.width || !c.height) return Promise.reject(new Error("kanvas"));
  g.drawImage(sumber, 0, 0, c.width, c.height);
  return new Promise((ok, gagal) => c.toBlob((b) => (b && b.size > 0 ? ok(b) : gagal(new Error("foto"))), "image/jpeg", 0.8));
}

/**
 * Apa ISI berkasnya, dilihat dari bita awal — `File.type` cuma tebakan dari nama berkas, jadi HEIF
 * bernama .jpg mengaku "image/jpeg". "sah" = tanda tangan yang sama dengan jenisGambar() di server.
 */
async function isiBerkas(berkas: File): Promise<"sah" | "heic" | "lain"> {
  let b: Uint8Array;
  try {
    b = new Uint8Array(await berkas.slice(0, 12).arrayBuffer());
  } catch {
    return "lain"; // berkasnya sendiri tidak bisa dibaca
  }
  const teks = String.fromCharCode(...b);
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "sah";
  if (teks.startsWith("\x89PNG") || (teks.startsWith("RIFF") && teks.slice(8, 12) === "WEBP")) return "sah";
  return /^ftyp(hei|hev|mif1|msf1)/.test(teks.slice(4, 12)) ? "heic" : "lain";
}

/**
 * Foto dikecilkan di HP (sisi terpanjang 1280 px, JPEG) supaya cepat terkirim di sinyal lemah.
 * Tiga jalan, berurutan — 9 Nov 2026 seorang peserta magang tidak bisa absen ("foto tidak diterima")
 * sementara temannya di tempat yang sama berhasil; dulu cuma ada jalan (1), gagal = buntu:
 *  1. createImageBitmap (cepat; tidak ada / gagal di sebagian peramban & foto kamera besar),
 *  2. <img> + decode() dari object URL,
 *  3. kirim berkas ASLI bila ISINYA diterima server (JPEG/PNG/WebP) dan ≤ 6 MB.
 * Selain itu (mis. HEIF dari kamera Samsung/iPhone) → galat dengan `kode` supaya pesannya tepat.
 */
export async function kecilkan(berkas: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(berkas);
    return await keKanvas(bmp, bmp.width, bmp.height);
  } catch {
    /* jalan berikutnya */
  }
  const url = URL.createObjectURL(berkas);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return await keKanvas(img, img.naturalWidth, img.naturalHeight);
  } catch {
    /* jalan berikutnya */
  } finally {
    URL.revokeObjectURL(url);
  }
  const isi = await isiBerkas(berkas);
  if (isi === "sah" && berkas.size <= MAKS_BITA) return berkas;
  const kode = isi === "heic" ? "foto_heic" : berkas.size > MAKS_BITA ? "foto_besar" : "foto_jenis";
  throw Object.assign(new Error("foto"), { kode });
}

/** Foto dari kamera di dalam halaman — tidak lewat berkas buatan aplikasi kamera HP sama sekali. */
export function fotoDariVideo(v: HTMLVideoElement): Promise<Blob> {
  return keKanvas(v, v.videoWidth, v.videoHeight);
}

/** Pesan untuk anak bila foto tidak bisa disiapkan di HP. */
export function pesanFotoGagal(e: unknown, berkas: { type: string }): string {
  const kode = (e as { kode?: string } | null)?.kode;
  if (kode === "foto_besar") return "Foto terlalu besar dan tidak bisa diperkecil di HP ini. Ambil ulang dengan kamera (bukan dari galeri).";
  if (kode === "foto_heic" || /heic|heif/i.test(berkas.type)) {
    return "Format foto HEIC/HEIF tidak bisa dipakai. Matikan \"Gambar efisiensi tinggi\" di pengaturan Kamera, lalu ambil ulang.";
  }
  return "Foto tidak terbaca di HP ini. Ambil ulang dengan kamera; kalau tetap gagal, coba buka tautan ini di Chrome.";
}

export function bacaLokasi(): Promise<GeolocationPosition> {
  return new Promise((ok, gagal) =>
    navigator.geolocation.getCurrentPosition(ok, gagal, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }),
  );
}

/** true bila `sekarang` masih sebelum jam pulang terjadwal "HH:MM". Tanpa jadwal → false. */
export function pulangAwal(jamPulang: string | null | undefined, sekarang = new Date()): boolean {
  const m = /^(\d{1,2}):(\d{2})/.exec(jamPulang ?? "");
  return !!m && sekarang.getHours() * 60 + sekarang.getMinutes() < Number(m[1]) * 60 + Number(m[2]);
}

export const jamDari = (t: string) => new Date(t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

/**
 * Status hari ini dalam bahasa paling sederhana + label tombol. Absen ganjil = sedang masuk.
 * Pengajuan hari ini yang masih menunggu ikut dihitung, supaya karyawan tidak mengajukan berulang.
 */
export function statusHariIni(
  hariIni: readonly { jam: string }[],
  pengajuan: readonly { jam: string; status: string }[] = [],
): { sudahMasuk: boolean; menunggu: boolean; tombol: "Absen Masuk" | "Absen Pulang"; teks: string } {
  const hari = new Date().toDateString();
  const semua = [
    ...hariIni.map((h) => ({ jam: h.jam, menunggu: false })),
    ...pengajuan.filter((p) => p.status === "menunggu" && new Date(p.jam).toDateString() === hari).map((p) => ({ jam: p.jam, menunggu: true })),
  ].sort((a, b) => Date.parse(a.jam) - Date.parse(b.jam));
  const sudahMasuk = semua.length % 2 === 1;
  const akhir = semua.at(-1);
  const jenis = sudahMasuk ? "masuk" : "pulang";
  return {
    sudahMasuk,
    menunggu: !!akhir?.menunggu,
    tombol: sudahMasuk ? "Absen Pulang" : "Absen Masuk",
    teks: !akhir
      ? "Anda belum absen hari ini."
      : akhir.menunggu
        ? `Absen ${jenis} jam ${jamDari(akhir.jam)} menunggu persetujuan atasan.`
        : `Sudah absen ${jenis} jam ${jamDari(akhir.jam)}.`,
  };
}

/** Sama dengan teksJarak() di lib/services/absen-hp/aturan.ts. */
export const teksJarak = (m: number) =>
  m < 1000 ? `${m} m` : `${(m / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`;

/** Pesan galat dari jawaban server: rute tim memakai `alasan`, penjaga lisensi memakai `message`. */
export function pesanDari(d: unknown, cadangan: string): string {
  const o = (d ?? {}) as { alasan?: string; message?: string };
  return o.alasan || o.message || cadangan;
}

/** Pemanggil rute /api/public/absen/[token]/tim/* dari layar PIC (header x-perangkat sudah terpasang). */
export type Minta = (jalur: string, init?: RequestInit) => Promise<{ ok: boolean; d: unknown }>;
