import { requireAdminPage } from "@/lib/admin-auth";
import { PostForm } from "@/components/admin/crm/ContentForms";
import { PageHeader } from "@/components/admin/crm/ui";

export default async function NewPostPage() {
  await requireAdminPage();
  return (
    <div className="admin-rise space-y-6 max-w-7xl">
      <PageHeader title="Artikel baru" back={{ href: "/ilv-studio/artikel", label: "Artikel" }} />
      <PostForm initial={{ title: "", slug: "", excerpt: "", content: "", coverUrl: "", status: "draft", seoTitle: "", metaDescription: "" }} />
    </div>
  );
}
