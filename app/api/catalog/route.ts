import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { catalogRequestSchema } from "@/lib/crm/schema";
import { upsertLeadFromEnquiry } from "@/lib/crm/server";

export const runtime = "nodejs";

/**
 * Public: a visitor asks for a catalogue. Stores the request, files the
 * visitor under Leads and returns the download link.
 */
export async function POST(request: Request) {
  const parsed = catalogRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data" }, { status: 400 });
  }
  const d = parsed.data;
  const catalog = await prisma.catalogFile
    .findFirst({ where: { id: d.catalogId, published: true }, select: { id: true, title: true, fileUrl: true } })
    .catch(() => null);
  if (!catalog) return NextResponse.json({ error: "Catalogue not found" }, { status: 404 });
  // Honeypot tripped: answer like a success, store nothing.
  if (d.website) return NextResponse.json({ url: catalog.fileUrl });

  try {
    const leadId = await upsertLeadFromEnquiry({
      name: d.name,
      email: d.email,
      phone: d.phone,
      country: d.country,
      source: "catalog",
      note: `Mengunduh katalog "${catalog.title}"`,
    });
    await prisma.$transaction([
      prisma.catalogDownload.create({
        data: { catalogId: catalog.id, leadId, name: d.name, email: d.email, phone: d.phone, country: d.country },
      }),
      prisma.catalogFile.update({ where: { id: catalog.id }, data: { downloads: { increment: 1 } } }),
    ]);
  } catch (error) {
    // The visitor still gets the file; the lead capture is best effort.
    console.error("Failed to record catalogue request:", error);
  }
  return NextResponse.json({ url: catalog.fileUrl });
}
