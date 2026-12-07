"use client";

import { regionStatus, STATUS_LABELS, type RegionStatus } from "@/lib/clock";
import { formatClock, isValidTimeZone } from "@/lib/timezones";
import { useEffect, useState } from "react";

/** Client-only clock (null during SSR, so markup never mismatches). */
function useClientNow(intervalMs = 30_000): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

const DOT: Record<RegionStatus, string> = {
  work: "bg-emerald-500",
  edge: "bg-amber-500",
  weekend: "bg-sky-500",
  sleep: "bg-stone-400",
};

/** The contact's current local time and whether it's a good moment to reach out. */
export default function LocalTime({ timeZone, compact = false }: { timeZone: string | null; compact?: boolean }) {
  const now = useClientNow();
  if (!isValidTimeZone(timeZone) || !now) return null;
  const st = regionStatus(now, timeZone);
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-stone-600" title={`${timeZone} · ${STATUS_LABELS[st]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${DOT[st]}`} />
      <span className="tabular-nums">{formatClock(now, timeZone)}</span>
      {!compact && <span className="text-stone-400">· {STATUS_LABELS[st]}</span>}
    </span>
  );
}
