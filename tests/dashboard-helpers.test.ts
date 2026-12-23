import { describe, expect, it } from "vitest";
import { attentionItems, filterSortCards, isAllZero, localDateKey, shortDate, trendValues, type EmpCard } from "@/components/dashboard/helpers";

const card = (o: Partial<EmpCard>): EmpCard => ({
  id: 1, fullName: "Budi", nickname: null, employeeCode: "E1", department: null, position: null,
  joinDate: null, avgScore: 0, assessmentCount: 0, onTime: 0, late: 0, izin: 0, activity: null, ...o,
});

describe("attentionItems", () => {
  it("tidak menggandakan item izin/draft yang sudah ada di alerts API", () => {
    const items = attentionItems(
      { pendingReviews: 2, pendingLeave: 3, unread: 0 },
      ["1 karyawan tidak hadir hari ini.", "3 pengajuan izin menunggu persetujuan.", "2 penilaian masih draft.", "1 penilaian di bawah 3.0."]
    );
    expect(items.filter((i) => /izin/i.test(i.text))).toHaveLength(1);
    expect(items.filter((i) => /belum selesai|draft/i.test(i.text))).toHaveLength(1);
    expect(items).toHaveLength(4);
  });
  it("kosong bila semua beres", () => {
    expect(attentionItems({ pendingReviews: 0, pendingLeave: 0, unread: 5 }, [])).toEqual([]);
  });
});

describe("localDateKey", () => {
  it("memakai tanggal lokal, bukan UTC", () => {
    expect(localDateKey(new Date(2026, 0, 5, 0, 30))).toBe("2026-01-05");
  });
});

describe("trendValues", () => {
  it("nol → null agar bulan tanpa data tidak tergambar sebagai skor 0", () => {
    expect(trendValues([0, 3.5, 0, 4])).toEqual([null, 3.5, null, 4]);
  });
});

describe("filterSortCards / isAllZero / shortDate", () => {
  it("cari & urut", () => {
    const r = filterSortCards([card({ id: 1, fullName: "Budi", avgScore: 3 }), card({ id: 2, fullName: "Ani", avgScore: 4 })], "", "score");
    expect(r.map((c) => c.id)).toEqual([2, 1]);
    expect(filterSortCards([card({ fullName: "Budi" })], "zzz", "name")).toEqual([]);
  });
  it("empty state", () => {
    expect(isAllZero([0, 0])).toBe(true);
    expect(isAllZero([0, 1])).toBe(false);
    expect(shortDate("2025-03-14")).toBe("14/03");
  });
});
