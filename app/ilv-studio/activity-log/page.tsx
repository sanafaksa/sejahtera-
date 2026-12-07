import Link from "next/link";
import { History, Search } from "lucide-react";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperadminPage } from "@/lib/admin-auth";
import { AUDIT_ACTION_TEXT, AUDIT_ENTITY_TEXT, type AuditEntity } from "@/lib/audit";
import { ADMIN_TZ, formatDateTime } from "@/lib/timezones";
import { EmptyState, FilterLinks, PageHeader, Pill, TableCard, td, th, trCls } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

const PAGE = 100;

/** Where an audit row's subject lives in the admin, when it still exists there. */
function entityHref(entity: string, id: string | null): string | null {
  if (!id || !/^\d+$/.test(id)) return null;
  const base: Partial<Record<AuditEntity, string>> = {
    product: "/ilv-studio/products",
    gallery: "/ilv-studio/gallery",
    invoice: "/ilv-studio/invoice",
    lead: "/ilv-studio/leads",
    quotation: "/ilv-studio/penawaran",
    order: "/ilv-studio/pesanan",
    catalog: "/ilv-studio/katalog",
    post: "/ilv-studio/artikel",
    testimonial: "/ilv-studio/testimoni",
  };
  const b = base[entity as AuditEntity];
  return b ? `${b}/${id}` : null;
}

const ACTION_STYLE: Record<string, string> = {
  create: "bg-[#E7F4EC] text-[#1F6B45]",
  update: "bg-[#E6F0F8] text-[#1F5F8F]",
  delete: "bg-[#FDECEC] text-[#B42318]",
  status: "bg-[#FDF1E3] text-[#9e5b24]",
  convert: "bg-[#EFE8FB] text-[#5B3BA8]",
  duplicate: "bg-stone-100 text-stone-600",
};

export default async function ActivityLogPage({
  searchParams,
}: {
  searchParams: Promise<{ entity?: string; actor?: string; q?: string; page?: string }>;
}) {
  await requireSuperadminPage();
  const sp = await searchParams;
  const entity = sp.entity && sp.entity in AUDIT_ENTITY_TEXT ? sp.entity : "";
  const actor = (sp.actor ?? "").slice(0, 200);
  const q = (sp.q ?? "").trim().slice(0, 100);
  const page = Math.max(1, Math.min(1000, Number(sp.page) || 1));

  const where: Prisma.ActivityLogWhereInput = {
    AND: [entity ? { entity } : {}, actor ? { actorEmail: actor } : {}, q ? { summary: { contains: q, mode: "insensitive" } } : {}],
  };
  const [rows, total, actors] = await Promise.all([
    prisma.activityLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE }).catch(() => []),
    prisma.activityLog.count({ where }).catch(() => 0),
    prisma.activityLog
      .groupBy({ by: ["actorEmail", "actorName"], _count: true, where: { actorEmail: { not: null } } })
      .catch(() => []),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const qs = (p: number) => {
    const s = new URLSearchParams({ ...(entity && { entity }), ...(actor && { actor }), ...(q && { q }), page: String(p) });
    return `/ilv-studio/activity-log?${s}`;
  };

  return (
    <div className="admin-rise space-y-6 max-w-7xl">
      <PageHeader title="Activity Log" description="Catatan otomatis siapa mengubah apa: harga produk, invoice, data klien, pesanan dan lainnya." />

      <div className="space-y-3">
        <form className="flex flex-col sm:flex-row gap-3" role="search">
          {entity && <input type="hidden" name="entity" value={entity} />}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Cari di ringkasan (mis. nomor invoice, nama produk)…"
              className="w-full rounded-xl border border-white/80 bg-white/70 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#A8602A]/40"
            />
          </div>
          <select name="actor" defaultValue={actor} className="rounded-xl border border-white/80 bg-white/70 px-3 py-2 text-sm">
            <option value="">Semua admin</option>
            {actors.map((a) => (
              <option key={a.actorEmail} value={a.actorEmail ?? ""}>
                {a.actorName || a.actorEmail} ({a._count})
              </option>
            ))}
          </select>
          <button className="rounded-xl border border-white/80 bg-white/70 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-white">Terapkan</button>
        </form>
        <FilterLinks
          base="/ilv-studio/activity-log"
          param="entity"
          current={entity}
          extra={{ actor, q }}
          options={[{ value: "", label: "Semua" }, ...Object.entries(AUDIT_ENTITY_TEXT).map(([value, label]) => ({ value, label }))]}
        />
      </div>

      <TableCard>
        {rows.length === 0 ? (
          <EmptyState icon={History} text="Belum ada aktivitas tercatat." />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className={th}>Waktu (WIB)</th>
                <th className={th}>Admin</th>
                <th className={th}>Aksi</th>
                <th className={th}>Data</th>
                <th className={th}>Ringkasan</th>
              </tr>
            </thead>
            <tbody className="text-stone-700">
              {rows.map((r) => {
                const href = r.action === "delete" ? null : entityHref(r.entity, r.entityId);
                return (
                  <tr key={r.id} className={trCls}>
                    <td className={`${td} whitespace-nowrap tabular-nums text-xs text-stone-500`}>{formatDateTime(r.createdAt, ADMIN_TZ)}</td>
                    <td className={td}>
                      <p className="text-stone-900">{r.actorName || r.actorEmail || "Sistem"}</p>
                      {r.actorName && r.actorEmail && <p className="text-xs text-stone-400">{r.actorEmail}</p>}
                    </td>
                    <td className={td}>
                      <Pill className={ACTION_STYLE[r.action] ?? "bg-stone-100 text-stone-600"}>{AUDIT_ACTION_TEXT[r.action] ?? r.action}</Pill>
                    </td>
                    <td className={`${td} text-xs whitespace-nowrap`}>{AUDIT_ENTITY_TEXT[r.entity as AuditEntity] ?? r.entity}</td>
                    <td className={td}>
                      {href ? (
                        <Link href={href} className="hover:text-[#9e5b24]">
                          {r.summary}
                        </Link>
                      ) : (
                        r.summary
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </TableCard>

      {pages > 1 && (
        <nav className="flex items-center justify-between text-sm text-stone-600">
          <span>
            Halaman {page} dari {pages} · {total} entri
          </span>
          <span className="flex gap-2">
            {page > 1 && (
              <Link href={qs(page - 1)} className="rounded-xl bg-white/70 px-3 py-1.5 hover:bg-white">
                ← Sebelumnya
              </Link>
            )}
            {page < pages && (
              <Link href={qs(page + 1)} className="rounded-xl bg-white/70 px-3 py-1.5 hover:bg-white">
                Berikutnya →
              </Link>
            )}
          </span>
        </nav>
      )}
    </div>
  );
}
