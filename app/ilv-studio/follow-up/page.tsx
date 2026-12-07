import Link from "next/link";
import { AlarmClock, CalendarCheck, CalendarClock, CalendarDays, Clock3 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/admin-auth";
import { ADMIN_TZ, addDays, dateKey, startOfZonedDay } from "@/lib/timezones";
import { followUpInclude, toFollowUpView } from "@/lib/crm/views";
import { FollowUpForm, FollowUpRow } from "@/components/admin/crm/FollowUps";
import { Card, PageHeader, StatTile, btnGhost } from "@/components/admin/crm/ui";

export const dynamic = "force-dynamic";

export default async function FollowUpPage() {
  await requireAdminPage();
  const now = Date.now();
  const todayKey = dateKey(new Date(now), ADMIN_TZ);
  const startToday = startOfZonedDay(todayKey, ADMIN_TZ);
  const startTomorrow = startOfZonedDay(addDays(todayKey, 1), ADMIN_TZ);

  const [open, done] = await Promise.all([
    prisma.followUp.findMany({ where: { done: false }, orderBy: { dueAt: "asc" }, take: 300, include: followUpInclude }).catch(() => []),
    prisma.followUp.findMany({ where: { done: true }, orderBy: { doneAt: "desc" }, take: 20, include: followUpInclude }).catch(() => []),
  ]);
  const overdue = open.filter((f) => f.dueAt < startToday);
  const today = open.filter((f) => f.dueAt >= startToday && f.dueAt < startTomorrow);
  const upcoming = open.filter((f) => f.dueAt >= startTomorrow);

  const group = (title: string, rows: typeof open, empty: string) => (
    <Card title={`${title} (${rows.length})`}>
      {rows.length === 0 ? (
        <p className="text-sm text-stone-500">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((f) => (
            <FollowUpRow key={f.id} f={toFollowUpView(f)} now={now} />
          ))}
        </ul>
      )}
    </Card>
  );

  return (
    <div className="admin-rise space-y-6 max-w-7xl">
      <PageHeader
        title="Catatan & Follow-up"
        description="Jadwal menghubungi klien lagi, lengkap dengan jam lokal mereka."
        actions={
          <Link href="/ilv-studio/jam-wilayah" className={btnGhost}>
            <Clock3 className="w-4 h-4" /> Jam Wilayah
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatTile label="Terlambat" value={overdue.length} icon={AlarmClock} tone={overdue.length ? "warn" : "default"} hint="lewat dari jadwal" />
        <StatTile label="Hari ini" value={today.length} icon={CalendarClock} hint="sampai 23.59 WIB" />
        <StatTile label="Mendatang" value={upcoming.length} icon={CalendarDays} />
        <StatTile label="Selesai" value={done.length} icon={CalendarCheck} hint="20 terakhir" tone="good" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          {overdue.length > 0 && group("Terlambat", overdue, "")}
          {group("Hari ini", today, "Tidak ada jadwal hari ini.")}
          {group("Mendatang", upcoming, "Belum ada jadwal berikutnya.")}
          {done.length > 0 && group("Baru selesai", done, "")}
        </div>
        <div className="lg:sticky lg:top-24">
          <Card title="Jadwalkan follow-up">
            <FollowUpForm />
            <p className="text-xs text-stone-500 mt-4 leading-relaxed">
              Titik hijau = jam kerja klien, kuning = pagi/malam, abu-abu = waktu tidur. Lihat pola kunjungan per negara di Jam Wilayah.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
