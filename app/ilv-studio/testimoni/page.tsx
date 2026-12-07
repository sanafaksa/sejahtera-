import Link from "next/link";
import { ExternalLink, Plus, Quote, Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/admin-auth";
import Flag from "@/components/admin/stats/Flag";
import { Card, EmptyState, PageHeader, Pill, btnGhost, btnPrimary } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

export default async function TestimonialsAdminPage() {
  await requireAdminPage();
  const rows = await prisma.testimonial.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }).catch(() => []);
  return (
    <div className="admin-rise space-y-6 max-w-7xl">
      <PageHeader
        title="Proyek & Testimoni"
        description="Hasil pengerjaan dan ulasan klien untuk meningkatkan kepercayaan calon pembeli."
        actions={
          <>
            <Link href="/projects" target="_blank" className={btnGhost}>
              <ExternalLink className="w-4 h-4" /> Lihat /projects
            </Link>
            <Link href="/ilv-studio/testimoni/baru" className={btnPrimary}>
              <Plus className="w-4 h-4" /> Tambah
            </Link>
          </>
        }
      />
      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={Quote} text="Belum ada proyek / testimoni." />
        </Card>
      ) : (
        <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map((t) => (
            <li key={t.id}>
              <Link href={`/ilv-studio/testimoni/${t.id}`} className="glass admin-tile rounded-[1.5rem] overflow-hidden block h-full">
                {t.imageUrls[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.imageUrls[0]} alt="" className="w-full aspect-[16/9] object-cover" />
                )}
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-stone-900 inline-flex items-center gap-1.5">
                      {t.country && <Flag code={t.country} />} {t.clientName}
                    </p>
                    {!t.published && <Pill className="bg-stone-100 text-stone-500">Disembunyikan</Pill>}
                  </div>
                  {t.projectTitle && <p className="text-xs text-[#9e5b24]">{t.projectTitle}</p>}
                  <p className="text-sm text-stone-600 line-clamp-3">“{t.quote}”</p>
                  {t.rating && (
                    <p className="flex">
                      {Array.from({ length: t.rating }, (_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </p>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
