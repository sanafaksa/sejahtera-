import Link from "next/link";
import { ExternalLink, Newspaper, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/admin-auth";
import { shortDate } from "@/lib/crm/views";
import { ADMIN_TZ } from "@/lib/timezones";
import { EmptyState, PageHeader, Pill, TableCard, btnGhost, btnPrimary, td, th, trCls } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

export default async function PostsAdminPage() {
  await requireAdminPage();
  const posts = await prisma.post
    .findMany({ orderBy: [{ updatedAt: "desc" }], select: { id: true, title: true, slug: true, status: true, publishedAt: true, updatedAt: true, content: true } })
    .catch(() => []);
  return (
    <div className="admin-rise space-y-6 max-w-6xl">
      <PageHeader
        title="Artikel"
        description="Blog untuk mendatangkan trafik organik dari Google. Artikel terbit tampil di /blog dan sitemap."
        actions={
          <>
            <Link href="/blog" target="_blank" className={btnGhost}>
              <ExternalLink className="w-4 h-4" /> Lihat /blog
            </Link>
            <Link href="/ilv-studio/artikel/baru" className={btnPrimary}>
              <Plus className="w-4 h-4" /> Artikel baru
            </Link>
          </>
        }
      />
      <TableCard>
        {posts.length === 0 ? (
          <EmptyState icon={Newspaper} text="Belum ada artikel." />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className={th}>Judul</th>
                <th className={th}>Status</th>
                <th className={th}>Kata</th>
                <th className={th}>Terbit</th>
                <th className={th}>Diubah</th>
              </tr>
            </thead>
            <tbody className="text-stone-700">
              {posts.map((p) => (
                <tr key={p.id} className={trCls}>
                  <td className={td}>
                    <Link href={`/ilv-studio/artikel/${p.id}`} className="font-medium text-stone-900 hover:text-[#9e5b24]">
                      {p.title}
                    </Link>
                    <p className="text-xs text-stone-400">/blog/{p.slug}</p>
                  </td>
                  <td className={td}>
                    <Pill className={p.status === "published" ? "bg-[#E7F4EC] text-[#1F6B45]" : "bg-stone-100 text-stone-600"}>
                      {p.status === "published" ? "Terbit" : "Draf"}
                    </Pill>
                  </td>
                  <td className={`${td} tabular-nums text-xs`}>{p.content.trim().split(/\s+/).length}</td>
                  <td className={`${td} text-xs whitespace-nowrap`}>{shortDate(p.publishedAt, ADMIN_TZ)}</td>
                  <td className={`${td} text-xs whitespace-nowrap text-stone-500`}>{shortDate(p.updatedAt, ADMIN_TZ)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </TableCard>
    </div>
  );
}
