import { NextResponse } from "next/server";
import { denyIfNotAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { QUOTATION_STATUSES, QUOTATION_STATUS_TEXT, type QuotationStatus } from "@/lib/crm/constants";
import { quotationInputSchema, quotationTotal } from "@/lib/crm/schema";
import { dateOnly, isNotFound, jsonError, parseId, readBody } from "@/lib/crm/server";
import { logActivity } from "@/lib/audit";

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;
  const id = parseId((await params).id);
  if (!id) return jsonError("Penawaran tidak ditemukan", 404);
  const body = await readBody(request, quotationInputSchema);
  if ("error" in body) return body.error;
  const d = body.data;
  try {
    const before = await prisma.quotation.findUnique({ where: { id }, select: { status: true, total: true } });
    const total = quotationTotal(d.items, d.shipping);
    const q = await prisma.quotation.update({
      where: { id },
      data: {
        leadId: d.leadId,
        title: d.title,
        status: d.status,
        currency: d.currency,
        items: d.items,
        shipping: d.shipping,
        total,
        validUntil: dateOnly(d.validUntil),
        notes: d.notes,
        lostReason: d.lostReason,
      },
    });
    const changes: string[] = [];
    if (before && before.status !== q.status)
      changes.push(`status ${QUOTATION_STATUS_TEXT[before.status as QuotationStatus] ?? before.status} → ${QUOTATION_STATUS_TEXT[d.status]}`);
    if (before && before.total.toNumber() !== total) changes.push(`nilai ${before.total.toNumber()} → ${total} ${q.currency}`);
    await logActivity({
      action: "update",
      entity: "quotation",
      entityId: id,
      summary: `Mengubah penawaran ${q.number}${changes.length ? ` (${changes.join(", ")})` : ""}`,
    });
    return NextResponse.json({ id });
  } catch (error) {
    if (isNotFound(error)) return jsonError("Penawaran tidak ditemukan", 404);
    console.error("Failed to update quotation:", error);
    return jsonError("Gagal menyimpan penawaran", 500);
  }
}

/** Quick status change from the pipeline board. Body: { status }. */
export async function PATCH(request: Request, { params }: Params) {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;
  const id = parseId((await params).id);
  if (!id) return jsonError("Penawaran tidak ditemukan", 404);
  const status = (await request.json().catch(() => ({})))?.status;
  if (!(QUOTATION_STATUSES as readonly string[]).includes(status)) return jsonError("Status tidak valid");
  try {
    const q = await prisma.quotation.update({ where: { id }, data: { status } });
    await logActivity({
      action: "status",
      entity: "quotation",
      entityId: id,
      summary: `Penawaran ${q.number} → ${QUOTATION_STATUS_TEXT[status as QuotationStatus]}`,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isNotFound(error)) return jsonError("Penawaran tidak ditemukan", 404);
    return jsonError("Gagal mengubah status", 500);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;
  const id = parseId((await params).id);
  if (!id) return jsonError("Penawaran tidak ditemukan", 404);
  try {
    const q = await prisma.quotation.delete({ where: { id } });
    await logActivity({ action: "delete", entity: "quotation", entityId: id, summary: `Menghapus penawaran ${q.number}` });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isNotFound(error)) return jsonError("Penawaran tidak ditemukan", 404);
    return jsonError("Gagal menghapus penawaran", 500);
  }
}
