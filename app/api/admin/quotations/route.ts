import { NextResponse } from "next/server";
import { denyIfNotAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { quotationInputSchema, quotationTotal } from "@/lib/crm/schema";
import { dateOnly, jsonError, nextDocNumber, readBody } from "@/lib/crm/server";
import { logActivity } from "@/lib/audit";

export async function POST(request: Request) {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;
  const body = await readBody(request, quotationInputSchema);
  if ("error" in body) return body.error;
  const d = body.data;
  try {
    const q = await prisma.$transaction(async (tx) => {
      const number = await nextDocNumber(tx, "QUO", async (n) => !!(await tx.quotation.findUnique({ where: { number: n } })));
      return tx.quotation.create({
        data: {
          number,
          leadId: d.leadId,
          title: d.title,
          status: d.status,
          currency: d.currency,
          items: d.items,
          shipping: d.shipping,
          total: quotationTotal(d.items, d.shipping),
          validUntil: dateOnly(d.validUntil),
          notes: d.notes,
          lostReason: d.lostReason,
        },
      });
    });
    await logActivity({ action: "create", entity: "quotation", entityId: q.id, summary: `Penawaran ${q.number}: ${q.title}` });
    return NextResponse.json({ id: q.id, number: q.number }, { status: 201 });
  } catch (error) {
    console.error("Failed to create quotation:", error);
    return jsonError("Gagal menyimpan penawaran", 500);
  }
}
