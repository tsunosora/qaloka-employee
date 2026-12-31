import { beforeEach, describe, expect, it, vi } from "vitest";
import { statusHariIni } from "@/components/absen/peramban";
import { gabungAlasan, pecahAlasan, statusArea } from "@/lib/services/absen-hp/geo";
import { putusPengajuanSchema } from "@/lib/services/absen-hp/skema";

const tx = vi.hoisted(() => ({
  absenHpBukti: { findUnique: vi.fn(), updateMany: vi.fn(), update: vi.fn() },
  attendance: { create: vi.fn() },
  absenLokasi: { create: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: (f: (t: typeof tx) => unknown) => f(tx) } }));
vi.mock("@/lib/services/fingerspot/sync", () => ({ relabelDeviceScans: vi.fn() }));
vi.mock("@/lib/services/attendance/recompute", () => ({ recomputeStoredStatus: vi.fn() }));
import { setujuiPengajuanLuar } from "@/lib/services/absen-hp/simpan";

const TOKO = { id: 1, nama: "Toko", lat: -6.2, lng: 106.8, radiusM: 100 };

describe("status area di peta — aturan yang sama dengan server (lokasi terdekat)", () => {
  it("di dalam dan di luar radius", () => {
    expect(statusArea([TOKO], TOKO.lat, TOKO.lng)).toMatchObject({ dalam: true, jarakM: 0 });
    const luar = statusArea([TOKO], TOKO.lat + 0.003, TOKO.lng)!;
    expect(luar.dalam).toBe(false);
    expect(luar.jarakM).toBeGreaterThan(300);
    expect(luar.lokasi.nama).toBe("Toko");
  });
  it("tanpa lokasi → null", () => expect(statusArea([], 0, 0)).toBeNull());
});

describe("status absen hari ini — label tombol", () => {
  const jam = new Date().toISOString();
  it("belum → Masuk; sudah masuk → Pulang; sudah pulang → Masuk lagi", () => {
    expect(statusHariIni([]).tombol).toBe("Absen Masuk");
    expect(statusHariIni([{ jam }]).tombol).toBe("Absen Pulang");
    expect(statusHariIni([{ jam }, { jam }])).toMatchObject({ tombol: "Absen Masuk", teks: expect.stringContaining("Sudah absen pulang") });
  });
});

describe("pengajuan menunggu ikut dihitung", () => {
  const jam = new Date().toISOString();
  it("pengajuan hari ini → tombol berikutnya Pulang; yang ditolak diabaikan", () => {
    expect(statusHariIni([], [{ jam, status: "menunggu" }])).toMatchObject({ tombol: "Absen Pulang", menunggu: true, teks: expect.stringContaining("menunggu persetujuan") });
    expect(statusHariIni([], [{ jam, status: "ditolak" }]).tombol).toBe("Absen Masuk");
  });
});

describe("nama tempat disimpan di dalam alasan (tanpa kolom baru)", () => {
  it("bolak-balik", () => {
    expect(pecahAlasan(gabungAlasan("Rumah Pak Budi", "pasang kanopi"))).toEqual({ tempat: "Rumah Pak Budi", alasan: "pasang kanopi" });
  });
  it("kurung siku di nama tidak merusak; pengajuan lama tetap utuh", () => {
    expect(pecahAlasan(gabungAlasan("Ruko [A]", "antar barang")).tempat).toBe("Ruko (A)");
    expect(pecahAlasan("dinas luar")).toEqual({ tempat: null, alasan: "dinas luar" });
  });
});

describe("setujui + simpan sebagai lokasi kerja tetap", () => {
  const createdAt = new Date(2026, 11, 30, 8, 0);
  beforeEach(() => {
    vi.clearAllMocks();
    tx.absenHpBukti.findUnique.mockResolvedValue({ employeeId: 7, createdAt, lat: -6.3, lng: 106.9 });
    tx.absenHpBukti.updateMany.mockResolvedValue({ count: 1 });
    tx.attendance.create.mockResolvedValue({ id: 5 });
  });

  it("skema: nama & radius divalidasi", () => {
    expect(putusPengajuanSchema.safeParse({ aksi: "setujui", simpanLokasi: { nama: "Proyek", radiusM: 100 } }).success).toBe(true);
    expect(putusPengajuanSchema.safeParse({ aksi: "setujui", simpanLokasi: { nama: "", radiusM: 100 } }).success).toBe(false);
    expect(putusPengajuanSchema.safeParse({ aksi: "setujui", simpanLokasi: { nama: "P", radiusM: 5 } }).success).toBe(false);
  });

  it("titik lokasi baru diambil dari bukti di server", async () => {
    await setujuiPengajuanLuar(3, 1, null, { nama: "Proyek", radiusM: 150 });
    expect(tx.absenLokasi.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ nama: "Proyek", radiusM: 150, lat: -6.3, lng: 106.9 }),
    });
  });

  it("tanpa pilihan itu, atau sudah diputus orang lain → tidak ada lokasi baru", async () => {
    await setujuiPengajuanLuar(3, 1, null);
    tx.absenHpBukti.updateMany.mockResolvedValue({ count: 0 });
    expect(await setujuiPengajuanLuar(3, 1, null, { nama: "Proyek", radiusM: 150 })).toBeNull();
    expect(tx.absenLokasi.create).not.toHaveBeenCalled();
  });
});
