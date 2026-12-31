"use client";

import { useEffect, useRef, useState } from "react";
import { fotoDariVideo } from "@/components/absen/peramban";

/**
 * Kamera depan di dalam halaman — cadangan bila berkas dari aplikasi kamera HP tidak bisa dipakai
 * (format HEIF, berkas rusak). Hasilnya selalu JPEG buatan peramban. Butuh izin kamera
 * (Permissions-Policy /absen sudah membukanya, lihat next.config.ts).
 */
export function KameraSelfie({ sebab, onFoto, onBatal }: { sebab?: string; onFoto: (foto: Blob) => void; onBatal: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [siap, setSiap] = useState(false);
  const [galat, setGalat] = useState("");

  useEffect(() => {
    let aliran: MediaStream | null = null;
    let jalan = true;
    (async () => {
      try {
        aliran = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
        const v = video.current;
        // Dicopot selagi menunggu izin → matikan di sini, pembersihnya sudah lewat.
        if (!jalan || !v) return aliran.getTracks().forEach((t) => t.stop());
        v.srcObject = aliran;
        await v.play().catch(() => {});
      } catch {
        if (jalan) setGalat("Kamera tidak bisa dibuka. Izinkan akses kamera untuk halaman ini.");
      }
    })();
    return () => {
      jalan = false;
      aliran?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function jepret() {
    const v = video.current;
    if (!v?.videoWidth) return;
    try {
      onFoto(await fotoDariVideo(v));
    } catch {
      setGalat("Foto gagal dibuat. Tutup aplikasi lain lalu coba lagi.");
    }
  }

  return (
    <section className="glass-2 rounded-3xl p-4 text-center shadow-xl">
      <div className="text-base font-semibold text-fg">{galat ? "Kamera belum bisa dipakai" : "Tekan tombol “Ambil foto” di bawah"}</div>
      <p className="mb-2 mt-1 text-xs text-subtle">Foto diambil langsung dengan kamera di halaman ini.</p>
      {galat && sebab && <p className="mb-2 text-xs text-muted">{sebab}</p>}
      {galat && (
        <p className="mb-2 text-sm text-danger">
          {galat} Tekan ikon gembok di samping alamat web, pilih Izin, nyalakan Kamera, lalu muat ulang halaman.
        </p>
      )}
      <video
        ref={video}
        playsInline
        muted
        onLoadedMetadata={() => setSiap(true)}
        className="aspect-[3/4] w-full -scale-x-100 rounded-2xl bg-black object-cover"
      />
      <div className="mt-3 flex gap-2">
        <button className="btn-ghost h-11 flex-1" onClick={onBatal}>Batal</button>
        <button className="btn-primary h-11 flex-1 disabled:opacity-60" disabled={!siap} onClick={jepret}>Ambil foto</button>
      </div>
    </section>
  );
}
