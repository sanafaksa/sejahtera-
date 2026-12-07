import Link from "next/link";
import { AlarmClock, ArrowRight, CalendarClock, Handshake, Truck, UserPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { OPEN_QUOTATION_STATUSES } from "@/lib/crm/constants";
import { followUpInclude, money, shortDate, toFollowUpView } from "@/lib/crm/views";
import { ADMIN_TZ, addDays, dateKey, startOfZonedDay } from "@/lib/timezones";
import { FollowUpRow } from "./FollowUps";
import { QuotationBadge } from "./badges";
import { StatTile, td, th, trCls } from "./ui";

async function load() {
  const now = new Date();
  const todayKey = dateKey(now, ADMIN_TZ);
  const endToday = startOfZonedDay(addDays(todayKey, 1), ADMIN_TZ);
  const monthAgo = new Date(now.getTime() - 30 * 24 * 3600_000);
  const twoMonthsAgo = new Date(now.getTime() - 60 * 24 * 3600_000);
  try {
    const [newLeads, prevLeads, openQuotes, runningOrders, shipped, dueFollowUps, overdue, recentQuotes] = await Promise.all([
      prisma.lead.count({ where: { createdAt: { gte: monthAgo } } }),
      prisma.lead.count({ where: { createdAt: { gte: twoMonthsAgo, lt: monthAgo } } }),
      prisma.quotation.findMany({ where: { status: { in: OPEN_QUOTATION_STATUSES } }, select: { total: true, currency: true } }),
      prisma.order.count({ where: { status: { in: ["dp", "production", "qc", "packing"] } } }),
      prisma.order.count({ where: { status: "shipped" } }),
      prisma.followUp.findMany({ where: { done: false, dueAt: { lt: endToday } }, orderBy: { dueAt: "asc" }, take: 6, include: followUpInclude }),
      prisma.followUp.count({ where: { done: false, dueAt: { lt: startOfZonedDay(todayKey, ADMIN_TZ) } } }),
      prisma.quotation.findMany({
        orderBy: { updatedAt: "desc" },
        take: 6,
        include: { lead: { select: { id: true, name: true, company: true } } },
      }),
    ]);
    return { newLeads, prevLeads, openQuotes, runningOrders, shipped, dueFollowUps, overdue, recentQuotes, now: now.getTime() };
  } catch (error) {
    // Tables missing until `prisma db push` has run: hide the section.
    console.warn("CRM dashboard data unavailable:", error);
    return null;
  }
}

export default async function DashboardCrm() {
  const d = await load();
  if (!d) return null;

  const pipeline = new Map<string, number>();
  for (const q of d.openQuotes) pipeline.set(q.currency, (pipeline.get(q.currency) ?? 0) + q.total.toNumber());
  const [mainCur, mainVal] = [...pipeline.entries()].sort((a, b) => b[1] - a[1])[0] ?? ["USD", 0];
  const leadDelta = d.prevLeads ? Math.round(((d.newLeads - d.prevLeads) / d.prevLeads) * 100) : null;

  return (
    <>
      <section className="admin-rise grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatTile
          label="Leads baru (30 hari)"
          value={d.newLeads}
          icon={UserPlus}
          href="/ilv-studio/leads"
          hint={leadDelta === null ? "kontak masuk" : `${leadDelta >= 0 ? "+" : ""}${leadDelta}% vs 30 hari sebelumnya`}
          tone={leadDelta !== null && leadDelta < 0 ? "warn" : "good"}
        />
        <StatTile
          label="Penawaran aktif"
          value={d.openQuotes.length}
          icon={Handshake}
          href="/ilv-studio/penawaran"
          hint={mainVal ? `${money(mainVal, mainCur)}${pipeline.size > 1 ? " +lainnya" : ""}` : "nilai pipeline"}
        />
        <StatTile label="Pesanan berjalan" value={d.runningOrders} icon={Truck} href="/ilv-studio/pesanan" hint={`${d.shipped} sedang dikirim`} />
        <StatTile
          label="Follow-up hari ini"
          value={d.dueFollowUps.length}
          icon={d.overdue ? AlarmClock : CalendarClock}
          href="/ilv-studio/follow-up"
          hint={d.overdue ? `${d.overdue} terlambat` : "semua terkendali"}
          tone={d.overdue ? "warn" : "good"}
        />
      </section>

      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6 items-start">
        <section className="glass rounded-[1.75rem] lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between px-5 sm:px-6 pt-5 pb-3">
            <div>
              <h2 className="font-semibold text-stone-900 text-lg">Penawaran terakhir</h2>
              <p className="text-sm text-stone-500">Permintaan harga yang baru bergerak</p>
            </div>
            <Link href="/ilv-studio/penawaran" className="group inline-flex items-center gap-1 text-sm font-semibold text-[#9e5b24] rounded-full px-3 py-1.5 hover:bg-white/70">
              Pipeline <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
          {d.recentQuotes.length === 0 ? (
            <p className="px-6 pb-8 text-sm text-stone-500">Belum ada penawaran.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className={th}>No.</th>
                    <th className={th}>Permintaan</th>
                    <th className={th}>Tanggal</th>
                    <th className={`${th} text-right`}>Nilai</th>
                    <th className={th}>Status</th>
                  </tr>
                </thead>
                <tbody className="text-stone-700">
                  {d.recentQuotes.map((q) => (
                    <tr key={q.id} className={trCls}>
                      <td className={`${td} text-xs text-stone-500 whitespace-nowrap`}>{q.number}</td>
                      <td className={td}>
                        <Link href={`/ilv-studio/penawaran/${q.id}`} className="font-medium text-stone-900 hover:text-[#9e5b24] line-clamp-1">
                          {q.title}
                        </Link>
                        {q.lead && <p className="text-xs text-stone-500 truncate">{q.lead.company || q.lead.name}</p>}
                      </td>
                      <td className={`${td} text-xs whitespace-nowrap`}>{shortDate(q.updatedAt, ADMIN_TZ)}</td>
                      <td className={`${td} text-right tabular-nums whitespace-nowrap`}>{money(q.total, q.currency)}</td>
                      <td className={td}>
                        <QuotationBadge status={q.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="glass rounded-[1.75rem] p-4">
          <div className="flex items-center justify-between px-1 pb-3">
            <h2 className="font-semibold text-stone-900 text-lg">Hubungi hari ini</h2>
            <Link href="/ilv-studio/follow-up" className="text-sm font-semibold text-[#9e5b24] hover:underline">
              Semua
            </Link>
          </div>
          {d.dueFollowUps.length === 0 ? (
            <p className="px-1 pb-3 text-sm text-stone-500">Tidak ada follow-up yang jatuh tempo.</p>
          ) : (
            <ul className="space-y-2">
              {d.dueFollowUps.map((f) => (
                <FollowUpRow key={f.id} f={toFollowUpView(f)} now={d.now} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
