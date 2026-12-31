import type { PrismaClient } from "@prisma/client";
import { kunciMesinScan } from "@/app/(dashboard)/attendance/report/mesin-filter";
import type { ReceiptPeriod } from "./period";

/**
 * Di mana tiap karyawan absen pada periode struk (id mesin / "hp"). Dipakai HANYA untuk memilih
 * siapa yang tampil; struk orangnya tetap dihitung dari seluruh scan-nya, jadi nominal tidak berubah.
 */
export async function mesinPerKaryawan(prisma: PrismaClient, period: ReceiptPeriod): Promise<Map<number, Set<string>>> {
  const scans = await prisma.attendance.findMany({
    where: {
      scanDate: {
        gte: new Date(`${period.startStr}T00:00:00`),
        lt: new Date(new Date(`${period.endStr}T00:00:00`).getTime() + 86400000),
      },
    },
    select: { employeeId: true, machineId: true, machineName: true },
  });
  const out = new Map<number, Set<string>>();
  for (const s of scans) {
    const k = kunciMesinScan(s);
    if (k) out.set(s.employeeId, (out.get(s.employeeId) ?? new Set<string>()).add(k));
  }
  return out;
}

/** Nilai query `mesin` yang sah: kosong (semua), "hp", atau id mesin. null = tidak dikenal. */
export function bacaMesin(nilai: string | null): string | null {
  if (!nilai) return "";
  return nilai === "hp" || /^[1-9]\d*$/.test(nilai) ? nilai : null;
}
