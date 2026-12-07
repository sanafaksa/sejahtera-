import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { followUpInputSchema } from "@/lib/crm/schema";
import { jsonError, readBody } from "@/lib/crm/server";
import { logActivity } from "@/lib/audit";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return jsonError("Unauthorized", 401);
  const body = await readBody(request, followUpInputSchema);
  if ("error" in body) return body.error;
  try {
    const f = await prisma.followUp.create({
      data: {
        leadId: body.data.leadId,
        dueAt: new Date(body.data.dueAt),
        note: body.data.note,
        createdBy: session.user?.name ?? session.user?.email ?? null,
      },
      include: { lead: { select: { name: true } } },
    });
    await logActivity({ action: "create", entity: "followup", entityId: f.id, summary: `Jadwal follow-up ${f.lead.name}` });
    return NextResponse.json({ id: f.id }, { status: 201 });
  } catch (error) {
    console.error("Failed to create follow-up:", error);
    return jsonError("Gagal menyimpan follow-up", 500);
  }
}
