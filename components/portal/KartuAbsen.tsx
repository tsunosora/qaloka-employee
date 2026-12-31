"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/fetcher";
import { statusHariIni } from "@/components/absen/peramban";
import { JamSekarang } from "@/components/absen/JamSekarang";
import { IconAttendance } from "@/components/ui/icons";

/** Hal pertama di halaman pribadi: status hari ini + satu tombol besar ke halaman absen. */
export function KartuAbsen({ token }: { token: string }) {
  const [status, setStatus] = useState<ReturnType<typeof statusHariIni> | null>(null);
  useEffect(() => {
    let hidup = true;
    api<{ absen?: { hariIni: { jam: string }[]; pengajuan: { jam: string; status: string }[] } }>(`/api/public/absen/${token}`)
      .then((d) => hidup && d.absen && setStatus(statusHariIni(d.absen.hariIni, d.absen.pengajuan)))
      .catch(() => {}); // status gagal dimuat: tombolnya tetap bisa dipakai
    return () => {
      hidup = false;
    };
  }, [token]);

  return (
    <section className="glass-2 rounded-3xl p-4 text-center shadow-xl">
      <JamSekarang />
      <p className="mt-2 text-lg font-semibold text-fg" aria-live="polite">
        {status?.teks ?? "Absen hari ini"}
      </p>
      <a href={`/absen/${token}`} className="btn-primary mt-3 flex h-24 w-full items-center justify-center gap-2 text-2xl font-bold">
        <IconAttendance className="text-[26px]" aria-hidden />
        {status?.tombol ?? "Absen Masuk / Pulang"}
      </a>
      <p className="mt-2 text-base text-muted">Tekan tombol, lalu foto wajah Anda.</p>
    </section>
  );
}
