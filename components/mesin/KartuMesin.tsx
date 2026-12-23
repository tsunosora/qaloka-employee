import { TitikStatus } from "./TabMesin";
import type { KelompokMesin, KaryawanDasar } from "@/lib/mesin-grup";

/** Ringkasan satu kelompok: nama mesin, status, jumlah karyawan. */
export function KartuMesin<K extends KaryawanDasar>({ kelompok }: { kelompok: KelompokMesin<K> }) {
  const m = kelompok.mesin;
  return (
    <div className="glass flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm">
      <div className="flex min-w-0 items-center gap-2">
        <TitikStatus online={m?.online} gagal={kelompok.gagal} />
        <span className="truncate font-semibold text-fg">{m?.name ?? "Tanpa mesin"}</span>
        {m && <span className="text-xs text-subtle">{m.online ? "Terhubung" : "Tidak terhubung"}</span>}
      </div>
      <span className="tabular text-muted">{kelompok.karyawan.length} karyawan</span>
      {kelompok.gagal && (
        <p className="basis-full text-xs" style={{ color: "var(--warning)" }}>
          {m ? "Pendaftaran mesin ini gagal dimuat; daftar mungkin kurang." : "Ada mesin gagal dimuat; sebagian karyawan di sini mungkin sebenarnya terdaftar di mesin itu."}
        </p>
      )}
    </div>
  );
}
