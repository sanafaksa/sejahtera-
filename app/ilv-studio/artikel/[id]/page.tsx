import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireAdminPage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { PostForm } from "@/components/admin/crm/ContentForms";
import DeleteButton from "@/components/admin/crm/DeleteButton";
import { PageHeader, btnGhost } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const p = await prisma.post.findUnique({ where: { id } });
  if (!p) notFound();
  return (
    <div className="admin-rise space-y-6 max-w-7xl">
      <PageHeader
        title={p.title}
        back={{ href: "/ilv-studio/artikel", label: "Artikel" }}
        actions={
          <>
            {p.status === "published" && (
              <Link href={`/blog/${p.slug}`} target="_blank" className={btnGhost}>
                <ExternalLink className="w-4 h-4" /> Lihat
              </Link>
            )}
            <DeleteButton url={`/api/admin/posts/${p.id}`} confirmText={`Hapus artikel "${p.title}"?`} redirectTo="/ilv-studio/artikel" label="Hapus" />
          </>
        }
      />
      <PostForm
        key={p.updatedAt.toISOString()}
        initial={{
          id: p.id,
          title: p.title,
          slug: p.slug,
          excerpt: p.excerpt ?? "",
          content: p.content,
          coverUrl: p.coverUrl ?? "",
          status: p.status === "published" ? "published" : "draft",
          seoTitle: p.seoTitle ?? "",
          metaDescription: p.metaDescription ?? "",
        }}
      />
    </div>
  );
}
