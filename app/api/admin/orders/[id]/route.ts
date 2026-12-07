import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import type { Prisma } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ORDER_STATUS_TEXT, type OrderStatus } from "@/lib/crm/constants";
import { orderInputSchema } from "@/lib/crm/schema";
import { readHistory } from "@/lib/crm/orders";
import { dateOnly, isNotFound, jsonError, parseId, readBody } from "@/lib/crm/server";
import { logActivity } from "@/lib/audit";

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session) return jsonError("Unauthorized", 401);
  const id = parseId((await params).id);
  if (!id) return jsonError("Pesanan tidak ditemukan", 404);
  const body = await readBody(request, orderInputSchema);
  if ("error" in body) return body.error;
  const d = body.data;
  try {
    const before = await prisma.order.findUnique({ where: { id }, select: { status: true, history: true, trackingNumber: true } });
    if (!before) return jsonError("Pesanan tidak ditemukan", 404);
    const history = readHistory(before.history);
    const statusChanged = before.status !== d.status;
    if (statusChanged) {
      history.push({ status: d.status, at: new Date().toISOString(), by: session.user?.name ?? session.user?.email ?? null });
    }
    const order = await prisma.order.update({
      where: { id },
      data: {
        leadId: d.leadId,
        invoiceId: d.invoiceId,
        title: d.title,
        status: d.status,
        courier: d.courier,
        trackingNumber: d.trackingNumber,
        shippingDocUrl: d.shippingDocUrl,
        targetDate: dateOnly(d.targetDate),
        notes: d.notes,
        history: history as unknown as Prisma.InputJsonValue,
      },
    });
    const changes: string[] = [];
    if (statusChanged)
      changes.push(`${ORDER_STATUS_TEXT[before.status as OrderStatus] ?? before.status} → ${ORDER_STATUS_TEXT[d.status]}`);
    if ((before.trackingNumber ?? null) !== d.trackingNumber && d.trackingNumber) changes.push(`resi ${d.trackingNumber}`);
    await logActivity({
      action: statusChanged ? "status" : "update",
      entity: "order",
      entityId: id,
      summary: `Pesanan ${order.number}${changes.length ? `: ${changes.join(", ")}` : " diubah"}`,
    });
    return NextResponse.json({ id });
  } catch (error) {
    if (isNotFound(error)) return jsonError("Pesanan tidak ditemukan", 404);
    console.error("Failed to update order:", error);
    return jsonError("Gagal menyimpan pesanan", 500);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session) return jsonError("Unauthorized", 401);
  const id = parseId((await params).id);
  if (!id) return jsonError("Pesanan tidak ditemukan", 404);
  try {
    const o = await prisma.order.delete({ where: { id } });
    await logActivity({ action: "delete", entity: "order", entityId: id, summary: `Menghapus pesanan ${o.number}` });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isNotFound(error)) return jsonError("Pesanan tidak ditemukan", 404);
    return jsonError("Gagal menghapus pesanan", 500);
  }
}
