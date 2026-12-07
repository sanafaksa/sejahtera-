import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, Mail, MessageCircle, Package, Plus, Receipt } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/admin-auth";
import { LEAD_SOURCE_TEXT, LEAD_SOURCES, pick, type LeadLabel, type LeadSource } from "@/lib/crm/constants";
import { followUpInclude, money, shortDate, toFollowUpView } from "@/lib/crm/views";
import { ADMIN_TZ } from "@/lib/timezones";
import { STATUS_LABELS_ADMIN, type InvoiceStatus } from "@/lib/invoice/i18n";
import LeadForm from "@/components/admin/crm/LeadForm";
import { FollowUpForm, FollowUpRow } from "@/components/admin/crm/FollowUps";
import { LeadLabelBadge, OrderBadge, QuotationBadge } from "@/components/admin/crm/badges";
import LocalTime from "@/components/admin/crm/LocalTime";
import DeleteButton from "@/components/admin/crm/DeleteButton";
import { Card, PageHeader, btnGhost, btnPrimary } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const lead = await prisma.lead.findUnique({
    where: { id },
    include: {
      followUps: { orderBy: [{ done: "asc" }, { dueAt: "asc" }], include: followUpInclude },
      quotations: { orderBy: { createdAt: "desc" } },
      invoices: { orderBy: { issueDate: "desc" }, select: { id: true, number: true, status: true, total: true, currency: true, issueDate: true } },
      orders: { orderBy: { createdAt: "desc" } },
      downloads: { orderBy: { createdAt: "desc" }, take: 10, include: { catalog: { select: { title: true } } } },
    },
  });
  if (!lead) notFound();
  const now = Date.now();
  const wa = lead.phone ? `https://wa.me/${lead.phone.replace(/\D/g, "")}` : null;

  return (
    <div className="admin-rise space-y-6 max-w-7xl">
      <PageHeader
        back={{ href: "/ilv-studio/leads", label: "Leads & Pelanggan" }}
        title={lead.name}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            {lead.company && <span>{lead.company}</span>}
            <LeadLabelBadge label={lead.label as LeadLabel} />
            <span className="text-sm text-stone-500">via {LEAD_SOURCE_TEXT[pick<LeadSource>(LEAD_SOURCES, lead.source, "manual")]}</span>
            <LocalTime timeZone={lead.timezone} />
          </span>
        }
        actions={
          <>
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className={btnGhost}>
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </a>
            )}
            {lead.email && (
              <a href={`mailto:${lead.email}`} className={btnGhost}>
                <Mail className="w-4 h-4" /> Email
              </a>
            )}
            <Link href={`/ilv-studio/penawaran/baru?lead=${lead.id}`} className={btnPrimary}>
              <Plus className="w-4 h-4" /> Penawaran
            </Link>
          </>
        }
      />

      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-6">
          <Card title="Follow-up">
            <FollowUpForm lead={{ id: lead.id, name: lead.name, company: lead.company, timezone: lead.timezone }} />
            {lead.followUps.length > 0 && (
              <ul className="space-y-2 mt-5">
                {lead.followUps.map((f) => (
                  <FollowUpRow key={f.id} f={toFollowUpView(f)} showLead={false} now={now} />
                ))}
              </ul>
            )}
          </Card>

          <Card title="Data kontak">
            <LeadForm
              key={lead.updatedAt.toISOString()}
              initial={{
                id: lead.id,
                name: lead.name,
                company: lead.company ?? "",
                email: lead.email ?? "",
                phone: lead.phone ?? "",
                country: lead.country ?? "",
                timezone: lead.timezone ?? "",
                address: lead.address ?? "",
                source: pick(LEAD_SOURCES, lead.source, "manual"),
                label: lead.label as LeadLabel,
                notes: lead.notes ?? "",
              }}
            />
            <div className="border-t border-stone-900/5 mt-6 pt-4 flex justify-end">
              <DeleteButton
                url={`/api/admin/leads/${lead.id}`}
                confirmText={`Hapus kontak ${lead.name}? Follow-up ikut terhapus; penawaran, invoice & pesanan tetap ada.`}
                redirectTo="/ilv-studio/leads"
                label="Hapus kontak"
              />
            </div>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <Card
            title="Penawaran"
            action={
              <Link href={`/ilv-studio/penawaran/baru?lead=${lead.id}`} className="text-sm text-[#9e5b24] hover:underline">
                + Baru
              </Link>
            }
          >
            {lead.quotations.length === 0 ? (
              <p className="text-sm text-stone-500">Belum ada penawaran.</p>
            ) : (
              <ul className="space-y-2">
                {lead.quotations.map((q) => (
                  <li key={q.id}>
                    <Link href={`/ilv-studio/penawaran/${q.id}`} className="flex items-center justify-between gap-2 rounded-xl bg-white/60 hover:bg-white px-3 py-2">
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-stone-900 truncate">{q.title}</span>
                        <span className="text-xs text-stone-500">
                          {q.number} · {money(q.total, q.currency)}
                        </span>
                      </span>
                      <QuotationBadge status={q.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Invoice">
            {lead.invoices.length === 0 ? (
              <p className="text-sm text-stone-500">Belum ada invoice. Invoice dari konversi penawaran otomatis terhubung ke sini.</p>
            ) : (
              <ul className="space-y-2">
                {lead.invoices.map((inv) => (
                  <li key={inv.id}>
                    <Link href={`/ilv-studio/invoice/${inv.id}`} className="flex items-center justify-between gap-2 rounded-xl bg-white/60 hover:bg-white px-3 py-2 text-sm">
                      <span className="inline-flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-stone-400" />
                        {inv.number}
                      </span>
                      <span className="text-xs text-stone-500">
                        {money(inv.total, inv.currency)} · {STATUS_LABELS_ADMIN[inv.status as InvoiceStatus] ?? inv.status}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Pesanan">
            {lead.orders.length === 0 ? (
              <p className="text-sm text-stone-500">Belum ada pesanan.</p>
            ) : (
              <ul className="space-y-2">
                {lead.orders.map((o) => (
                  <li key={o.id}>
                    <Link href={`/ilv-studio/pesanan/${o.id}`} className="flex items-center justify-between gap-2 rounded-xl bg-white/60 hover:bg-white px-3 py-2 text-sm">
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <Package className="w-4 h-4 text-stone-400 shrink-0" />
                        <span className="truncate">{o.title}</span>
                      </span>
                      <OrderBadge status={o.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {lead.downloads.length > 0 && (
            <Card title="Unduhan katalog">
              <ul className="space-y-1.5 text-sm">
                {lead.downloads.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-stone-400 shrink-0" />
                      <span className="truncate">{d.catalog.title}</span>
                    </span>
                    <span className="text-xs text-stone-500 whitespace-nowrap">{shortDate(d.createdAt, ADMIN_TZ)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
