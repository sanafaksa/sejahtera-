import Link from "next/link";
import { Plus, Search, Target, Trophy, Hourglass, Handshake } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/admin-auth";
import {
  OPEN_QUOTATION_STATUSES,
  QUOTATION_STATUSES,
  QUOTATION_STATUS_STYLE,
  QUOTATION_STATUS_TEXT,
  type QuotationStatus,
} from "@/lib/crm/constants";
import { money, shortDate } from "@/lib/crm/views";
import StatusSelect from "@/components/admin/crm/StatusSelect";
import { PageHeader, StatTile, btnPrimary } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

function sumByCurrency(rows: Array<{ total: { toNumber(): number }; currency: string }>) {
  const m = new Map<string, number>();
  for (const r of rows) m.set(r.currency, (m.get(r.currency) ?? 0) + r.total.toNumber());
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}
function moneyList(sums: Array<[string, number]>) {
  return sums.length ? sums.map(([c, v]) => money(v, c)).join(" + ") : "—";
}

export default async function PipelinePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdminPage();
  const q = ((await searchParams).q ?? "").trim().slice(0, 100);
  const quotations = await prisma.quotation
    .findMany({
      where: q
        ? {
            OR: [
              { number: { contains: q, mode: "insensitive" } },
              { title: { contains: q, mode: "insensitive" } },
              { lead: { name: { contains: q, mode: "insensitive" } } },
              { lead: { company: { contains: q, mode: "insensitive" } } },
            ],
          }
        : undefined,
      orderBy: { updatedAt: "desc" },
      take: 500,
      include: { lead: { select: { id: true, name: true, company: true, country: true } } },
    })
    .catch(() => []);

  const byStatus = Object.fromEntries(QUOTATION_STATUSES.map((s) => [s, quotations.filter((x) => x.status === s)])) as Record<
    QuotationStatus,
    typeof quotations
  >;
  const open = quotations.filter((x) => OPEN_QUOTATION_STATUSES.includes(x.status as QuotationStatus));
  const closed = byStatus.won.length + byStatus.lost.length;
  const winRate = closed ? Math.round((byStatus.won.length / closed) * 100) : 0;
  const today = new Date().toISOString().slice(0, 10);
  const statusOptions = QUOTATION_STATUSES.map((s) => ({ value: s, label: QUOTATION_STATUS_TEXT[s] }));

  return (
    <div className="admin-rise space-y-6 max-w-[90rem]">
      <PageHeader
        title="Penawaran"
        description="Pipeline permintaan harga: Baru → Kirim penawaran → Negosiasi → Deal / Batal."
        actions={
          <Link href="/ilv-studio/penawaran/baru" className={btnPrimary}>
            <Plus className="w-4 h-4" /> Penawaran baru
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatTile label="Penawaran aktif" value={open.length} icon={Hourglass} hint="belum deal / batal" />
        <StatTile label="Nilai pipeline" value={<span className="text-lg">{moneyList(sumByCurrency(open))}</span>} icon={Target} />
        <StatTile label="Deal" value={byStatus.won.length} icon={Trophy} hint={moneyList(sumByCurrency(byStatus.won))} tone="good" />
        <StatTile label="Win rate" value={`${winRate}%`} icon={Handshake} hint={`${closed} penawaran ditutup`} />
      </div>

      <form role="search" className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
        <input
          name="q"
          defaultValue={q}
          placeholder="Cari nomor, judul, kontak…"
          className="w-full rounded-xl border border-white/80 bg-white/70 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#A8602A]/40"
        />
      </form>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5 items-start">
        {QUOTATION_STATUSES.map((s) => (
          <section key={s} className="glass rounded-[1.5rem] p-3">
            <header className="flex items-center justify-between gap-2 px-1.5 pb-3">
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${QUOTATION_STATUS_STYLE[s]}`}>
                {QUOTATION_STATUS_TEXT[s]}
              </span>
              <span className="text-xs text-stone-500 tabular-nums">{byStatus[s].length}</span>
            </header>
            <p className="px-1.5 pb-2 text-[11px] text-stone-500 truncate">{moneyList(sumByCurrency(byStatus[s]))}</p>
            <ul className="space-y-2">
              {byStatus[s].length === 0 && <li className="text-xs text-stone-400 px-1.5 py-4 text-center">Kosong</li>}
              {byStatus[s].map((x) => {
                const expired = x.validUntil && OPEN_QUOTATION_STATUSES.includes(s) && x.validUntil.toISOString().slice(0, 10) < today;
                return (
                  <li key={x.id} className="rounded-2xl bg-white/75 p-3 space-y-1.5 shadow-sm">
                    <Link href={`/ilv-studio/penawaran/${x.id}`} className="block group">
                      <p className="text-[11px] text-stone-400">{x.number}</p>
                      <p className="text-sm font-medium text-stone-900 group-hover:text-[#9e5b24] line-clamp-2">{x.title}</p>
                    </Link>
                    {x.lead && (
                      <Link href={`/ilv-studio/leads/${x.lead.id}`} className="block text-xs text-stone-500 hover:text-[#9e5b24] truncate">
                        {x.lead.name}
                        {x.lead.company && ` · ${x.lead.company}`}
                      </Link>
                    )}
                    <p className="text-sm font-semibold tabular-nums">{money(x.total, x.currency)}</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[11px] ${expired ? "text-[#B42318] font-medium" : "text-stone-400"}`}>
                        {x.validUntil ? `s/d ${shortDate(x.validUntil)}` : shortDate(x.updatedAt)}
                      </span>
                      {x.invoiceId ? (
                        <Link href={`/ilv-studio/invoice/${x.invoiceId}`} className="text-[11px] text-[#1F6B45] hover:underline">
                          Invoice →
                        </Link>
                      ) : (
                        <StatusSelect url={`/api/admin/quotations/${x.id}`} value={x.status} options={statusOptions} />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
