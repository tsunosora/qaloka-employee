"use client";

import type { KelompokMesin, KaryawanDasar } from "@/lib/mesin-grup";

export const KUNCI_SEMUA = "semua";

export function TitikStatus({ online, gagal }: { online?: boolean; gagal?: boolean }) {
  const warna = gagal ? "var(--warning)" : online ? "var(--success)" : "var(--fg-subtle)";
  const teks = gagal ? "Gagal dimuat" : online ? "Terhubung" : "Tidak terhubung";
  return <span role="img" aria-label={teks} title={teks} className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: warna }} />;
}

/** Chip per mesin: nama, status, jumlah karyawan. Bisa digeser mendatar di layar sempit. */
export function TabMesin<K extends KaryawanDasar>({
  kelompok, totalSemua, aktif, onPilih,
}: {
  kelompok: KelompokMesin<K>[];
  totalSemua: number;
  aktif: string;
  onPilih: (kunci: string) => void;
}) {
  const item = (kunci: string, nama: string, jumlah: number, status?: React.ReactNode) => {
    const dipilih = aktif === kunci;
    return (
      <button
        key={kunci}
        role="tab"
        aria-selected={dipilih}
        onClick={() => onPilih(kunci)}
        className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-sm transition ${
          dipilih ? "border-primary bg-surface-2 font-semibold text-fg" : "border-border-strong text-muted hover:bg-surface-2"
        }`}
      >
        {status}
        <span>{nama}</span>
        <span className="tabular text-xs text-subtle">{jumlah}</span>
      </button>
    );
  };

  return (
    <div role="tablist" aria-label="Kelompok mesin" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {item(KUNCI_SEMUA, "Semua", totalSemua)}
      {kelompok.map((g) =>
        item(
          g.kunci,
          g.mesin?.name ?? "Tanpa mesin",
          g.karyawan.length,
          g.mesin ? <TitikStatus online={g.mesin.online} gagal={g.gagal} /> : g.gagal ? <TitikStatus gagal /> : undefined
        )
      )}
    </div>
  );
}
