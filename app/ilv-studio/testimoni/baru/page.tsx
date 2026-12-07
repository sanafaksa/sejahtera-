import { requireAdminPage } from "@/lib/admin-auth";
import { TestimonialForm } from "@/components/admin/crm/ContentForms";
import { PageHeader } from "@/components/admin/crm/ui";

export default async function NewTestimonialPage() {
  await requireAdminPage();
  return (
    <div className="admin-rise space-y-6 max-w-3xl">
      <PageHeader title="Proyek / testimoni baru" back={{ href: "/ilv-studio/testimoni", label: "Proyek & Testimoni" }} />
      <TestimonialForm
        initial={{ clientName: "", clientCompany: "", country: "", projectTitle: "", quote: "", rating: 5, imageUrls: [], published: true, sortOrder: 0 }}
      />
    </div>
  );
}
