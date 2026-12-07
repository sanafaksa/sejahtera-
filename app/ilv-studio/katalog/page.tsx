import Link from "next/link";
import { Download, ExternalLink, FileText, Lock, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/admin-auth";
import { shortDate } from "@/lib/crm/views";
import { ADMIN_TZ } from "@/lib/timezones";
import { Card, EmptyState, PageHeader, Pill, StatTile, btnGhost, btnPrimary } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

export default async function CatalogAdminPage() {
  await requireAdminPage();
  const monthAgo = new Date(Date.now() - 30 * 24 * 3600_000);
  const [files, recent, monthCount] = await Promise.all([
    prisma.catalogFile.findMany({ orderBy: { createdAt: "desc" } }).catch(() => []),
    prisma.catalogDownload
      .findMany({ orderBy: { createdAt: "desc" }, take: 15, include: { catalog: { select: { title: true } } } })
      .catch(() => []),
    prisma.catalogDownload.count({ where: { createdAt: { gte: monthAgo } } }).catch(() => 0),
  ]);
  const total = files.reduce((s, f) => s + f.downloads, 0);

  return (
    <div className="admin-rise space-y-6 max-w-7xl">
      <PageHeader
        title="Katalog & Unduhan"
        description="File katalog PDF / company profile. Pengunjung yang mengunduh otomatis masuk ke Leads."
        actions={
          <>
            <Link href="/catalog" target="_blank" className={btnGhost}>
              <ExternalLink className="w-4 h-4" /> Lihat /catalog
            </Link>
            <Link href="/ilv-studio/katalog/baru" className={btnPrimary}>
              <Plus className="w-4 h-4" /> Katalog baru
            </Link>
          </>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <StatTile label="File katalog" value={files.length} icon={FileText} />
        <StatTile label="Total unduhan" value={total} icon={Download} />
        <StatTile label="Lead dari katalog (30 hari)" value={monthCount} icon={Lock} tone="good" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2">
          {files.length === 0 ? (
            <Card>
              <EmptyState icon={FileText} text="Belum ada katalog." />
            </Card>
          ) : (
            <ul className="grid sm:grid-cols-2 gap-4">
              {files.map((f) => (
                <li key={f.id}>
                  <Link href={`/ilv-studio/katalog/${f.id}`} className="glass admin-tile rounded-[1.5rem] p-4 flex gap-4 h-full">
                    <div className="w-20 aspect-[3/4] rounded-xl bg-[#FDF1E3] overflow-hidden shrink-0 flex items-center justify-center">
                      {f.coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={f.coverUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <FileText className="w-8 h-8 text-[#c08552]" />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <p className="font-medium text-stone-900 line-clamp-2">{f.title}</p>
                      <div className="flex flex-wrap gap-1.5">
                        <Pill className={f.published ? "bg-[#E7F4EC] text-[#1F6B45]" : "bg-stone-100 text-stone-500"}>{f.published ? "Tampil" : "Disembunyikan"}</Pill>
                        {f.gated && <Pill className="bg-[#FDF1E3] text-[#9e5b24]">Isi data dulu</Pill>}
                      </div>
                      <p className="text-xs text-stone-500">{f.downloads} unduhan</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Card title="Unduhan terbaru">
          {recent.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada.</p>
          ) : (
            <ul className="space-y-2.5">
              {recent.map((d) => (
                <li key={d.id} className="text-sm">
                  {d.leadId ? (
                    <Link href={`/ilv-studio/leads/${d.leadId}`} className="font-medium text-stone-900 hover:text-[#9e5b24]">
                      {d.name}
                    </Link>
                  ) : (
                    <span className="font-medium text-stone-900">{d.name}</span>
                  )}
                  <span className="text-stone-500"> · {d.email || d.phone}</span>
                  <p className="text-xs text-stone-400">
                    {d.catalog.title} · {shortDate(d.createdAt, ADMIN_TZ)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
