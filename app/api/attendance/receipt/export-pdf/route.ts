import { prisma } from "@/lib/prisma";
import { requireSession, route, notFound, badRequest } from "@/lib/http";
import { buildEmployeeReceipt, buildAllReceipts } from "@/lib/services/attendance/receipt-source";
import { buildReceiptPdf } from "@/lib/services/export/receipt-pdf";
import { bacaMesin } from "@/lib/services/attendance/receipt-mesin";
import { resolveReceiptPeriod, periodFileTag } from "@/lib/services/attendance/period";
import type { ReceiptData } from "@/lib/services/attendance/receipt";

export const GET = route(async (req: Request) => {
  await requireSession();
  const sp = new URL(req.url).searchParams;
  const period = resolveReceiptPeriod(sp);
  const employeeId = sp.get("employee_id");
  const departmentId = sp.get("department_id");
  const mesin = bacaMesin(sp.get("mesin"));
  if (mesin === null) return badRequest({ message: "Pilihan mesin tidak dikenal" });

  const receipts: ReceiptData[] = employeeId
    ? ([await buildEmployeeReceipt(prisma, Number(employeeId), period)].filter(Boolean) as ReceiptData[])
    : await buildAllReceipts(prisma, period, departmentId ? Number(departmentId) : null, mesin);
  if (receipts.length === 0) return notFound("Tidak ada data");

  const generatedAt = new Date().toISOString().slice(0, 16).replace("T", " ");
  const buffer = await buildReceiptPdf(receipts, generatedAt);
  const tag = periodFileTag(period);
  const name = employeeId ? `struk-${employeeId}-${tag}` : `struk-massal-${tag}`;
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}.pdf"`,
    },
  });
});
