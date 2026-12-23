import { prisma } from "@/lib/prisma";
import { requireSession, json, route } from "@/lib/http";
import { aggregateAttendance } from "@/lib/services/attendance/aggregate";

function dateKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export const GET = route(async (req: Request) => {
  await requireSession();
  const sp = new URL(req.url).searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const startStr = sp.get("start_date") ?? today;
  const endStr = sp.get("end_date") ?? today;
  const departmentId = sp.get("department_id");
  const employeeId = sp.get("employee_id");
  const machineParam = sp.get("machine_id");
  const tanpaMesin = machineParam === "none";

  // Perhitungan telat/lembur tetap dari aggregateAttendance (tidak diubah di sini).
  const result = await aggregateAttendance(prisma, {
    startStr,
    endStr,
    departmentId,
    employeeId,
    machineId: tanpaMesin ? null : machineParam,
  });

  // Label mesin per baris (karyawan × tanggal) + jumlah scan per mesin untuk tab filter.
  const start = new Date(`${startStr}T00:00:00`);
  const rangeEnd = new Date(new Date(`${endStr}T00:00:00`).getTime() + 86400000);
  const scans = await prisma.attendance.findMany({
    where: {
      scanDate: { gte: start, lt: rangeEnd },
      ...(employeeId ? { employeeId: Number(employeeId) } : {}),
      ...(departmentId ? { employee: { departmentId: Number(departmentId) } } : {}),
    },
    select: { employeeId: true, scanDate: true, machineId: true, machineName: true },
  });

  const counts = new Map<string, number>();
  const perHari = new Map<string, { ids: Set<number>; names: Set<string> }>();
  for (const s of scans) {
    const k = s.machineId == null ? "none" : String(s.machineId);
    counts.set(k, (counts.get(k) ?? 0) + 1);
    const key = `${s.employeeId}|${dateKey(s.scanDate)}`;
    const e = perHari.get(key) ?? { ids: new Set<number>(), names: new Set<string>() };
    if (s.machineId != null) e.ids.add(s.machineId);
    if (s.machineName) e.names.add(s.machineName);
    perHari.set(key, e);
  }

  let rows = result.rows.map((r) => {
    const e = perHari.get(`${r.employeeId}|${r.date}`);
    return {
      ...r,
      machineIds: e ? [...e.ids] : [],
      machineLabel: e && e.names.size ? [...e.names].join(", ") : null,
    };
  });

  let summary = result.summary;
  if (tanpaMesin) {
    // Hanya hari tanpa satu pun scan bermesin; ringkasan dihitung ulang dengan rumus yang sama.
    rows = rows.filter((r) => r.machineIds.length === 0);
    summary = {
      totalRows: rows.length,
      late: rows.filter((r) => r.status === "late").length,
      absent: rows.filter((r) => r.status === "absent").length,
      onTime: rows.filter((r) => r.status === "on_time").length,
      longshift: rows.filter((r) => r.status === "longshift").length,
      totalLateMinutes: rows.reduce((s, r) => s + r.lateMinutes, 0),
      totalOvertimeMinutes: rows.reduce((s, r) => s + r.overtimeMinutes, 0),
    };
  }

  return json({ rows, summary, machineCounts: Object.fromEntries(counts) });
});
