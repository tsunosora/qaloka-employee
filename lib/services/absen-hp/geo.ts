/** Hitungan lokasi absen HP — MURNI dan aman dimuat di peramban (tanpa node:crypto). */

export type TitikKerja = { id: number; nama: string; lat: number; lng: number; radiusM: number };

/** Jarak dua titik di permukaan bumi, meter (haversine). */
export function jarakMeter(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Status posisi HP untuk DITAMPILKAN — sama dengan putuskanAbsen(): yang dinilai lokasi TERDEKAT.
 * Keputusan sebenarnya tetap di server.
 */
export function statusArea<T extends TitikKerja>(daftar: readonly T[], lat: number, lng: number): { lokasi: T; jarakM: number; dalam: boolean } | null {
  let hasil: { lokasi: T; jarak: number } | null = null;
  for (const l of daftar) {
    const jarak = jarakMeter(lat, lng, l.lat, l.lng);
    if (!hasil || jarak < hasil.jarak) hasil = { lokasi: l, jarak };
  }
  return hasil && { lokasi: hasil.lokasi, jarakM: Math.round(hasil.jarak), dalam: hasil.jarak <= hasil.lokasi.radiusM };
}

// Nama tempat pengajuan lokasi baru disimpan di kolom `alasan` yang sudah ada, supaya alur
// pengajuan tetap satu dan tanpa perubahan skema.
export function gabungAlasan(tempat: string, alasan: string): string {
  const t = tempat.trim().replace(/\[/g, "(").replace(/\]/g, ")");
  return t ? `[Tempat: ${t}] ${alasan.trim()}` : alasan.trim();
}

export function pecahAlasan(teks: string | null | undefined): { tempat: string | null; alasan: string } {
  const m = /^\[Tempat: ([^\]]*)\] ([\s\S]*)$/.exec(teks ?? "");
  return m ? { tempat: m[1], alasan: m[2] } : { tempat: null, alasan: teks ?? "" };
}

/** Satu baris "Tempat — alasan" untuk daftar yang tidak memisahkannya. */
export function teksAlasan(teks: string): string {
  const p = pecahAlasan(teks);
  return p.tempat ? `${p.tempat} — ${p.alasan}` : p.alasan;
}
