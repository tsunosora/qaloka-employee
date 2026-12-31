"use client";

import { useEffect, useState } from "react";

/** Jam dan tanggal sekarang, besar — hal pertama yang dibaca sebelum menekan tombol absen. */
export function JamSekarang() {
  const [kini, setKini] = useState<Date | null>(null);
  useEffect(() => {
    const perbarui = () => setKini(new Date());
    perbarui();
    const id = setInterval(perbarui, 5000);
    return () => clearInterval(id);
  }, []);
  return (
    <div>
      <div className="font-display text-4xl font-bold leading-tight tabular-nums text-fg">
        {kini ? kini.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "--.--"}
      </div>
      <div className="text-sm text-muted">
        {kini?.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }) ?? " "}
      </div>
    </div>
  );
}
