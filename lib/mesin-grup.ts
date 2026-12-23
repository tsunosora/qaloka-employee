/** Pengelompokan karyawan per mesin absensi (lewat MachineEnrollment). Murni, tanpa I/O. */

export type MesinRingkas = { id: number; name: string; online: boolean };
export type KaryawanDasar = { id: number; fullName: string; employeeCode: string };

export const KUNCI_TANPA_MESIN = "tanpa-mesin";

export type KelompokMesin<K extends KaryawanDasar> = {
  kunci: string;
  /** null = kelompok "Tanpa mesin". */
  mesin: MesinRingkas | null;
  karyawan: K[];
  /** Pendaftaran mesin ini gagal dimuat → jumlahnya belum pasti. */
  gagal: boolean;
};

/**
 * @param pendaftaran mesinId → id karyawan terdaftar di mesin itu
 * @param mesinGagal  mesin yang pendaftarannya gagal dimuat; karyawan tidak dituduh "tanpa mesin"
 *                    secara diam-diam, melainkan kelompoknya ditandai `gagal`.
 */
export function kelompokkanPerMesin<K extends KaryawanDasar>(
  karyawan: K[],
  mesin: MesinRingkas[],
  pendaftaran: Record<number, number[]>,
  mesinGagal: ReadonlySet<number> = new Set()
): KelompokMesin<K>[] {
  const dikenal = new Map(karyawan.map((k) => [k.id, k]));
  const punyaMesin = new Set<number>();

  const hasil: KelompokMesin<K>[] = mesin.map((m) => {
    const anggota: K[] = [];
    for (const id of pendaftaran[m.id] ?? []) {
      const k = dikenal.get(id);
      if (!k) continue;
      anggota.push(k);
      punyaMesin.add(id);
    }
    return { kunci: `mesin-${m.id}`, mesin: m, karyawan: anggota, gagal: mesinGagal.has(m.id) };
  });

  const tanpa = karyawan.filter((k) => !punyaMesin.has(k.id));
  if (tanpa.length > 0) {
    hasil.push({ kunci: KUNCI_TANPA_MESIN, mesin: null, karyawan: tanpa, gagal: mesinGagal.size > 0 });
  }
  return hasil;
}

/** Pencarian cepat: nama atau kode, tanpa peduli huruf besar. */
export function cocokCari(k: Pick<KaryawanDasar, "fullName" | "employeeCode">, kata: string): boolean {
  const q = kata.trim().toLowerCase();
  if (!q) return true;
  return k.fullName.toLowerCase().includes(q) || k.employeeCode.toLowerCase().includes(q);
}
