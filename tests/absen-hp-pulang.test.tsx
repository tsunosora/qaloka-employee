// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Suspense } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pulangAwal } from "@/components/absen/peramban";
import { jamPulangTerjadwal } from "@/lib/services/absen-hp/pulang";
import { DEFAULT_SHIFT_CONFIG } from "@/lib/services/attendance/shift";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/lib/fetcher", () => ({ api }));
import AbsenPage from "@/app/(public)/absen/[token]/page";

const jam = (h: number, m = 0) => new Date(2026, 11, 21, h, m);

describe("jam pulang terjadwal — aturan yang sama dengan laporan", () => {
  const dasar = { jamMagang: null, jamBebas: false, shiftConfig: DEFAULT_SHIFT_CONFIG };
  it("shift pagi → akhir shift pagi; siang → jam tutup", () => {
    expect(jamPulangTerjadwal({ ...dasar, masuk: jam(7, 55) })).toBe("16:00");
    expect(jamPulangTerjadwal({ ...dasar, masuk: jam(12, 55) })).toBe("21:00");
  });
  it("jam magang menang; jam bebas = masuk + 8 jam", () => {
    const jamMagang = { jamMasuk: "09:00", jamPulang: "17:00", toleransiMenit: 15 };
    expect(jamPulangTerjadwal({ ...dasar, jamMagang, jamBebas: true, masuk: jam(9) })).toBe("17:00");
    expect(jamPulangTerjadwal({ ...dasar, jamBebas: true, masuk: jam(9, 30) })).toBe("17:30");
  });
  it("pulangAwal: sebelum jadwal saja; tanpa jadwal tidak bertanya", () => {
    expect(pulangAwal("16:00", jam(10, 21))).toBe(true);
    expect(pulangAwal("16:00", jam(16))).toBe(false);
    expect(pulangAwal(null, jam(10))).toBe(false);
  });
});

describe("halaman absen — pulang lebih awal harus dikonfirmasi", () => {
  let bukaKamera: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    bukaKamera = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: {} });
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  async function buka(jamPulang: string) {
    api.mockResolvedValue({
      authenticated: true,
      employee: { fullName: "Uji" },
      absen: { aktif: true, tim: false, bolehLuar: false, pengajuan: [], lokasi: [], jamPulang, hariIni: [{ id: 1, jam: jam(7, 55), jenis: "in", lewat: "hp" }] },
    });
    const params = Promise.resolve({ token: "t" });
    let hasil!: ReturnType<typeof render>;
    await act(async () => {
      hasil = render(<Suspense><AbsenPage params={params} /></Suspense>);
    });
    fireEvent.click(screen.getByRole("button", { name: "Absen Pulang" }));
    return hasil;
  }

  // Jam "23:59" = selalu lebih awal dari jadwal; "00:00" = tidak pernah.
  it("sebelum jadwal: kamera belum terbuka; Batal menutup, Ya membukanya", async () => {
    await buka("23:59");
    expect(bukaKamera).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog").textContent).toContain("23.59");
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Absen Pulang" }));
    fireEvent.click(screen.getByRole("button", { name: "Ya, pulang sekarang" }));
    expect(bukaKamera).toHaveBeenCalledTimes(1);
  });

  it("sesudah jadwal: langsung ke kamera", async () => {
    await buka("00:00");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(bukaKamera).toHaveBeenCalledTimes(1);
  });

  it("kamera di halaman: ajakannya tombol Ambil foto, bukan galat HEIC", async () => {
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: () => new Promise(() => {}) } });
    const { container } = await buka("00:00");
    const heif = new File([new Uint8Array([0, 0, 0, 24, ...Buffer.from("ftypheic")])], "f.jpg", { type: "image/jpeg" });
    URL.createObjectURL = () => "blob:x";
    URL.revokeObjectURL = () => {};
    await act(async () => {
      fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [heif] } });
    });
    expect(await screen.findByText(/Tekan tombol “Ambil foto”/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ambil foto" })).toBeTruthy();
    expect(screen.queryByText(/HEIC/)).toBeNull();
  });
});
