"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CalendarClock, Check, Plus, RotateCcw, Trash2 } from "lucide-react";
import { regionStatus, STATUS_LABELS } from "@/lib/clock";
import { ADMIN_TZ, formatDateTime, isValidTimeZone } from "@/lib/timezones";
import { Field, inputCls } from "@/components/admin/invoice/fields";
import LeadPicker, { type LeadOption } from "./LeadPicker";
import LocalTime from "./LocalTime";
import { btnPrimary } from "./ui";

export interface FollowUpView {
  id: number;
  dueAt: string; // ISO
  note: string;
  done: boolean;
  createdBy: string | null;
  lead: { id: number; name: string; company: string | null; timezone: string | null; phone: string | null; email: string | null };
}

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Add a follow-up. With `lead` fixed it's the contact-page variant. */
export function FollowUpForm({ lead: fixedLead }: { lead?: LeadOption }) {
  const router = useRouter();
  const [lead, setLead] = useState<LeadOption | null>(fixedLead ?? null);
  const [due, setDue] = useState(() => {
    const d = new Date(Date.now() + 24 * 3600_000);
    d.setHours(9, 0, 0, 0);
    return toLocalInput(d);
  });
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dueDate = due ? new Date(due) : null;
  const tz = lead?.timezone;
  const preview =
    dueDate && !Number.isNaN(dueDate.getTime()) && isValidTimeZone(tz)
      ? `${formatDateTime(dueDate, tz)} waktu klien · ${STATUS_LABELS[regionStatus(dueDate, tz)]}`
      : null;

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!lead || !dueDate) return setError("Pilih kontak dan waktu");
        setBusy(true);
        setError(null);
        const res = await fetch("/api/admin/followups", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ leadId: lead.id, dueAt: dueDate.toISOString(), note }),
        });
        setBusy(false);
        if (!res.ok) return setError((await res.json().catch(() => ({}))).error || "Gagal menyimpan");
        setNote("");
        if (!fixedLead) setLead(null);
        router.refresh();
      }}
      className="space-y-3"
    >
      {!fixedLead && (
        <Field label="Kontak">
          <LeadPicker value={lead} onChange={setLead} />
        </Field>
      )}
      <Field label="Hubungi lagi pada (WIB)" hint={preview ?? (tz ? undefined : "Isi zona waktu kontak untuk melihat jam lokalnya")}>
        <input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} required className={inputCls} />
      </Field>
      <Field label="Catatan">
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          required
          placeholder="Mis. Minta revisi ukuran, follow-up lagi hari Senin"
          className={inputCls}
        />
      </Field>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={busy} className={btnPrimary}>
        <Plus className="w-4 h-4" /> {busy ? "Menyimpan…" : "Tambah follow-up"}
      </button>
    </form>
  );
}

export function FollowUpRow({ f, showLead = true, now }: { f: FollowUpView; showLead?: boolean; now: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const due = new Date(f.dueAt);
  const overdue = !f.done && due.getTime() < now;
  const tz = f.lead.timezone;

  const call = async (method: "PATCH" | "DELETE", body?: unknown) => {
    setBusy(true);
    await fetch(`/api/admin/followups/${f.id}`, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    }).catch(() => undefined);
    setBusy(false);
    router.refresh();
  };

  const wa = f.lead.phone ? `https://wa.me/${f.lead.phone.replace(/\D/g, "")}` : null;

  return (
    <li className={`rounded-2xl bg-white/60 p-3.5 flex gap-3 ${f.done ? "opacity-60" : ""}`}>
      <span
        className={`mt-0.5 w-9 h-9 shrink-0 rounded-xl flex items-center justify-center ${
          f.done ? "bg-[#E7F4EC] text-[#1F6B45]" : overdue ? "bg-[#FDECEC] text-[#B42318]" : "bg-[#FDF1E3] text-[#9e5b24]"
        }`}
      >
        {f.done ? <Check className="w-4 h-4" /> : <CalendarClock className="w-4 h-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
          {showLead && (
            <Link href={`/ilv-studio/leads/${f.lead.id}`} className="font-semibold text-stone-900 hover:text-[#9e5b24]">
              {f.lead.name}
              {f.lead.company && <span className="font-normal text-stone-500"> · {f.lead.company}</span>}
            </Link>
          )}
          <span className={`tabular-nums ${overdue ? "text-[#B42318] font-medium" : "text-stone-500"}`}>
            {formatDateTime(due, ADMIN_TZ)} WIB{overdue && " · terlambat"}
          </span>
          {isValidTimeZone(tz) && (
            <span className="text-xs text-stone-400">
              ({formatDateTime(due, tz)} klien)
            </span>
          )}
        </div>
        <p className="text-sm text-stone-700 mt-1 whitespace-pre-wrap">{f.note}</p>
        <div className="flex flex-wrap items-center gap-3 mt-1.5">
          {!f.done && <LocalTime timeZone={tz} />}
          {wa && !f.done && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="text-xs text-[#1F6B45] hover:underline">
              WhatsApp
            </a>
          )}
          {f.lead.email && !f.done && (
            <a href={`mailto:${f.lead.email}`} className="text-xs text-[#1F5F8F] hover:underline">
              Email
            </a>
          )}
          {f.createdBy && <span className="text-xs text-stone-400">oleh {f.createdBy}</span>}
        </div>
      </div>
      <div className="flex items-start gap-1 shrink-0">
        <button
          disabled={busy}
          onClick={() => call("PATCH", { done: !f.done })}
          title={f.done ? "Buka lagi" : "Tandai selesai"}
          className="p-2 rounded-xl text-stone-500 hover:text-[#1F6B45] hover:bg-white disabled:opacity-50"
        >
          {f.done ? <RotateCcw className="w-4 h-4" /> : <Check className="w-4 h-4" />}
        </button>
        <button
          disabled={busy}
          onClick={() => confirm("Hapus follow-up ini?") && call("DELETE")}
          title="Hapus"
          className="p-2 rounded-xl text-stone-500 hover:text-red-600 hover:bg-white disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </li>
  );
}
