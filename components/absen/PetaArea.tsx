"use client";

import { useEffect, useRef, useState } from "react";
import type { LayerGroup, Map as PetaLeaflet } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { TitikKerja } from "@/lib/services/absen-hp/geo";
import { statusArea } from "@/lib/services/absen-hp/geo";

type Posisi = { lat: number; lng: number; akurasiM: number };

/**
 * Peta Leaflet + tile OpenStreetMap: lingkaran radius lokasi kerja + titik posisi. Bingkainya memuat
 * posisi dan lokasi TERDEKAT; bingkai tidak dipindah lagi setelah pengguna menggeser/memperbesar.
 * Leaflet dimuat saat dipakai saja (butuh `window`).
 */
export function PetaArea({ lokasi, posisi, labelPosisi = "Posisi Anda", tinggi = 220 }: {
  lokasi: readonly TitikKerja[];
  posisi: Posisi | null;
  labelPosisi?: string;
  tinggi?: number;
}) {
  const bingkai = useRef<HTMLDivElement>(null);
  const [peta, setPeta] = useState<{ L: typeof import("leaflet"); map: PetaLeaflet; lapis: LayerGroup } | null>(null);
  const digeser = useRef(false);

  useEffect(() => {
    let map: PetaLeaflet | null = null;
    let hidup = true;
    import("leaflet").then((L) => {
      const el = bingkai.current;
      if (!hidup || !el) return;
      // scrollWheelZoom mati: menggulir halaman tidak boleh tersangkut di peta.
      map = L.map(el, { scrollWheelZoom: false }).setView([-2.5, 118], 4);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
      }).addTo(map);
      map.on("dragstart", () => (digeser.current = true));
      el.addEventListener("pointerdown", () => (digeser.current = true), { once: true });
      setPeta({ L, map, lapis: L.layerGroup().addTo(map) });
    });
    return () => {
      hidup = false;
      map?.remove();
      setPeta(null);
    };
  }, []);

  useEffect(() => {
    if (!peta) return;
    const { L, map, lapis } = peta;
    lapis.clearLayers();
    for (const l of lokasi) {
      L.circle([l.lat, l.lng], { radius: l.radiusM, color: "#15803d", weight: 2, fillColor: "#16a34a", fillOpacity: 0.18 }).addTo(lapis);
      L.circleMarker([l.lat, l.lng], { radius: 4, color: "#15803d", fillOpacity: 1 }).bindTooltip(l.nama).addTo(lapis);
    }
    if (posisi) {
      L.circle([posisi.lat, posisi.lng], { radius: posisi.akurasiM, stroke: false, fillColor: "#2563eb", fillOpacity: 0.12 }).addTo(lapis);
      L.circleMarker([posisi.lat, posisi.lng], { radius: 8, color: "#fff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 }).bindTooltip(labelPosisi).addTo(lapis);
    }
    if (digeser.current) return;
    const dekat = posisi ? statusArea(lokasi, posisi.lat, posisi.lng)?.lokasi : undefined;
    const titik = [
      ...(dekat ? [dekat] : posisi ? [] : lokasi),
      ...(posisi ? [{ lat: posisi.lat, lng: posisi.lng, radiusM: 0 }] : []),
    ];
    if (!titik.length) return;
    const batas = L.latLngBounds([]);
    for (const t of titik) batas.extend(L.latLng(t.lat, t.lng).toBounds(Math.max(t.radiusM, 50) * 2));
    map.fitBounds(batas, { padding: [16, 16], maxZoom: 17, animate: false });
  }, [peta, lokasi, posisi, labelPosisi]);

  return (
    <div>
      {/* isolate: z-index Leaflet (sampai 1000) tidak boleh menimpa dialog halaman. */}
      <div className="relative isolate overflow-hidden rounded-xl bg-surface-2">
        <div ref={bingkai} role="region" aria-label="Peta lokasi kerja dan posisi" style={{ height: tinggi }} />
      </div>
      <p className="mt-1.5 text-xs text-subtle">
        Lingkaran hijau: area kerja.{posisi && ` Titik biru: ${labelPosisi.charAt(0).toLowerCase()}${labelPosisi.slice(1)} (±${Math.round(posisi.akurasiM)} m).`}
      </p>
    </div>
  );
}
