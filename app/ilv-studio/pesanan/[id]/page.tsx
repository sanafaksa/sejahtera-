import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { requireAdminPage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { ORDER_STATUSES, ORDER_STATUS_TEXT, pick } from "@/lib/crm/constants";
import { readHistory } from "@/lib/crm/orders";
import { loadOrderInvoices } from "@/lib/crm/order-pages";
import { ADMIN_TZ, formatDateTime } from "@/lib/timezones";
import OrderForm from "@/components/admin/crm/OrderForm";
import DeleteButton from "@/components/admin/crm/DeleteButton";
import { OrderBadge } from "@/components/admin/crm/badges";
import { Card, PageHeader, btnGhost } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const o = await prisma.order.findUnique({
    where: { id },
    include: {
      lead: { select: { id: true, name: true, company: true, timezone: true } },
      invoice: { select: { id: true, number: true, publicToken: true } },
    },
  });
  if (!o) notFound();
  const invoices = await loadOrderInvoices(o.invoiceId);
  const history = readHistory(o.history).reverse();

  return (
    <div className="admin-rise space-y-6 max-w-7xl">
      <PageHeader
        back={{ href: "/ilv-studio/pesanan", label: "Pesanan" }}
        title={o.number}
        description={<OrderBadge status={o.status} />}
        actions={
          <>
            {o.invoice && (
              <Link href={`/ilv-studio/invoice/${o.invoice.id}`} className={btnGhost}>
                <FileText className="w-4 h-4" /> {o.invoice.number}
              </Link>
            )}
            <DeleteButton url={`/api/admin/orders/${o.id}`} confirmText={`Hapus pesanan ${o.number}?`} redirectTo="/ilv-studio/pesanan" label="Hapus" />
          </>
        }
      />
      <div className="grid lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2">
          <OrderForm
            key={o.updatedAt.toISOString()}
            invoices={invoices}
            initial={{
              id: o.id,
              lead: o.lead,
              invoiceId: o.invoiceId,
              title: o.title,
              status: pick(ORDER_STATUSES, o.status, "dp"),
              courier: o.courier ?? "",
              trackingNumber: o.trackingNumber ?? "",
              shippingDocUrl: o.shippingDocUrl ?? "",
              targetDate: o.targetDate?.toISOString().slice(0, 10) ?? "",
              notes: o.notes ?? "",
            }}
          />
        </div>
        <Card title="Riwayat status" className="lg:sticky lg:top-24">
          {history.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada riwayat.</p>
          ) : (
            <ol className="relative border-l border-stone-900/10 ml-2 space-y-4">
              {history.map((h, i) => (
                <li key={i} className="pl-4 relative">
                  <span className={`absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full ${i === 0 ? "bg-[#A8602A]" : "bg-stone-300"}`} />
                  <p className="text-sm font-medium text-stone-900">{ORDER_STATUS_TEXT[h.status] ?? h.status}</p>
                  <p className="text-xs text-stone-500">
                    {formatDateTime(new Date(h.at), ADMIN_TZ)} WIB{h.by && ` · ${h.by}`}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}
