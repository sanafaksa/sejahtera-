import { NextResponse } from "next/server";
import { denyIfNotAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { ADMIN_TZ, addDays, dateKey, startOfZonedDay } from "@/lib/timezones";

/** Sidebar counters: unread messages and follow-ups due by the end of today (WIB). */
export async function GET() {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;
  const endOfToday = startOfZonedDay(addDays(dateKey(new Date(), ADMIN_TZ), 1), ADMIN_TZ);
  const [unread, followUps] = await Promise.all([
    prisma.contactMessage.count({ where: { read: false } }).catch(() => 0),
    prisma.followUp.count({ where: { done: false, dueAt: { lt: endOfToday } } }).catch(() => 0),
  ]);
  return NextResponse.json({ unread, followUps });
}
