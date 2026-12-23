"use client";

import { useMemo, useState, type ComponentType, type ReactNode, type SVGProps } from "react";
import Link from "next/link";
import { IconStar, IconClock, IconCheck, IconAttendance, IconAlert, IconArrowRight, IconSearch } from "@/components/ui/icons";
import {
  SORT_OPTIONS,
  attentionItems,
  filterSortCards,
  initials,
  localDateKey,
  relTime,
  scoreTone,
  tenure,
  type EmpCard,
  type SortKey,
} from "./helpers";

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

function softChip(color: string): React.CSSProperties {
  return { background: `color-mix(in oklab, ${color} 16%, transparent)`, color };
}

/** Pesan gagal-muat dengan tombol coba lagi. */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5 text-base text-fg">
      <span className="flex items-center gap-2">
        <IconAlert className="shrink-0 text-[20px] text-danger" /> {message}
      </span>
      <button type="button" onClick={onRetry} className="min-h-10 rounded-xl px-4 font-semibold text-primary hover:underline">
        Coba lagi
      </button>
    </div>
  );
}

/** Ringkasan "perlu perhatian hari ini" — paling atas halaman. */
export function AttentionPanel({
  kpis,
  alerts,
}: {
  kpis: { pendingReviews: number; pendingLeave: number; unread: number };
  alerts: string[];
}) {
  const items = attentionItems(kpis, alerts);
  if (items.length === 0) {
    return (
      <section
        aria-label="Perlu perhatian hari ini"
        className="flex items-center gap-3 rounded-2xl border p-4 text-base text-fg"
        style={{ borderColor: "color-mix(in oklab, var(--success) 35%, transparent)", background: "color-mix(in oklab, var(--success) 10%, transparent)" }}
      >
        <IconCheck className="shrink-0 text-[20px] text-success" />
        <span>
          <strong>Semua beres hari ini.</strong> Tidak ada yang perlu Anda tindak lanjuti.
        </span>
      </section>
    );
  }
  return (
    <section
      aria-label="Perlu perhatian hari ini"
      className="rounded-2xl border p-4 sm:p-5"
      style={{ borderColor: "color-mix(in oklab, var(--warning) 40%, transparent)", background: "color-mix(in oklab, var(--warning) 10%, transparent)" }}
    >
      <h2 className="mb-2 flex items-center gap-2 font-display text-lg font-bold text-fg">
        <IconAlert className="text-[20px] text-warning" /> Perlu perhatian hari ini
      </h2>
      <ul className="divide-y divide-border text-base">
        {items.map((it) => (
          <li key={it.key} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 first:pt-0 last:pb-0">
            <span className="min-w-0 text-fg">{it.text}</span>
            {it.href && (
              <Link href={it.href} className="inline-flex min-h-9 items-center gap-1 font-semibold text-primary hover:underline">
                {it.cta} <IconArrowRight className="text-[15px]" />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Kartu angka: label jelas + penjelasan satu baris + (opsional) tautan ke halaman rinci. */
export function Kpi({
  label, value, hint, icon: Icon, tone, href,
}: {
  label: string; value: string | number; hint: string; icon: IconType; tone: string; href?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 text-base font-medium text-muted">{label}</span>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={softChip(tone)}>
          <Icon className="text-[20px]" />
        </span>
      </div>
      <div className="tabular font-display text-4xl font-extrabold text-fg">{value}</div>
      <p className="flex items-center gap-1 text-sm text-muted">
        <span className="min-w-0 flex-1">{hint}</span>
        {href && <IconArrowRight className="shrink-0 text-[15px] text-primary" />}
      </p>
    </>
  );
  const cls = "glass flex min-w-0 flex-col justify-between gap-3 rounded-2xl p-5";
  return href ? (
    <Link href={href} className={`${cls} transition hover:ring-1 hover:ring-primary`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="glass min-w-0 rounded-2xl p-5">
      <h2 className="text-base font-semibold text-fg">{title}</h2>
      {subtitle ? <p className="mb-4 mt-0.5 text-sm text-muted">{subtitle}</p> : <div className="mb-4" />}
      {children}
    </section>
  );
}

/** Pengganti chart bila belum ada data: jelaskan kenapa kosong & apa yang harus dilakukan. */
export function EmptyChart({ title, hint, href, cta }: { title: string; hint: string; href?: string; cta?: string }) {
  return (
    <div className="grid h-64 place-items-center rounded-xl border border-dashed border-border-strong px-6 text-center">
      <div className="max-w-xs space-y-1.5">
        <p className="text-base font-semibold text-fg">{title}</p>
        <p className="text-sm text-muted">{hint}</p>
        {href && (
          <Link href={href} className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-primary hover:underline">
            {cta} <IconArrowRight className="text-[15px]" />
          </Link>
        )}
      </div>
    </div>
  );
}

/** Daftar kartu karyawan + pencarian & urutan. */
export function EmployeeSection({ cards, error, onRetry }: { cards: EmpCard[] | null; error?: boolean; onRetry?: () => void }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("name");
  const shown = useMemo(() => (cards ? filterSortCards(cards, query, sort) : []), [cards, query, sort]);

  return (
    <section className="space-y-3" aria-labelledby="kinerja-karyawan">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="kinerja-karyawan" className="font-display text-xl font-bold text-fg">Kinerja per Karyawan</h2>
          <p className="text-sm text-muted">
            Angka = jumlah hari sejak karyawan bergabung (bukan hanya bulan ini). Klik angka untuk melihat rinciannya.
          </p>
        </div>
        {cards && cards.length > 0 && (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <label className="relative flex min-w-0 flex-1 items-center sm:w-64 sm:flex-none">
              <span className="sr-only">Cari karyawan</span>
              <IconSearch className="pointer-events-none absolute left-3 text-[17px] text-subtle" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama atau jabatan…"
                className="input h-10 w-full pl-10 text-base"
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-muted">
              <span className="whitespace-nowrap">Urutkan</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="input h-10 text-base">
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>

      {error ? (
        <LoadError message="Data karyawan gagal dimuat." onRetry={onRetry ?? (() => {})} />
      ) : !cards ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="glass h-44 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : cards.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center text-base text-muted">
          Belum ada karyawan aktif.{" "}
          <Link href="/employees" className="font-semibold text-primary hover:underline">Tambah karyawan</Link>
        </div>
      ) : shown.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center text-base text-muted" role="status">
          Tidak ada karyawan yang cocok dengan “{query.trim()}”.
        </div>
      ) : (
        <>
          <p className="text-sm text-muted" aria-live="polite">
            {shown.length === cards.length ? `${cards.length} karyawan` : `${shown.length} dari ${cards.length} karyawan`}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((c) => (
              <EmployeeCard key={c.id} c={c} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function EmployeeCard({ c }: { c: EmpCard }) {
  const tone = scoreTone(c.avgScore);
  const today = localDateKey();
  // Awal rentang tautan: sejak bergabung bila ada, jika tidak awal tahun ini
  // (menghindari iterasi ribuan hari kosong di laporan).
  const from = c.joinDate ? c.joinDate.slice(0, 10) : `${new Date().getFullYear()}-01-01`;
  const attHref = (status: string) =>
    `/attendance/report?${new URLSearchParams({
      employee_id: String(c.id),
      status,
      start_date: from,
      end_date: today,
    })}`;
  const scoreHref = `/reports?search=${encodeURIComponent(c.fullName)}`;

  return (
    <div className="glass flex min-w-0 flex-col gap-4 rounded-2xl p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-sm font-bold text-primary" style={softChip("var(--primary)")}>
          {initials(c.fullName)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-base font-semibold text-fg">{c.fullName}</div>
          <div className="truncate text-sm text-muted">
            {c.position ?? "—"}{c.department ? ` · ${c.department}` : ""}
          </div>
        </div>
        <Link
          href={scoreHref}
          title="Lihat penilaian"
          aria-label={`Skor rata-rata ${c.avgScore ? c.avgScore.toFixed(2) : "belum ada"}. Lihat penilaian`}
          className="flex shrink-0 flex-col items-end rounded-lg px-1.5 py-0.5 transition hover:bg-surface-2"
        >
          <span className="tabular font-display text-2xl font-extrabold" style={{ color: tone }}>
            {c.avgScore ? c.avgScore.toFixed(2) : "—"}
          </span>
          <span className="flex items-center gap-0.5 text-xs text-muted">
            <IconStar className="text-[12px]" /> skor rata-rata
          </span>
        </Link>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-medium text-muted">
          Rekap jumlah hari {c.joinDate ? "sejak bergabung" : "(seluruh riwayat)"}
        </p>
        <div className="grid grid-cols-3 gap-2">
          <StatLink href={attHref("on_time")} tone="var(--success)" icon={IconCheck} label="Tepat waktu" value={c.onTime} />
          <StatLink href={attHref("late")} tone="var(--warning)" icon={IconClock} label="Terlambat" value={c.late} />
          <StatLink href={attHref("izin")} tone="var(--info)" icon={IconAttendance} label="Izin" value={c.izin} hint="Izin, sakit, atau cuti" />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border pt-3 text-sm">
        <span className="text-muted">
          Lama kerja: <span className="font-medium text-fg">{tenure(c.joinDate)}</span>
        </span>
        <span className="text-muted">
          {c.activity ? `${c.activity.text} ${relTime(c.activity.date)}` : "Belum ada aktivitas"}
        </span>
      </div>
    </div>
  );
}

function StatLink({
  href, tone, icon: Icon, label, value, hint,
}: {
  href: string; tone: string; icon: IconType; label: string; value: number; hint?: string;
}) {
  return (
    <Link
      href={href}
      className="min-w-0 rounded-xl px-2.5 py-2 transition hover:brightness-110 hover:ring-1"
      style={{ ...softChip(tone), ["--tw-ring-color" as string]: tone }}
      title={hint ?? `Lihat data ${label.toLowerCase()}`}
    >
      <div className="flex items-center gap-1 text-xs font-medium">
        <Icon className="shrink-0 text-[13px]" /> <span className="truncate">{label}</span>
      </div>
      <div className="tabular mt-0.5 text-xl font-bold text-fg">{value}</div>
    </Link>
  );
}
