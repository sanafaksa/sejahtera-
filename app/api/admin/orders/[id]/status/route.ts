import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import type { Prisma } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ORDER_STATUSES, ORDER_STATUS_TEXT, type OrderStatus } from "@/lib/crm/constants";
import { readHistory } from "@/lib/crm/orders";
import { jsonError, parseId } from "@/lib/crm/server";
import { logActivity } from "@/lib/audit";

/** Quick status change from the order list. Body: { status }. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return jsonError("Unauthorized", 401);
  const id = parseId((await params).id);
  if (!id) return jsonError("Pesanan tidak ditemukan", 404);
  const status = (await request.json().catch(() => ({})))?.status as OrderStatus;
  if (!(ORDER_STATUSES as readonly string[]).includes(status)) return jsonError("Status tidak valid");

  const order = await prisma.order.findUnique({ where: { id }, select: { number: true, status: true, history: true } });
  if (!order) return jsonError("Pesanan tidak ditemukan", 404);
  if (order.status === status) return NextResponse.json({ ok: true });
  const history = readHistory(order.history);
  history.push({ status, at: new Date().toISOString(), by: session.user?.name ?? session.user?.email ?? null });
  await prisma.order.update({ where: { id }, data: { status, history: history as unknown as Prisma.InputJsonValue } });
  await logActivity({
    action: "status",
    entity: "order",
    entityId: id,
    summary: `Pesanan ${order.number}: ${ORDER_STATUS_TEXT[order.status as OrderStatus] ?? order.status} → ${ORDER_STATUS_TEXT[status]}`,
  });
  return NextResponse.json({ ok: true });
}
