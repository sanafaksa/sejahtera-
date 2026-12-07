import { requireAdminPage } from "@/lib/admin-auth";
import LeadForm, { blankLead } from "@/components/admin/crm/LeadForm";
import { Card, PageHeader } from "@/components/admin/crm/ui";

export default async function NewLeadPage() {
  await requireAdminPage();
  return (
    <div className="admin-rise space-y-6 max-w-3xl">
      <PageHeader title="Kontak baru" back={{ href: "/ilv-studio/leads", label: "Leads & Pelanggan" }} />
      <Card>
        <LeadForm initial={blankLead} />
      </Card>
    </div>
  );
}
