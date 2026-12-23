/** Fungsi murni untuk halaman Dashboard (mudah diuji, tanpa React). */

export type EmpCard = {
  id: number;
  fullName: string;
  nickname: string | null;
  employeeCode: string;
  department: string | null;
  position: string | null;
  joinDate: string | null;
  avgScore: number;
  assessmentCount: number;
  onTime: number;
  late: number;
  izin: number;
  activity: { text: string; date: string } | null;
};

export type SortKey = "name" | "score" | "late" | "izin";

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "name", label: "Nama (A–Z)" },
  { value: "score", label: "Skor tertinggi" },
  { value: "late", label: "Paling sering telat" },
  { value: "izin", label: "Paling banyak izin" },
];

/** Cari (nama/panggilan/jabatan/departemen/kode) lalu urutkan. Tidak mengubah array asal. */
export function filterSortCards(cards: EmpCard[], query: string, sort: SortKey): EmpCard[] {
  const q = query.trim().toLowerCase();
  const hit = q
    ? cards.filter((c) =>
        [c.fullName, c.nickname, c.position, c.department, c.employeeCode]
          .filter(Boolean)
          .some((s) => String(s).toLowerCase().includes(q))
      )
    : cards.slice();
  const byName = (a: EmpCard, b: EmpCard) => a.fullName.localeCompare(b.fullName, "id");
  const cmp: Record<SortKey, (a: EmpCard, b: EmpCard) => number> = {
    name: byName,
    score: (a, b) => b.avgScore - a.avgScore || byName(a, b),
    late: (a, b) => b.late - a.late || byName(a, b),
    izin: (a, b) => b.izin - a.izin || byName(a, b),
  };
  return hit.sort(cmp[sort]);
}

export type AttentionItem = { key: string; text: string; href?: string; cta?: string };

/** Alert API yang sudah diwakili item izin/penilaian di bawah — jangan tampil dua kali. */
const DUPLICATE_ALERT = /pengajuan izin|penilaian masih draft/i;

/** Susun daftar "perlu perhatian hari ini". Kosong = semua beres. */
export function attentionItems(
  k: { pendingReviews: number; pendingLeave: number; unread: number },
  alerts: string[]
): AttentionItem[] {
  const out: AttentionItem[] = [];
  if (k.pendingLeave > 0)
    out.push({ key: "leave", text: `${k.pendingLeave} pengajuan izin/cuti menunggu persetujuan`, href: "/leave-requests", cta: "Tinjau" });
  if (k.pendingReviews > 0)
    out.push({ key: "review", text: `${k.pendingReviews} penilaian karyawan belum selesai`, href: "/reports", cta: "Lihat" });
  alerts.filter((a) => !DUPLICATE_ALERT.test(a)).forEach((a, i) => out.push({ key: `alert-${i}`, text: a }));
  return out;
}

/** "2025-03-14" → "14/03". */
export function shortDate(iso: string): string {
  const [, m, d] = iso.slice(0, 10).split("-");
  return m && d ? `${d}/${m}` : iso;
}

/** Tanggal lokal "YYYY-MM-DD" (toISOString memakai UTC → salah sehari dini hari WIB). */
export function localDateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Nol = "tidak ada data bulan itu" → null supaya garis tidak jatuh ke skor 0. */
export function trendValues(values: number[]): (number | null)[] {
  return values.map((v) => (v ? v : null));
}

/** Semua titik data nol/kosong → chart tak berguna, tampilkan empty state. */
export function isAllZero(values: number[]): boolean {
  return values.length === 0 || values.every((v) => !v);
}

export function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
}

export function scoreTone(s: number) {
  return s === 0 ? "var(--fg-subtle)" : s >= 4 ? "var(--success)" : s >= 3 ? "var(--warning)" : "var(--danger)";
}

/** Lama kerja dari joinDate → "2 thn 3 bln". */
export function tenure(joinISO: string | null, now = new Date()) {
  if (!joinISO) return "—";
  const j = new Date(joinISO);
  let months = (now.getFullYear() - j.getFullYear()) * 12 + (now.getMonth() - j.getMonth());
  if (now.getDate() < j.getDate()) months--;
  if (months < 0) return "—";
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts: string[] = [];
  if (y) parts.push(`${y} thn`);
  if (m) parts.push(`${m} bln`);
  return parts.length ? parts.join(" ") : "Baru";
}

export function relTime(iso: string | null) {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso).getTime();
  const day = 86400000;
  if (diff < day) return "hari ini";
  const days = Math.floor(diff / day);
  if (days < 30) return `${days} hari lalu`;
  const mo = Math.floor(days / 30);
  if (mo < 12) return `${mo} bulan lalu`;
  return `${Math.floor(mo / 12)} tahun lalu`;
}
