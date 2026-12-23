import { describe, expect, test } from "vitest";
import { machineSeenInfo, RARE_CONTACT_MS } from "./machine-status";

const now = new Date("2026-12-23T10:00:00Z").getTime();
const ago = (ms: number) => new Date(now - ms).toISOString();

describe("machineSeenInfo", () => {
  test("terlihat < 10 menit lalu = online, tanpa petunjuk", () => {
    const r = machineSeenInfo(ago(2 * 60_000), now);
    expect(r.online).toBe(true);
    expect(r.rare).toBe(false);
  });
  test("belum pernah terlihat = offline dan jarang terhubung", () => {
    const r = machineSeenInfo(null, now);
    expect(r.online).toBe(false);
    expect(r.rare).toBe(true);
    expect(r.label).toBe("belum pernah");
  });
  test("lewat batas kontak jarang = rare", () => {
    expect(machineSeenInfo(ago(RARE_CONTACT_MS + 1000), now).rare).toBe(true);
  });
  test("offline tapi masih dalam batas = bukan rare", () => {
    const r = machineSeenInfo(ago(20 * 60_000), now);
    expect(r.online).toBe(false);
    expect(r.rare).toBe(false);
  });
});
