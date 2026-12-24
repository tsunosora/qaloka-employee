import { describe, it, expect } from "vitest";
import { computeAttendanceRow, type ScheduleInfo } from "@/lib/services/attendance/report";
import { DEFAULT_SHIFT_CONFIG } from "@/lib/services/attendance/shift";

const jadwal: ScheduleInfo = { startTime: "09:00", endTime: "17:00", lateToleranceMinutes: 15, isHoliday: false };

function hitung(masuk: string | null, pulang: string | null, schedule: ScheduleInfo | null = jadwal) {
  const scans = [];
  if (masuk) scans.push({ scanDate: new Date(`2026-12-23T${masuk}:00`), scanType: "in" });
  if (pulang) scans.push({ scanDate: new Date(`2026-12-23T${pulang}:00`), scanType: "out" });
  return computeAttendanceRow({
    employeeId: 1,
    date: "2026-12-23",
    schedule,
    isHoliday: false,
    shiftConfig: DEFAULT_SHIFT_CONFIG,
    scans,
  });
}

describe("jadwal karyawan menang atas jam toko", () => {
  it("telat dihitung dari jam jadwal + toleransinya", () => {
    expect(hitung("09:15", null)).toMatchObject({ status: "on_time", lateMinutes: 0, shift: "pagi" });
    expect(hitung("09:16", null)).toMatchObject({ status: "late", lateMinutes: 16 });
    // Datang sesudah 10.30 tetap diukur dari 09.00, bukan dianggap shift siang toko.
    expect(hitung("11:00", null)).toMatchObject({ lateMinutes: 120, shift: "pagi" });
  });

  it("lembur sesudah jam pulang jadwal", () => {
    expect(hitung("08:50", "16:30")).toMatchObject({ overtimeMinutes: 0 });
    expect(hitung("08:50", "18:00")).toMatchObject({ overtimeMinutes: 60 });
  });

  it("longshift tetap seperti aturan toko, lembur baru sesudah tutup", () => {
    expect(hitung("08:50", "21:30")).toMatchObject({ status: "longshift", shift: "longshift", overtimeMinutes: 30 });
  });

  it("tanpa jadwal berjam: sama seperti sebelumnya (jam toko 08.00)", () => {
    for (const s of [null, { ...jadwal, startTime: null, endTime: null }]) {
      expect(hitung("09:00", "18:00", s)).toMatchObject({ status: "late", lateMinutes: 60, overtimeMinutes: 120 });
    }
  });
});
