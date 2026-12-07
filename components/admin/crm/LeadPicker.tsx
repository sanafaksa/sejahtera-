"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { inputCls } from "@/components/admin/invoice/fields";

export interface LeadOption {
  id: number;
  name: string;
  company: string | null;
  email?: string | null;
  phone?: string | null;
  country?: string | null;
  timezone?: string | null;
}

/** Search-as-you-type contact picker backed by /api/admin/leads. */
export default function LeadPicker({
  value,
  onChange,
  required = false,
}: {
  value: LeadOption | null;
  onChange: (lead: LeadOption | null) => void;
  required?: boolean;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<LeadOption[]>([]);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/admin/leads?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : { leads: [] }))
        .then((d) => setResults(d.leads ?? []))
        .catch(() => undefined);
    }, 200);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, open]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  if (value) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm">
        <span className="min-w-0 truncate">
          <span className="font-medium text-stone-900">{value.name}</span>
          {value.company && <span className="text-stone-500"> · {value.company}</span>}
        </span>
        <button type="button" onClick={() => onChange(null)} className="text-stone-400 hover:text-red-600" aria-label="Lepas kontak">
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div ref={box} className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Cari nama, perusahaan, email, WA…"
        required={required}
        className={`${inputCls} pl-9`}
      />
      {open && (
        <ul className="absolute z-20 mt-1 w-full max-h-64 overflow-y-auto rounded-xl border border-stone-200 bg-white shadow-lg text-sm">
          {results.length === 0 ? (
            <li className="px-3 py-2 text-stone-500">Tidak ada kontak. Tambahkan dulu di menu Leads.</li>
          ) : (
            results.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(l);
                    setOpen(false);
                    setQ("");
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-[#FDF1E3]"
                >
                  <span className="font-medium text-stone-900">{l.name}</span>
                  {l.company && <span className="text-stone-500"> · {l.company}</span>}
                  <span className="block text-xs text-stone-500">{[l.email, l.phone, l.country].filter(Boolean).join(" · ")}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
