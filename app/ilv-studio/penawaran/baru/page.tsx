import { requireAdminPage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { loadCatalog } from "@/lib/invoice/catalog";
import { getInvoiceSettings } from "@/lib/invoice/server";
import { addDays } from "@/lib/timezones";
import { todayIso } from "@/lib/invoice/server";
import QuotationForm from "@/components/admin/crm/QuotationForm";
import { PageHeader } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

export default async function NewQuotationPage({ searchParams }: { searchParams: Promise<{ lead?: string }> }) {
  await requireAdminPage();
  const leadId = Number((await searchParams).lead);
  const [products, settings, lead] = await Promise.all([
    loadCatalog(),
    getInvoiceSettings(),
    Number.isInteger(leadId) && leadId > 0
      ? prisma.lead.findUnique({ where: { id: leadId }, select: { id: true, name: true, company: true, timezone: true } }).catch(() => null)
      : null,
  ]);
  return (
    <div className="admin-rise space-y-6 max-w-7xl">
      <PageHeader title="Penawaran baru" back={{ href: "/ilv-studio/penawaran", label: "Penawaran" }} />
      <QuotationForm
        products={products}
        initial={{
          lead,
          title: "",
          status: "new",
          currency: settings.defaultCurrency,
          items: [{ productId: null, name: "", description: null, quantity: 1, unitPrice: 0 }],
          shipping: 0,
          validUntil: addDays(todayIso(), 30),
          notes: "",
          lostReason: "",
        }}
      />
    </div>
  );
}
