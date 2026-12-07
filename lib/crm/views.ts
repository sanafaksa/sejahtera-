import type { Prisma } from "@prisma/client";
import type { FollowUpView } from "@/components/admin/crm/FollowUps";

export const followUpInclude = {
  lead: { select: { id: true, name: true, company: true, timezone: true, phone: true, email: true } },
} satisfies Prisma.FollowUpInclude;

export function toFollowUpView(f: Prisma.FollowUpGetPayload<{ include: typeof followUpInclude }>): FollowUpView {
  return {
    id: f.id,
    dueAt: f.dueAt.toISOString(),
    note: f.note,
    done: f.done,
    createdBy: f.createdBy,
    lead: f.lead,
  };
}

export function money(v: Prisma.Decimal | number, currency: string) {
  const n = typeof v === "number" ? v : v.toNumber();
  try {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency, maximumFractionDigits: currency === "IDR" ? 0 : 2 }).format(n);
  } catch {
    return `${currency} ${n.toLocaleString("id-ID")}`;
  }
}

/** Date-only columns are stored at UTC midnight: format them in UTC. Timestamps: pass ADMIN_TZ. */
export function shortDate(d: Date | null | undefined, timeZone = "UTC") {
  if (!d) return "—";
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone }).format(d);
}
