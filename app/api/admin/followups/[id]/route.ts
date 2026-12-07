import { NextResponse } from "next/server";
import { z } from "zod";
import { denyIfNotAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { isNotFound, jsonError, parseId, readBody } from "@/lib/crm/server";
import { logActivity } from "@/lib/audit";

type Params = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  done: z.boolean().optional(),
  dueAt: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), "Waktu tidak valid")
    .optional(),
  note: z.string().trim().min(1).max(2000).optional(),
});

/** Mark done / undone, reschedule or edit the note. */
export async function PATCH(request: Request, { params }: Params) {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;
  const id = parseId((await params).id);
  if (!id) return jsonError("Follow-up tidak ditemukan", 404);
  const body = await readBody(request, patchSchema);
  if ("error" in body) return body.error;
  const d = body.data;
  try {
    const f = await prisma.followUp.update({
      where: { id },
      data: {
        ...(d.done !== undefined ? { done: d.done, doneAt: d.done ? new Date() : null } : {}),
        ...(d.dueAt ? { dueAt: new Date(d.dueAt) } : {}),
        ...(d.note ? { note: d.note } : {}),
      },
      include: { lead: { select: { name: true } } },
    });
    const what = d.done === true ? "Selesai" : d.done === false ? "Dibuka lagi" : d.dueAt ? "Dijadwalkan ulang" : "Diubah";
    await logActivity({ action: "update", entity: "followup", entityId: id, summary: `${what}: follow-up ${f.lead.name}` });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isNotFound(error)) return jsonError("Follow-up tidak ditemukan", 404);
    return jsonError("Gagal menyimpan follow-up", 500);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;
  const id = parseId((await params).id);
  if (!id) return jsonError("Follow-up tidak ditemukan", 404);
  try {
    const f = await prisma.followUp.delete({ where: { id }, include: { lead: { select: { name: true } } } });
    await logActivity({ action: "delete", entity: "followup", entityId: id, summary: `Menghapus follow-up ${f.lead.name}` });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isNotFound(error)) return jsonError("Follow-up tidak ditemukan", 404);
    return jsonError("Gagal menghapus follow-up", 500);
  }
}
