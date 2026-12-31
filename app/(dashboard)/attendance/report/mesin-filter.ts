/** Pemilih mesin untuk absensi & rekap: "" = semua, "none" = tanpa mesin, selain itu id mesin. */
export const TANPA_MESIN = "none";
/** Absen lewat HP (sendiri = "hp", dicatat PIC = "tim"): tanpa mesin, tapi datanya membedakan. */
export const ABSEN_HP = "hp";

/** Kunci pilihan satu scan: id mesin, ABSEN_HP, atau null (manual/impor/izin). */
export function kunciMesinScan(s: { machineId: number | null; machineName: string | null }): string | null {
  if (s.machineId != null) return String(s.machineId);
  return s.machineName === "hp" || s.machineName === "tim" ? ABSEN_HP : null;
}

export type MesinRef = { id: number; name: string };
export type TabMesin = { value: string; label: string; count: number };

type BerMesin = { machineId: number | null };

/** Jumlah per kunci pilihan: id mesin (string) atau TANPA_MESIN. */
export function hitungPerMesin(items: BerMesin[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const it of items) {
    const k = it.machineId == null ? TANPA_MESIN : String(it.machineId);
    out.set(k, (out.get(k) ?? 0) + 1);
  }
  return out;
}

export function saringMesin<T extends BerMesin>(items: T[], pilih: string): T[] {
  if (!pilih) return items;
  if (pilih === TANPA_MESIN) return items.filter((i) => i.machineId == null);
  return items.filter((i) => String(i.machineId) === pilih);
}

/** Tab: Semua, tiap mesin, lalu "Tanpa mesin" (hanya bila ada datanya). */
export function susunTab(mesin: MesinRef[], counts: Map<string, number>): TabMesin[] {
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  const tabs: TabMesin[] = [{ value: "", label: "Semua", count: total }];
  for (const m of mesin) tabs.push({ value: String(m.id), label: m.name, count: counts.get(String(m.id)) ?? 0 });
  const tanpa = counts.get(TANPA_MESIN) ?? 0;
  if (tanpa > 0) tabs.push({ value: TANPA_MESIN, label: "Tanpa mesin", count: tanpa });
  return tabs;
}

/** Pencarian cepat: cocok sebagian pada nama atau kode, tanpa peduli huruf besar/kecil. */
export function cocokCari(q: string, ...bidang: (string | null | undefined)[]): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return bidang.some((b) => (b ?? "").toLowerCase().includes(s));
}
