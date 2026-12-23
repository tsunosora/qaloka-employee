/** Terhubung bila terlihat < 10 menit lalu (sama dengan /api/machines). */
export const ONLINE_MS = 10 * 60 * 1000;
/** Mesin dianggap jarang terhubung bila kontak terakhir > 30 menit lalu (asumsi; belum dikonfirmasi pemilik). */
export const RARE_CONTACT_MS = 30 * 60 * 1000;

export const RARE_HINT = "Mesin ini jarang terhubung; gunakan simpan ulang di mesin.";

export function machineSeenInfo(lastSeenAt: string | null, now: number = Date.now()) {
  if (!lastSeenAt) return { online: false, rare: true, label: "belum pernah" };
  const age = now - new Date(lastSeenAt).getTime();
  return {
    online: age < ONLINE_MS,
    rare: age > RARE_CONTACT_MS,
    label: new Date(lastSeenAt).toLocaleString("id-ID"),
  };
}
