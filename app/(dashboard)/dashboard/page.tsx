"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/fetcher";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
  Filler,
  type ChartOptions,
} from "chart.js";
import { Line, Bar } from "react-chartjs-2";
import { IconUsers, IconClock, IconStar, IconBell } from "@/components/ui/icons";
import { C, cleanX, cleanY, dotLegend, glassTooltip, areaGradient, wideBars, axisTitle } from "@/components/charts/theme";
import { AttentionPanel, Card, EmployeeSection, EmptyChart, Kpi, LoadError } from "@/components/dashboard/DashboardParts";
import { isAllZero, shortDate, trendValues, type EmpCard } from "@/components/dashboard/helpers";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend, Filler);

type Dash = {
  kpis: { employees: number; pendingReviews: number; pendingLeave: number; avgScore: number; unread: number };
  performanceTrend: { month: string; avg: number }[];
  attendanceTrend: { date: string; onTime: number; late: number; absent: number }[];
  alerts: string[];
  recentActivity: { id: number; text: string; date: string }[];
};

export default function DashboardPage() {
  const [d, setD] = useState<Dash | null>(null);
  const [cards, setCards] = useState<EmpCard[] | null>(null);
  const [dashError, setDashError] = useState(false);
  const [cardsError, setCardsError] = useState(false);

  const fetchAll = useCallback(() => {
    api<Dash>("/api/dashboard").then(setD).catch(() => setDashError(true));
    api<{ cards: EmpCard[] }>("/api/dashboard/employees")
      .then((r) => setCards(r.cards))
      .catch(() => setCardsError(true));
  }, []);

  const load = useCallback(() => {
    setDashError(false);
    setCardsError(false);
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  if (dashError) {
    return (
      <div className="mx-auto max-w-7xl space-y-5">
        <h1 className="font-display text-3xl font-bold text-fg">Ringkasan</h1>
        <LoadError message="Data ringkasan gagal dimuat." onRetry={load} />
      </div>
    );
  }

  if (!d) {
    return (
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-surface-2" />
        <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass h-36 animate-pulse rounded-2xl" />
          ))}
        </div>
        <div className="glass h-72 animate-pulse rounded-2xl" />
      </div>
    );
  }

  const perfEmpty = isAllZero(d.performanceTrend.map((p) => p.avg));
  const attEmpty = isAllZero(d.attendanceTrend.flatMap((a) => [a.onTime, a.late, a.absent]));

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h1 className="font-display text-3xl font-bold text-fg">Ringkasan</h1>
        <p className="mt-1 text-base text-muted">Gambaran singkat tim Anda: apa yang perlu ditindak, kehadiran, dan penilaian.</p>
      </div>

      <AttentionPanel kpis={d.kpis} alerts={d.alerts} />

      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Karyawan aktif" value={d.kpis.employees} hint="Jumlah karyawan yang masih bekerja" icon={IconUsers} tone="var(--primary)" href="/employees" />
        <Kpi label="Penilaian tertunda" value={d.kpis.pendingReviews} hint="Menunggu diselesaikan" icon={IconClock} tone="var(--warning)" href="/reports" />
        <Kpi label="Rata-rata skor" value={d.kpis.avgScore.toFixed(2)} hint="Skala 0–5; makin tinggi makin baik" icon={IconStar} tone="var(--success)" href="/reports" />
        <Kpi label="Notifikasi belum dibaca" value={d.kpis.unread} hint="Buka ikon lonceng di pojok atas" icon={IconBell} tone="var(--info)" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Tren Performa" subtitle="Rata-rata skor penilaian per bulan, 6 bulan terakhir (skala 0–5)">
          {perfEmpty ? (
            <EmptyChart
              title="Belum ada penilaian"
              hint="Grafik muncul setelah ada penilaian karyawan yang selesai."
              href="/assessments/single"
              cta="Buat penilaian"
            />
          ) : (
            <div className="h-64" role="img" aria-label="Grafik garis rata-rata skor penilaian per bulan">
              <Line
                data={{
                  labels: d.performanceTrend.map((p) => p.month),
                  datasets: [
                    {
                      label: "Rata-rata skor",
                      data: trendValues(d.performanceTrend.map((p) => p.avg)),
                      spanGaps: true,
                      borderColor: C.primary,
                      backgroundColor: areaGradient(C.primary),
                      fill: true,
                      tension: 0.45,
                      borderWidth: 2.5,
                      pointRadius: 3,
                      pointHoverRadius: 6,
                      pointBackgroundColor: C.primary,
                      pointHoverBackgroundColor: C.primary,
                      pointHoverBorderColor: "#fff",
                      pointHoverBorderWidth: 2,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  interaction: { mode: "index", intersect: false },
                  scales: {
                    x: cleanX,
                    y: { ...cleanY, min: 0, max: 5, title: axisTitle("Skor (0–5)") },
                  },
                  plugins: { legend: { display: false }, tooltip: glassTooltip },
                } as ChartOptions<"line">}
              />
            </div>
          )}
        </Card>

        <Card title="Kehadiran 7 Hari Terakhir" subtitle="Jumlah karyawan per hari: tepat waktu, terlambat, dan tidak hadir">
          {attEmpty ? (
            <EmptyChart
              title="Belum ada data absensi"
              hint="Grafik terisi setelah karyawan melakukan absen atau data mesin absensi diimpor."
              href="/attendance"
              cta="Buka halaman Absensi"
            />
          ) : (
            <div className="h-64" role="img" aria-label="Grafik batang jumlah karyawan tepat waktu, terlambat, dan tidak hadir selama 7 hari terakhir">
              <Bar
                data={{
                  labels: d.attendanceTrend.map((a) => shortDate(a.date)),
                  datasets: [
                    { label: "Tepat waktu", data: d.attendanceTrend.map((a) => a.onTime), backgroundColor: C.success, ...wideBars },
                    { label: "Terlambat", data: d.attendanceTrend.map((a) => a.late), backgroundColor: C.warning, ...wideBars },
                    { label: "Tidak hadir", data: d.attendanceTrend.map((a) => a.absent), backgroundColor: C.danger, ...wideBars },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    x: { ...cleanX, title: axisTitle("Tanggal (hari/bulan)") },
                    y: { ...cleanY, beginAtZero: true, ticks: { ...cleanY.ticks, precision: 0 }, title: axisTitle("Jumlah karyawan") },
                  },
                  plugins: { legend: dotLegend, tooltip: glassTooltip },
                } as ChartOptions<"bar">}
              />
            </div>
          )}
        </Card>
      </div>

      <EmployeeSection cards={cards} error={cardsError} onRetry={load} />

      <Card title="Aktivitas Terbaru">
        {d.recentActivity.length === 0 ? (
          <p className="py-6 text-center text-base text-muted">Belum ada aktivitas.</p>
        ) : (
          <ul className="text-base">
            {d.recentActivity.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 border-t border-border py-2.5 first:border-t-0">
                <span className="flex min-w-0 items-center gap-2.5 text-fg">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span className="min-w-0">{a.text}</span>
                </span>
                <span className="tabular shrink-0 text-sm text-muted">
                  {new Date(a.date).toLocaleDateString("id-ID")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
