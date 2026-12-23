import { describe, expect, it } from "vitest";
import { kelompokkanPerMesin, cocokCari, KUNCI_TANPA_MESIN, type MesinRingkas } from "@/lib/mesin-grup";

const mesin: MesinRingkas[] = [
  { id: 1, name: "Toko A", online: true },
  { id: 2, name: "Toko B", online: false },
  { id: 3, name: "Gudang", online: true },
];
const karyawan = [
  { id: 10, fullName: "Ani", employeeCode: "E-010" },
  { id: 11, fullName: "Budi", employeeCode: "E-011" },
  { id: 12, fullName: "Citra", employeeCode: "E-012" },
];

describe("kelompokkanPerMesin", () => {
  it("mengelompokkan karyawan lewat pendaftaran mesin", () => {
    const g = kelompokkanPerMesin(karyawan, mesin, { 1: [10, 11], 2: [11] });
    expect(g.find((x) => x.mesin?.id === 1)!.karyawan.map((k) => k.id)).toEqual([10, 11]);
    expect(g.find((x) => x.mesin?.id === 2)!.karyawan.map((k) => k.id)).toEqual([11]);
  });

  it("karyawan di dua mesin muncul di kedua kelompok", () => {
    const g = kelompokkanPerMesin(karyawan, mesin, { 1: [11], 2: [11] });
    expect(g[0].karyawan).toHaveLength(1);
    expect(g[1].karyawan).toHaveLength(1);
  });

  it("karyawan tanpa pendaftaran masuk kelompok 'Tanpa mesin'", () => {
    const g = kelompokkanPerMesin(karyawan, mesin, { 1: [10] });
    const tanpa = g.find((x) => x.kunci === KUNCI_TANPA_MESIN)!;
    expect(tanpa.mesin).toBeNull();
    expect(tanpa.karyawan.map((k) => k.id)).toEqual([11, 12]);
  });

  it("mesin tanpa karyawan tetap muncul dengan jumlah 0", () => {
    const g = kelompokkanPerMesin(karyawan, mesin, { 1: [10] });
    expect(g.find((x) => x.mesin?.id === 3)!.karyawan).toEqual([]);
  });

  it("kelompok 'Tanpa mesin' selalu terakhir dan tidak muncul bila kosong", () => {
    const g = kelompokkanPerMesin(karyawan, mesin, { 1: [10, 11, 12] });
    expect(g.some((x) => x.kunci === KUNCI_TANPA_MESIN)).toBe(false);
    const h = kelompokkanPerMesin(karyawan, mesin, {});
    expect(h[h.length - 1].kunci).toBe(KUNCI_TANPA_MESIN);
  });

  it("mesin yang gagal dimuat ditandai, dan 'Tanpa mesin' ikut ditandai tidak pasti", () => {
    const g = kelompokkanPerMesin(karyawan, mesin, { 1: [10] }, new Set([2]));
    expect(g.find((x) => x.mesin?.id === 2)!.gagal).toBe(true);
    expect(g.find((x) => x.mesin?.id === 1)!.gagal).toBe(false);
    expect(g.find((x) => x.kunci === KUNCI_TANPA_MESIN)!.gagal).toBe(true);
  });

  it("tanpa kegagalan, kelompok tidak ditandai gagal", () => {
    const g = kelompokkanPerMesin(karyawan, mesin, { 1: [10] });
    expect(g.every((x) => !x.gagal)).toBe(true);
  });

  it("mengabaikan id karyawan yang tidak ada di daftar", () => {
    const g = kelompokkanPerMesin(karyawan, mesin, { 1: [999, 10] });
    expect(g.find((x) => x.mesin?.id === 1)!.karyawan.map((k) => k.id)).toEqual([10]);
  });
});

describe("cocokCari", () => {
  it("cocok nama atau kode tanpa peduli huruf besar", () => {
    expect(cocokCari(karyawan[0], "ani")).toBe(true);
    expect(cocokCari(karyawan[0], "e-010")).toBe(true);
    expect(cocokCari(karyawan[0], "zzz")).toBe(false);
  });
  it("kata kosong cocok semua", () => {
    expect(cocokCari(karyawan[0], "  ")).toBe(true);
  });
});
