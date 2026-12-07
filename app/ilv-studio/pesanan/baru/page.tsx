import { requireAdminPage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { loadOrderInvoices } from "@/lib/crm/order-pages";
import OrderForm from "@/components/admin/crm/OrderForm";
import { PageHeader } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

export default async function NewOrderPage({ searchParams }: { searchParams: Promise<{ invoice?: string }> }) {
  await requireAdminPage();
  const invoiceId = Number((await searchParams).invoice);
  const invoice =
    Number.isInteger(invoiceId) && invoiceId > 0
      ? await prisma.invoice
          .findUnique({
            where: { id: invoiceId },
            select: {
              id: true,
              number: true,
              customerName: true,
              items: { orderBy: { position: "asc" }, take: 3, select: { name: true, quantity: true } },
              lead: { select: { id: true, name: true, company: true, timezone: true } },
            },
          })
          .catch(() => null)
      : null;
  const invoices = await loadOrderInvoices(invoice?.id);
  const title = invoice
    ? `${invoice.items.map((i) => `${i.quantity.toNumber()}× ${i.name}`).join(", ")} – ${invoice.customerName}`.slice(0, 200)
    : "";

  return (
    <div className="admin-rise space-y-6 max-w-4xl">
      <PageHeader title="Pesanan baru" back={{ href: "/ilv-studio/pesanan", label: "Pesanan" }} />
      <OrderForm
        invoices={invoices}
        initial={{
          lead: invoice?.lead ?? null,
          invoiceId: invoice?.id ?? null,
          title,
          status: "dp",
          courier: "",
          trackingNumber: "",
          shippingDocUrl: "",
          targetDate: "",
          notes: "",
        }}
      />
    </div>
  );
}
