import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { shortDate } from "@/lib/crm/views";
import { ADMIN_TZ } from "@/lib/timezones";
import { CatalogForm } from "@/components/admin/crm/ContentForms";
import DeleteButton from "@/components/admin/crm/DeleteButton";
import { Card, PageHeader } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

export default async function CatalogEditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const f = await prisma.catalogFile.findUnique({
    where: { id },
    include: { requests: { orderBy: { createdAt: "desc" }, take: 100 } },
  });
  if (!f) notFound();
  return (
    <div className="admin-rise space-y-6 max-w-6xl">
      <PageHeader
        title={f.title}
        description={`${f.downloads} unduhan`}
        back={{ href: "/ilv-studio/katalog", label: "Katalog" }}
        actions={<DeleteButton url={`/api/admin/catalogs/${f.id}`} confirmText={`Hapus katalog "${f.title}"?`} redirectTo="/ilv-studio/katalog" label="Hapus" />}
      />
      <div className="grid lg:grid-cols-5 gap-6 items-start">
        <div className="lg:col-span-3">
          <CatalogForm
            key={f.updatedAt.toISOString()}
            initial={{
              id: f.id,
              title: f.title,
              description: f.description ?? "",
              fileUrl: f.fileUrl,
              coverUrl: f.coverUrl ?? "",
              gated: f.gated,
              published: f.published,
            }}
          />
        </div>
        <Card title={`Pengunduh (${f.requests.length})`} className="lg:col-span-2">
          {f.requests.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada yang mengisi form unduhan.</p>
          ) : (
            <ul className="divide-y divide-stone-900/5 text-sm">
              {f.requests.map((r) => (
                <li key={r.id} className="py-2">
                  {r.leadId ? (
                    <Link href={`/ilv-studio/leads/${r.leadId}`} className="font-medium hover:text-[#9e5b24]">
                      {r.name}
                    </Link>
                  ) : (
                    <span className="font-medium">{r.name}</span>
                  )}
                  <p className="text-xs text-stone-500">
                    {[r.email, r.phone, r.country].filter(Boolean).join(" · ")} · {shortDate(r.createdAt, ADMIN_TZ)}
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
