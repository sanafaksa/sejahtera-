import { NextResponse } from "next/server";
import { denyIfNotAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { leadInputSchema } from "@/lib/crm/schema";
import { isNotFound, jsonError, parseId, readBody } from "@/lib/crm/server";
import { logActivity } from "@/lib/audit";

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;
  const id = parseId((await params).id);
  if (!id) return jsonError("Kontak tidak ditemukan", 404);
  const body = await readBody(request, leadInputSchema);
  if ("error" in body) return body.error;
  try {
    const before = await prisma.lead.findUnique({ where: { id }, select: { label: true } });
    const lead = await prisma.lead.update({ where: { id }, data: body.data });
    const labelNote = before && before.label !== lead.label ? ` (label ${before.label} → ${lead.label})` : "";
    await logActivity({ action: "update", entity: "lead", entityId: id, summary: `Mengubah kontak ${lead.name}${labelNote}` });
    return NextResponse.json({ id });
  } catch (error) {
    if (isNotFound(error)) return jsonError("Kontak tidak ditemukan", 404);
    console.error("Failed to update lead:", error);
    return jsonError("Gagal menyimpan kontak", 500);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;
  const id = parseId((await params).id);
  if (!id) return jsonError("Kontak tidak ditemukan", 404);
  try {
    const lead = await prisma.lead.delete({ where: { id } });
    await logActivity({ action: "delete", entity: "lead", entityId: id, summary: `Menghapus kontak ${lead.name}` });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isNotFound(error)) return jsonError("Kontak tidak ditemukan", 404);
    console.error("Failed to delete lead:", error);
    return jsonError("Gagal menghapus kontak", 500);
  }
}
