import { describe, expect, it, vi } from "vitest";
import { ABSEN_HP, kunciMesinScan } from "@/app/(dashboard)/attendance/report/mesin-filter";
import { bacaMesin, mesinPerKaryawan } from "@/lib/services/attendance/receipt-mesin";
import { customPeriod } from "@/lib/services/attendance/period";

describe("filter mesin di Struk Absensi", () => {
  it("mesin menang; HP sendiri dan PIC jadi \"hp\"; manual/impor/izin tidak punya kunci", () => {
    expect(kunciMesinScan({ machineId: 3, machineName: "hp" })).toBe("3");
    expect(kunciMesinScan({ machineId: null, machineName: "hp" })).toBe(ABSEN_HP);
    expect(kunciMesinScan({ machineId: null, machineName: "tim" })).toBe(ABSEN_HP);
    expect(kunciMesinScan({ machineId: null, machineName: "manual" })).toBeNull();
  });

  it("satu orang di dua tempat masuk ke keduanya", async () => {
    const findMany = vi.fn().mockResolvedValue([
      { employeeId: 1, machineId: 3, machineName: "Toko" },
      { employeeId: 1, machineId: null, machineName: "hp" },
      { employeeId: 2, machineId: null, machineName: null },
    ]);
    const hasil = await mesinPerKaryawan({ attendance: { findMany } } as never, customPeriod("2026-12-01", "2026-12-31"));
    expect([...hasil.get(1)!]).toEqual(["3", "hp"]);
    expect(hasil.has(2)).toBe(false);
  });

  it("nilai query dibatasi: kosong, hp, atau id", () => {
    expect([bacaMesin(null), bacaMesin("hp"), bacaMesin("7")]).toEqual(["", "hp", "7"]);
    expect(bacaMesin("none")).toBeNull();
    expect(bacaMesin("7abc")).toBeNull();
  });
});
