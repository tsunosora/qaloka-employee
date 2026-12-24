/**
 * MURNI: jam pulang terjadwal hari ini, untuk konfirmasi "pulang lebih awal" di halaman absen HP.
 * Urutan aturannya sama dengan computeAttendanceRow(): jam magang → jadwal "jam masuk bebas"
 * (masuk + 8 jam) → jam pulang jadwal karyawan → shift toko dari jam masuk. Tidak dipakai menolak absen, hanya bertanya.
 */
import { FLEX_WORK_MINUTES } from "@/lib/services/attendance/flexible";
import type { JamMagangHari } from "@/lib/services/attendance/jam-magang";
import { computeShift, suggestMissingTime, type ShiftConfig } from "@/lib/services/attendance/shift";

export function jamPulangTerjadwal(a: {
  masuk: Date;
  jamMagang: JamMagangHari | null;
  jamBebas: boolean;
  shiftConfig: ShiftConfig;
  /** Jam pulang jadwal karyawan (jamJadwal().pulang); null/kosong = ikut shift toko. */
  pulangJadwal?: string | null;
}): string {
  if (a.jamMagang) return a.jamMagang.jamPulang;
  const menit = a.masuk.getHours() * 60 + a.masuk.getMinutes();
  if (a.jamBebas) {
    const m = Math.min(menit + FLEX_WORK_MINUTES, 23 * 60 + 59);
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  }
  if (a.pulangJadwal) return a.pulangJadwal;
  return suggestMissingTime(computeShift(menit, null, a.shiftConfig).shift, "out", a.shiftConfig);
}
