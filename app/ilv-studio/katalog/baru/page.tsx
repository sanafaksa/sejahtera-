import { requireAdminPage } from "@/lib/admin-auth";
import { CatalogForm } from "@/components/admin/crm/ContentForms";
import { PageHeader } from "@/components/admin/crm/ui";

export default async function NewCatalogPage() {
  await requireAdminPage();
  return (
    <div className="admin-rise space-y-6 max-w-3xl">
      <PageHeader title="Katalog baru" back={{ href: "/ilv-studio/katalog", label: "Katalog" }} />
      <CatalogForm initial={{ title: "", description: "", fileUrl: "", coverUrl: "", gated: true, published: true }} />
    </div>
  );
}
