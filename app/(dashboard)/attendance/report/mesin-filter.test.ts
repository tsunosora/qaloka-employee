import { describe, expect, it } from "vitest";
import { TANPA_MESIN, cocokCari, hitungPerMesin, saringMesin, susunTab } from "./mesin-filter";

const items = [
  { machineId: 8 },
  { machineId: 8 },
  { machineId: 3 },
  { machineId: null },
];

describe("mesin-filter", () => {
  it("menghitung scan per mesin dan tanpa mesin", () => {
    const c = hitungPerMesin(items);
    expect(c.get("8")).toBe(2);
    expect(c.get("3")).toBe(1);
    expect(c.get(TANPA_MESIN)).toBe(1);
  });

  it("menyaring per mesin, tanpa mesin, dan semua", () => {
    expect(saringMesin(items, "")).toHaveLength(4);
    expect(saringMesin(items, "8")).toHaveLength(2);
    expect(saringMesin(items, TANPA_MESIN)).toEqual([{ machineId: null }]);
  });

  it("menyusun tab: Semua, mesin, lalu Tanpa mesin hanya bila ada", () => {
    const mesin = [{ id: 8, name: "Voliko Sport" }, { id: 3, name: "Pusat" }];
    const tabs = susunTab(mesin, hitungPerMesin(items));
    expect(tabs.map((t) => [t.label, t.count])).toEqual([
      ["Semua", 4], ["Voliko Sport", 2], ["Pusat", 1], ["Tanpa mesin", 1],
    ]);
    expect(susunTab(mesin, hitungPerMesin([{ machineId: 8 }])).some((t) => t.value === TANPA_MESIN)).toBe(false);
  });

  it("cocokCari tanpa peduli huruf besar dan abaikan bidang kosong", () => {
    expect(cocokCari("ani", "Ani Lestari", null)).toBe(true);
    expect(cocokCari("zzz", "Ani", undefined)).toBe(false);
    expect(cocokCari("  ", "Ani")).toBe(true);
  });
});
