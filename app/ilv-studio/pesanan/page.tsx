import Link from "next/link";
import { Package, Plus, Search, Truck, Factory, CheckCircle2 } from "lucide-react";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/admin-auth";
import { ORDER_FLOW, ORDER_STATUSES, ORDER_STATUS_TEXT, type OrderStatus } from "@/lib/crm/constants";
import { shortDate } from "@/lib/crm/views";
import { ADMIN_TZ } from "@/lib/timezones";
import { OrderBadge } from "@/components/admin/crm/badges";
import StatusSelect from "@/components/admin/crm/StatusSelect";
import { EmptyState, FilterLinks, PageHeader, StatTile, TableCard, btnPrimary, td, th, trCls } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requireAdminPage();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const status = (ORDER_STATUSES as readonly string[]).includes(sp.status ?? "") ? sp.status! : "";
  const where: Prisma.OrderWhereInput = {
    AND: [
      q
        ? {
            OR: [
              { number: { contains: q, mode: "insensitive" } },
              { title: { contains: q, mode: "insensitive" } },
              { trackingNumber: { contains: q, mode: "insensitive" } },
              { lead: { name: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {},
      status ? { status } : {},
    ],
  };
  const [orders, counts] = await Promise.all([
    prisma.order
      .findMany({
        where,
        orderBy: { updatedAt: "desc" },
        take: 300,
        include: { lead: { select: { id: true, name: true } }, invoice: { select: { id: true, number: true } } },
      })
      .catch(() => []),
    prisma.order.groupBy({ by: ["status"], _count: true }).catch(() => []),
  ]);
  const c = Object.fromEntries(counts.map((x) => [x.status, x._count])) as Record<string, number>;
  const total = counts.reduce((s, x) => s + x._count, 0);
  const inProduction = (c.production ?? 0) + (c.qc ?? 0) + (c.packing ?? 0);
  const today = new Date().toISOString().slice(0, 10);
  const options = ORDER_STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_TEXT[s] }));

  return (
    <div className="admin-rise space-y-6 max-w-7xl">
      <PageHeader
        title="Pesanan"
        description="Progres order setelah pembayaran: DP masuk → Produksi → QC → Packing → Dikirim → Selesai."
        actions={
          <Link href="/ilv-studio/pesanan/baru" className={btnPrimary}>
            <Plus className="w-4 h-4" /> Pesanan baru
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatTile label="DP masuk" value={c.dp ?? 0} icon={Package} hint="menunggu produksi" />
        <StatTile label="Dalam produksi" value={inProduction} icon={Factory} hint="produksi, QC, packing" />
        <StatTile label="Dikirim" value={c.shipped ?? 0} icon={Truck} hint="dalam perjalanan" />
        <StatTile label="Selesai" value={c.done ?? 0} icon={CheckCircle2} tone="good" />
      </div>

      <div className="space-y-3">
        <form role="search" className="relative max-w-md">
          {status && <input type="hidden" name="status" value={status} />}
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Cari nomor, judul, resi, kontak…"
            className="w-full rounded-xl border border-white/80 bg-white/70 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#A8602A]/40"
          />
        </form>
        <FilterLinks
          base="/ilv-studio/pesanan"
          param="status"
          current={status}
          extra={{ q }}
          options={[{ value: "", label: "Semua", count: total }, ...ORDER_STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_TEXT[s], count: c[s] ?? 0 }))]}
        />
      </div>

      <TableCard>
        {orders.length === 0 ? (
          <EmptyState icon={Package} text={q || status ? "Tidak ada pesanan yang cocok." : "Belum ada pesanan."} />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className={th}>Pesanan</th>
                <th className={th}>Kontak</th>
                <th className={th}>Progres</th>
                <th className={th}>Pengiriman</th>
                <th className={th}>Target</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody className="text-stone-700">
              {orders.map((o) => {
                const step = ORDER_FLOW.indexOf(o.status as OrderStatus);
                const late = o.targetDate && !["shipped", "done", "cancelled"].includes(o.status) && o.targetDate.toISOString().slice(0, 10) < today;
                return (
                  <tr key={o.id} className={trCls}>
                    <td className={td}>
                      <Link href={`/ilv-studio/pesanan/${o.id}`} className="font-medium text-stone-900 hover:text-[#9e5b24]">
                        {o.title}
                      </Link>
                      <p className="text-xs text-stone-500">
                        {o.number}
                        {o.invoice && (
                          <>
                            {" · "}
                            <Link href={`/ilv-studio/invoice/${o.invoice.id}`} className="hover:underline">
                              {o.invoice.number}
                            </Link>
                          </>
                        )}
                      </p>
                    </td>
                    <td className={td}>
                      {o.lead ? (
                        <Link href={`/ilv-studio/leads/${o.lead.id}`} className="hover:text-[#9e5b24]">
                          {o.lead.name}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className={td}>
                      <div className="flex gap-1 w-36 mt-1.5" aria-label={`Tahap ${step + 1} dari ${ORDER_FLOW.length}`}>
                        {ORDER_FLOW.map((s, i) => (
                          <span
                            key={s}
                            className={`h-1.5 flex-1 rounded-full ${o.status === "cancelled" ? "bg-stone-200" : i <= step ? "bg-[#A8602A]" : "bg-stone-200"}`}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] text-stone-400 mt-1">diperbarui {shortDate(o.updatedAt, ADMIN_TZ)}</p>
                    </td>
                    <td className={`${td} text-xs`}>
                      {o.courier || o.trackingNumber ? (
                        <>
                          <p>{o.courier}</p>
                          <p className="font-mono text-stone-500">{o.trackingNumber}</p>
                        </>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>
                    <td className={`${td} text-xs whitespace-nowrap ${late ? "text-[#B42318] font-medium" : ""}`}>{shortDate(o.targetDate)}</td>
                    <td className={td}>
                      <div className="flex flex-col items-start gap-1.5">
                        <OrderBadge status={o.status} />
                        <StatusSelect url={`/api/admin/orders/${o.id}/status`} value={o.status} options={options} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </TableCard>
    </div>
  );
}
