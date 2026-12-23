"use client";

import { useState } from "react";
import { machineSeenInfo, RARE_HINT } from "./machine-status";

export type MachineCardData = {
  id: number; sn: string; name: string; mode: string; ip: string | null; port: number | null;
  autoPull: boolean; pullIntervalMinutes: number; lastSeenAt: string | null; employees: number; attendances: number;
};

function chip(c: string): React.CSSProperties {
  return { background: `color-mix(in oklab, ${c} 16%, transparent)`, color: c };
}

export function MachineCard({
  machine, onRename, onDelete, onPull, onTest, onPatch, onEnroll, onInfo,
}: {
  machine: MachineCardData;
  onRename: (id: number, name: string) => void;
  onDelete: (id: number) => void;
  onPull: (id: number, users: boolean) => void;
  onTest: (id: number) => void;
  onPatch: (id: number, data: Record<string, unknown>) => void;
  onEnroll: (id: number) => void;
  onInfo: (id: number) => void;
}) {
  const [name, setName] = useState(machine.name);
  const [interval, setIntervalMin] = useState(String(machine.pullIntervalMinutes));
  const dirty = name.trim() !== machine.name && name.trim() !== "";
  const seen = machineSeenInfo(machine.lastSeenAt);
  const isLan = machine.mode === "lan";
  const status = seen.online
    ? { label: "● Online", c: "var(--success)" }
    : { label: "● Offline", c: "var(--danger)" };

  return (
    <li className="rounded-xl border border-border p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-fg">{machine.name}</h3>
          <p className="text-xs text-subtle">
            SN {machine.sn} · {isLan ? `LAN ${machine.ip ?? ""}:${machine.port ?? 5005}` : "Cloud"}
          </p>
        </div>
        <span className="shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium" style={chip(status.c)}>{status.label}</span>
      </div>

      <p className="mt-2 text-sm text-muted">
        <b className="text-fg">{machine.employees}</b> karyawan · {machine.attendances} absensi
      </p>
      <p className="text-xs text-subtle">Terakhir terhubung: {seen.label}</p>

      {seen.rare && (
        <p role="note" className="mt-2 rounded-lg px-3 py-2 text-xs" style={chip("var(--warning)")}>{RARE_HINT}</p>
      )}

      {isLan ? (
        <button onClick={() => onPull(machine.id, false)} className="btn-primary mt-3 h-11 w-full text-sm sm:w-auto sm:px-6">
          Tarik data
        </button>
      ) : (
        <p className="mt-3 text-xs text-subtle">
          Mesin mode cloud mengirim datanya sendiri ke server — tak perlu ditarik.
        </p>
      )}

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer select-none text-xs font-medium text-muted">Aksi lainnya</summary>
        <div className="mt-2 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input className="input h-9 w-full sm:w-44" aria-label="Nama mesin" value={name} onChange={(e) => setName(e.target.value)} />
            <button onClick={() => onRename(machine.id, name.trim())} disabled={!dirty} className="btn-ghost h-9 px-3 text-xs disabled:opacity-40">Simpan nama</button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => onInfo(machine.id)} className="btn-ghost h-9 px-2.5 text-xs">Info mesin</button>
            <button onClick={() => onEnroll(machine.id)} className="btn-ghost h-9 px-2.5 text-xs">Kelola PIN</button>
            {isLan && (
              <>
                <button onClick={() => onTest(machine.id)} className="btn-ghost h-9 px-2.5 text-xs">Uji koneksi</button>
                <button onClick={() => onPull(machine.id, true)} className="btn-ghost h-9 px-2.5 text-xs">Sinkron karyawan</button>
              </>
            )}
            <button onClick={() => onDelete(machine.id)} className="btn-ghost h-9 px-2.5 text-xs text-danger">Hapus</button>
          </div>
          {isLan && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs text-muted">
                <input
                  type="checkbox"
                  className="accent-[color:var(--primary)]"
                  checked={machine.autoPull}
                  onChange={(e) => onPatch(machine.id, { autoPull: e.target.checked })}
                />
                Tarik otomatis tiap
              </label>
              <input
                className="input h-8 w-16 text-xs"
                aria-label="Menit antar tarikan"
                value={interval}
                onChange={(e) => setIntervalMin(e.target.value.replace(/\D/g, ""))}
                onBlur={() => { const n = Number(interval) || 15; if (n !== machine.pullIntervalMinutes) onPatch(machine.id, { pullIntervalMinutes: n }); }}
              />
              <span className="text-xs text-muted">menit</span>
            </div>
          )}
        </div>
      </details>
    </li>
  );
}
