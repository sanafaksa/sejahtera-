import Link from "next/link";
import { Prisma } from "@prisma/client";
import { Flame, Plus, Search, UserPlus, Users, Repeat } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/admin-auth";
import { LEAD_LABELS, LEAD_LABEL_TEXT, LEAD_SOURCE_TEXT, LEAD_SOURCES, pick, type LeadSource } from "@/lib/crm/constants";
import { countryLabel } from "@/components/admin/invoice/fields";
import Flag from "@/components/admin/stats/Flag";
import { LeadLabelBadge } from "@/components/admin/crm/badges";
import LocalTime from "@/components/admin/crm/LocalTime";
import { EmptyState, FilterLinks, PageHeader, StatTile, TableCard, btnPrimary, td, th, trCls } from "@/components/admin/crm/ui";
import { shortDate } from "@/lib/crm/views";
import { ADMIN_TZ } from "@/lib/timezones";

export const dynamic = "force-dynamic";

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ q?: string; label?: string; source?: string }> }) {
  await requireAdminPage();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const label = (LEAD_LABELS as readonly string[]).includes(sp.label ?? "") ? sp.label! : "";
  const source = (LEAD_SOURCES as readonly string[]).includes(sp.source ?? "") ? sp.source! : "";

  const where: Prisma.LeadWhereInput = {
    AND: [
      q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { company: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
            ],
          }
        : {},
      label ? { label } : {},
      source ? { source } : {},
    ],
  };

  const monthAgo = new Date(Date.now() - 30 * 24 * 3600_000);
  const [leads, counts, newThisMonth] = await Promise.all([
    prisma.lead
      .findMany({
        where,
        orderBy: { updatedAt: "desc" },
        take: 300,
        include: {
          _count: { select: { quotations: true, orders: true } },
          followUps: { where: { done: false }, orderBy: { dueAt: "asc" }, take: 1, select: { dueAt: true } },
        },
      })
      .catch(() => []),
    prisma.lead.groupBy({ by: ["label"], _count: true }).catch(() => []),
    prisma.lead.count({ where: { createdAt: { gte: monthAgo } } }).catch(() => 0),
  ]);
  const byLabel = Object.fromEntries(counts.map((c) => [c.label, c._count])) as Record<string, number>;
  const total = counts.reduce((s, c) => s + c._count, 0);

  return (
    <div className="admin-rise space-y-6 max-w-7xl">
      <PageHeader
        title="Leads & Pelanggan"
        description="Database terpusat calon pembeli dan klien lama."
        actions={
          <Link href="/ilv-studio/leads/baru" className={btnPrimary}>
            <Plus className="w-4 h-4" /> Kontak baru
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatTile label="Total kontak" value={total} icon={Users} />
        <StatTile label="Baru 30 hari" value={newThisMonth} icon={UserPlus} hint="masuk bulan ini" tone="good" />
        <StatTile label="Hot lead" value={byLabel.hot ?? 0} icon={Flame} href="/ilv-studio/leads?label=hot" hint="prioritas follow-up" tone="warn" />
        <StatTile
          label="Pelanggan"
          value={(byLabel.customer ?? 0) + (byLabel.repeat ?? 0)}
          icon={Repeat}
          hint={`${byLabel.repeat ?? 0} repeat buyer`}
        />
      </div>

      <div className="space-y-3">
        <form className="flex flex-col sm:flex-row gap-3" role="search">
          {label && <input type="hidden" name="label" value={label} />}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Cari nama, perusahaan, email, WA…"
              className="w-full rounded-xl border border-white/80 bg-white/70 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#A8602A]/40"
            />
          </div>
          <select name="source" defaultValue={source} className="rounded-xl border border-white/80 bg-white/70 px-3 py-2 text-sm">
            <option value="">Semua sumber</option>
            {LEAD_SOURCES.map((s) => (
              <option key={s} value={s}>
                {LEAD_SOURCE_TEXT[s]}
              </option>
            ))}
          </select>
          <button className="rounded-xl border border-white/80 bg-white/70 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-white">Cari</button>
        </form>
        <FilterLinks
          base="/ilv-studio/leads"
          param="label"
          current={label}
          extra={{ q, source }}
          options={[{ value: "", label: "Semua", count: total }, ...LEAD_LABELS.map((l) => ({ value: l, label: LEAD_LABEL_TEXT[l], count: byLabel[l] ?? 0 }))]}
        />
      </div>

      <TableCard>
        {leads.length === 0 ? (
          <EmptyState icon={Users} text={q || label || source ? "Tidak ada kontak yang cocok." : "Belum ada kontak. Pesan dari form kontak & unduhan katalog akan otomatis masuk ke sini."} />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className={th}>Nama</th>
                <th className={th}>Kontak</th>
                <th className={th}>Negara · jam lokal</th>
                <th className={th}>Sumber</th>
                <th className={th}>Label</th>
                <th className={th}>Follow-up</th>
                <th className={th}>Diperbarui</th>
              </tr>
            </thead>
            <tbody className="text-stone-700">
              {leads.map((l) => {
                const next = l.followUps[0]?.dueAt;
                return (
                  <tr key={l.id} className={trCls}>
                    <td className={td}>
                      <Link href={`/ilv-studio/leads/${l.id}`} className="font-medium text-stone-900 hover:text-[#9e5b24]">
                        {l.name}
                      </Link>
                      {l.company && <p className="text-xs text-stone-500">{l.company}</p>}
                      {(l._count.quotations > 0 || l._count.orders > 0) && (
                        <p className="text-[11px] text-stone-400">
                          {l._count.quotations} penawaran · {l._count.orders} pesanan
                        </p>
                      )}
                    </td>
                    <td className={`${td} text-xs`}>
                      {l.email && <p className="truncate max-w-[14rem]">{l.email}</p>}
                      {l.phone && (
                        <a href={`https://wa.me/${l.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="text-[#1F6B45] hover:underline">
                          {l.phone}
                        </a>
                      )}
                    </td>
                    <td className={td}>
                      {l.country ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Flag code={l.country} /> {countryLabel(l.country)}
                        </span>
                      ) : (
                        "—"
                      )}
                      <div>
                        <LocalTime timeZone={l.timezone} compact />
                      </div>
                    </td>
                    <td className={`${td} text-xs`}>{LEAD_SOURCE_TEXT[pick<LeadSource>(LEAD_SOURCES, l.source, "manual")]}</td>
                    <td className={td}>
                      <LeadLabelBadge label={l.label} />
                    </td>
                    <td className={`${td} text-xs whitespace-nowrap`}>
                      {next ? (
                        <span className={next.getTime() < Date.now() ? "text-[#B42318] font-medium" : ""}>{shortDate(next, ADMIN_TZ)}</span>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>
                    <td className={`${td} text-xs whitespace-nowrap text-stone-500`}>{shortDate(l.updatedAt, ADMIN_TZ)}</td>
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
