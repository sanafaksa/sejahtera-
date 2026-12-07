import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { loadCatalog } from "@/lib/invoice/catalog";
import { quotationItemSchema } from "@/lib/crm/schema";
import { pick, QUOTATION_STATUSES } from "@/lib/crm/constants";
import { shortDate } from "@/lib/crm/views";
import { ADMIN_TZ } from "@/lib/timezones";
import QuotationForm from "@/components/admin/crm/QuotationForm";
import DeleteButton from "@/components/admin/crm/DeleteButton";
import { QuotationBadge } from "@/components/admin/crm/badges";
import { PageHeader } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

export default async function QuotationPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [q, products] = await Promise.all([
    prisma.quotation.findUnique({
      where: { id },
      include: {
        lead: { select: { id: true, name: true, company: true, timezone: true } },
        invoice: { select: { id: true, number: true } },
      },
    }),
    loadCatalog(),
  ]);
  if (!q) notFound();
  const items = quotationItemSchema.array().safeParse(q.items);

  return (
    <div className="admin-rise space-y-6 max-w-7xl">
      <PageHeader
        back={{ href: "/ilv-studio/penawaran", label: "Penawaran" }}
        title={q.number}
        description={
          <span className="inline-flex items-center gap-2">
            <QuotationBadge status={q.status} /> dibuat {shortDate(q.createdAt, ADMIN_TZ)}
          </span>
        }
        actions={<DeleteButton url={`/api/admin/quotations/${q.id}`} confirmText={`Hapus penawaran ${q.number}?`} redirectTo="/ilv-studio/penawaran" label="Hapus" />}
      />
      <QuotationForm
        key={q.updatedAt.toISOString()}
        products={products}
        initial={{
          id: q.id,
          number: q.number,
          lead: q.lead,
          title: q.title,
          status: pick(QUOTATION_STATUSES, q.status, "new"),
          currency: q.currency,
          items: items.success && items.data.length ? items.data : [{ productId: null, name: "", description: null, quantity: 1, unitPrice: 0 }],
          shipping: q.shipping.toNumber(),
          validUntil: q.validUntil?.toISOString().slice(0, 10) ?? "",
          notes: q.notes ?? "",
          lostReason: q.lostReason ?? "",
          invoiceId: q.invoice?.id ?? null,
          invoiceNumber: q.invoice?.number ?? null,
        }}
      />
    </div>
  );
}
