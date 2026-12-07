import { NextResponse } from "next/server";
import { denyIfNotAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { leadInputSchema } from "@/lib/crm/schema";
import { jsonError, readBody } from "@/lib/crm/server";
import { logActivity } from "@/lib/audit";

/** Contact picker: ?q= searches name, company, email and phone. */
export async function GET(request: Request) {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;
  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  const leads = await prisma.lead.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { company: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { updatedAt: "desc" },
    take: 30,
    select: { id: true, name: true, company: true, email: true, phone: true, country: true, timezone: true },
  });
  return NextResponse.json({ leads });
}

export async function POST(request: Request) {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;
  const body = await readBody(request, leadInputSchema);
  if ("error" in body) return body.error;
  try {
    const lead = await prisma.lead.create({ data: body.data });
    await logActivity({ action: "create", entity: "lead", entityId: lead.id, summary: `Kontak baru: ${lead.name}` });
    return NextResponse.json({ id: lead.id }, { status: 201 });
  } catch (error) {
    console.error("Failed to create lead:", error);
    return jsonError("Gagal menyimpan kontak", 500);
  }
}
