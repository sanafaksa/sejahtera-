import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { TestimonialForm } from "@/components/admin/crm/ContentForms";
import DeleteButton from "@/components/admin/crm/DeleteButton";
import { PageHeader } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

export default async function EditTestimonialPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const t = await prisma.testimonial.findUnique({ where: { id } });
  if (!t) notFound();
  return (
    <div className="admin-rise space-y-6 max-w-3xl">
      <PageHeader
        title={t.clientName}
        back={{ href: "/ilv-studio/testimoni", label: "Proyek & Testimoni" }}
        actions={<DeleteButton url={`/api/admin/testimonials/${t.id}`} confirmText="Hapus testimoni ini?" redirectTo="/ilv-studio/testimoni" label="Hapus" />}
      />
      <TestimonialForm
        key={t.updatedAt.toISOString()}
        initial={{
          id: t.id,
          clientName: t.clientName,
          clientCompany: t.clientCompany ?? "",
          country: t.country ?? "",
          projectTitle: t.projectTitle ?? "",
          quote: t.quote,
          rating: t.rating,
          imageUrls: t.imageUrls,
          published: t.published,
          sortOrder: t.sortOrder,
        }}
      />
    </div>
  );
}
