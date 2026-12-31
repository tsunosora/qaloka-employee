import { prisma } from "@/lib/prisma";
import { json, route } from "@/lib/http";
import { keadaanPortal } from "@/lib/services/portal/keadaan";
import { getSetting } from "@/lib/settings";
import { SETELAN_LUAR, luarDiizinkan } from "@/lib/services/absen-hp/aturan";
import { pecahAlasan } from "@/lib/services/absen-hp/geo";
import { jamPulangTerjadwal } from "@/lib/services/absen-hp/pulang";
import { jamJadwal, loadShiftConfig } from "@/lib/services/attendance/shift";
import { jadwalEfektif } from "@/lib/services/jadwal-shift/efektif";
import { toYmd } from "@/lib/services/leave/service";
import { muatPetaJamMagang } from "@/lib/services/magang/jam-kerja-db";

type Ctx = { params: Promise<{ token: string }> };

/**
 * PUBLIK — keadaan halaman absen HP. Sebelum lewat PIN cuma identitas ringkas (sama dengan
 * portal); sesudahnya juga absen hari ini, lokasi absen, dan apakah HP ini boleh dipakai.
 * Koordinat lokasi dikirim (hanya sesudah PIN) untuk peta; keputusan dalam/luar area tetap di server.
 */
export const GET = route<Ctx>(async (req, ctx) => {
  const { token } = await ctx.params;
  const { employee, publik } = await keadaanPortal(req, token);
  if (!publik.authenticated) return json(publik);

  const awalHari = new Date();
  awalHari.setHours(0, 0, 0, 0);
  const seminggu = new Date(awalHari);
  seminggu.setDate(seminggu.getDate() - 7);
  const [hariIni, lokasi, pengajuan, setelanLuar] = await Promise.all([
    prisma.attendance.findMany({
      where: { employeeId: employee.id, scanDate: { gte: awalHari } },
      orderBy: { scanDate: "asc" },
      select: { id: true, scanDate: true, scanType: true, machineName: true },
    }),
    prisma.absenLokasi.findMany({
      where: { aktif: true },
      orderBy: { nama: "asc" },
      select: { id: true, nama: true, lat: true, lng: true, radiusM: true, wajibQr: true },
    }),
    // Pengajuan absen di luar lokasi seminggu terakhir — karyawan perlu tahu sudah disetujui atau belum.
    prisma.absenHpBukti.findMany({
      where: { employeeId: employee.id, alasan: { not: null }, createdAt: { gte: seminggu } },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, createdAt: true, status: true, alasan: true, catatanKeputusan: true, jarakM: true, lokasi: { select: { nama: true } } },
    }),
    getSetting(SETELAN_LUAR),
  ]);

  // Jam pulang terjadwal (hanya bila sudah masuk) — HP bertanya dulu kalau "Pulang" ditekan lebih awal.
  let jamPulang: string | null = null;
  const masuk = hariIni.find((a) => a.scanType === "in")?.scanDate;
  if (masuk) {
    const hari = toYmd(awalHari);
    const shiftConfig = await loadShiftConfig();
    const [jadwal, magang] = await Promise.all([
      jadwalEfektif(prisma, [employee.id], hari, hari),
      muatPetaJamMagang(prisma, shiftConfig.lateToleranceMinutes, [employee.id]),
    ]);
    jamPulang = jamPulangTerjadwal({
      masuk,
      jamMagang: magang.get(employee.id, hari),
      jamBebas: jadwal.get(employee.id, hari).schedule?.flexibleHours ?? false,
      shiftConfig,
      pulangJadwal: jamJadwal(jadwal.get(employee.id, hari).schedule)?.pulang,
    });
  }

  return json({
    ...publik,
    absen: {
      aktif: employee.absenHp,
      hpTerkunci: employee.absenHpPerangkat !== null,
      // PIC lapangan: tombol "Absen tim" (lib/services/absen-tim). Hanya kalau absen HP-nya menyala.
      tim: employee.absenHp && employee.bisaAbsenTim,
      bolehLuar: luarDiizinkan(setelanLuar),
      pengajuan: pengajuan.map((p) => ({
        id: p.id,
        jam: p.createdAt,
        status: p.status,
        ...pecahAlasan(p.alasan),
        catatan: p.catatanKeputusan,
        lokasi: p.lokasi?.nama ?? null,
        jarakM: p.jarakM < 0 ? null : p.jarakM,
      })),
      lokasi,
      jamPulang,
      hariIni: hariIni.map((a) => ({
        id: a.id,
        jam: a.scanDate,
        jenis: a.scanType,
        lewat: a.machineName === "hp" ? "hp" : a.machineName === "tim" ? "tim" : "mesin",
      })),
    },
  });
});
