import { TitikStatus } from "./TabMesin";
import type { MesinRingkas } from "@/lib/mesin-grup";

/** Lencana kecil nama mesin; kosong → "Tanpa mesin". */
export function LabelMesin({ mesin }: { mesin: MesinRingkas[] }) {
  if (mesin.length === 0) {
    return <span className="badge text-subtle" style={{ background: "color-mix(in oklab, var(--fg-subtle) 16%, transparent)" }}>Tanpa mesin</span>;
  }
  return (
    <span className="flex flex-wrap gap-1">
      {mesin.map((m) => (
        <span key={m.id} className="badge inline-flex items-center gap-1.5" title={m.online ? "Mesin terhubung" : "Mesin tidak terhubung"}>
          <TitikStatus online={m.online} />
          {m.name}
        </span>
      ))}
    </span>
  );
}
