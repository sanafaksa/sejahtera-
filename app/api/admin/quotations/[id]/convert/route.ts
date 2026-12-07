import { NextResponse } from "next/server";
import { denyIfNotAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { blankInvoice, createInvoice, getInvoiceSettings } from "@/lib/invoice/server";
import { quotationItemSchema } from "@/lib/crm/schema";
import { jsonError, parseId } from "@/lib/crm/server";
import { logActivity } from "@/lib/audit";

/**
 * Turn a quotation into a draft invoice: customer data comes from the linked
 * contact, line items and shipping from the quotation. Marks it as "Deal".
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;
  const id = parseId((await params).id);
  if (!id) return jsonError("Penawaran tidak ditemukan", 404);

  const q = await prisma.quotation.findUnique({ where: { id }, include: { lead: true } });
  if (!q) return jsonError("Penawaran tidak ditemukan", 404);
  if (q.invoiceId) return NextResponse.json({ invoiceId: q.invoiceId, existing: true });
  if (!q.lead) return jsonError("Hubungkan penawaran ke kontak dulu sebelum dibuat invoice");

  const items = quotationItemSchema.array().safeParse(q.items);
  if (!items.success || items.data.length === 0) return jsonError("Item penawaran tidak valid");

  try {
    const settings = await getInvoiceSettings();
    const base = blankInvoice(settings);
    const lead = q.lead;
    const invoice = await createInvoice({
      ...base,
      status: "draft",
      currency: q.currency,
      customerName: lead.name,
      customerCompany: lead.company,
      customerEmail: lead.email,
      customerPhone: lead.phone,
      customerAddress: lead.address,
      customerCountry: lead.country,
      customerTimezone: lead.timezone,
      shipping: q.shipping.toNumber(),
      notes: [base.notes, q.notes].filter(Boolean).join("\n\n") || null,
      items: items.data.map((it) => ({ ...it, sku: null })),
    });
    await prisma.$transaction([
      prisma.invoice.update({ where: { id: invoice.id }, data: { leadId: lead.id } }),
      prisma.quotation.update({ where: { id }, data: { invoiceId: invoice.id, status: "won" } }),
      prisma.lead.update({
        where: { id: lead.id },
        data: { label: lead.label === "customer" || lead.label === "repeat" ? "repeat" : "customer" },
      }),
    ]);
    await logActivity({
      action: "convert",
      entity: "quotation",
      entityId: id,
      summary: `Penawaran ${q.number} dikonversi jadi invoice ${invoice.number}`,
    });
    return NextResponse.json({ invoiceId: invoice.id, number: invoice.number }, { status: 201 });
  } catch (error) {
    console.error("Failed to convert quotation:", error);
    return jsonError("Gagal membuat invoice", 500);
  }
}
