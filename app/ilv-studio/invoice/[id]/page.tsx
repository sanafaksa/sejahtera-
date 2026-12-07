import Link from "next/link";
import { notFound } from "next/navigation";
import { Package, User, Handshake } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/admin-auth";
import { getSetting } from "@/lib/settings";
import { clockSettingsSchema, DEFAULT_CLOCK_SETTINGS } from "@/lib/clock";
import { getInvoiceSettings, toView } from "@/lib/invoice/server";
import { loadCatalog } from "@/lib/invoice/catalog";
import InvoiceForm from "@/components/admin/invoice/InvoiceForm";

export const dynamic = "force-dynamic";

export default async function EditInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [invoice, settings, products, clock] = await Promise.all([
    prisma.invoice.findUnique({
      where: { id },
      include: {
        items: true,
        lead: { select: { id: true, name: true } },
        quotation: { select: { id: true, number: true } },
        orders: { select: { id: true, number: true }, orderBy: { id: "asc" } },
      },
    }),
    getInvoiceSettings(),
    loadCatalog(),
    getSetting("clock", clockSettingsSchema, DEFAULT_CLOCK_SETTINGS),
  ]);
  if (!invoice) notFound();

  const chip =
    "inline-flex items-center gap-1.5 rounded-full bg-white/70 hover:bg-white px-3 py-1.5 text-xs font-medium text-stone-700";
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {invoice.lead && (
          <Link href={`/ilv-studio/leads/${invoice.lead.id}`} className={chip}>
            <User className="w-3.5 h-3.5" /> {invoice.lead.name}
          </Link>
        )}
        {invoice.quotation && (
          <Link href={`/ilv-studio/penawaran/${invoice.quotation.id}`} className={chip}>
            <Handshake className="w-3.5 h-3.5" /> {invoice.quotation.number}
          </Link>
        )}
        {invoice.orders.map((o) => (
          <Link key={o.id} href={`/ilv-studio/pesanan/${o.id}`} className={chip}>
            <Package className="w-3.5 h-3.5" /> {o.number}
          </Link>
        ))}
        {invoice.orders.length === 0 && invoice.status !== "draft" && invoice.status !== "cancelled" && (
          <Link href={`/ilv-studio/pesanan/baru?invoice=${invoice.id}`} className={`${chip} text-[#9e5b24]`}>
            <Package className="w-3.5 h-3.5" /> Buat pesanan dari invoice ini
          </Link>
        )}
      </div>
    <InvoiceForm
      key={invoice.updatedAt.toISOString()}
      initial={toView(invoice)}
      settings={settings}
      products={products}
      nextNumber={invoice.number}
      showBuyerTime={clock.showBuyerTimeOnInvoice}
    />
    </>
  );
}
