import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { orderInputSchema } from "@/lib/crm/schema";
import { dateOnly, jsonError, nextDocNumber, readBody } from "@/lib/crm/server";
import { logActivity } from "@/lib/audit";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return jsonError("Unauthorized", 401);
  const body = await readBody(request, orderInputSchema);
  if ("error" in body) return body.error;
  const d = body.data;
  try {
    // Take the contact from the invoice when none was picked.
    let leadId = d.leadId;
    if (!leadId && d.invoiceId) {
      leadId = (await prisma.invoice.findUnique({ where: { id: d.invoiceId }, select: { leadId: true } }))?.leadId ?? null;
    }
    const by = session.user?.name ?? session.user?.email ?? null;
    const order = await prisma.$transaction(async (tx) => {
      const number = await nextDocNumber(tx, "ORD", async (n) => !!(await tx.order.findUnique({ where: { number: n } })));
      return tx.order.create({
        data: {
          number,
          leadId,
          invoiceId: d.invoiceId,
          title: d.title,
          status: d.status,
          courier: d.courier,
          trackingNumber: d.trackingNumber,
          shippingDocUrl: d.shippingDocUrl,
          targetDate: dateOnly(d.targetDate),
          notes: d.notes,
          history: [{ status: d.status, at: new Date().toISOString(), by }],
        },
      });
    });
    await logActivity({ action: "create", entity: "order", entityId: order.id, summary: `Pesanan ${order.number}: ${order.title}` });
    return NextResponse.json({ id: order.id, number: order.number }, { status: 201 });
  } catch (error) {
    console.error("Failed to create order:", error);
    return jsonError("Gagal menyimpan pesanan", 500);
  }
}
