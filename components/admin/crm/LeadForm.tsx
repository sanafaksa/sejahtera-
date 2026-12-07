"use client";

import { useMemo, useState } from "react";
import { Check, Save } from "lucide-react";
import { LEAD_LABELS, LEAD_LABEL_TEXT, LEAD_SOURCES, LEAD_SOURCE_TEXT, type LeadLabel, type LeadSource } from "@/lib/crm/constants";
import { COUNTRY_CODES, COUNTRY_TIMEZONES, Field, countryLabel, inputCls } from "@/components/admin/invoice/fields";
import { btnPrimary } from "./ui";
import { useSave } from "./useSave";

export interface LeadFormValue {
  id?: number;
  name: string;
  company: string;
  email: string;
  phone: string;
  country: string;
  timezone: string;
  address: string;
  source: LeadSource;
  label: LeadLabel;
  notes: string;
}

export const blankLead: LeadFormValue = {
  name: "",
  company: "",
  email: "",
  phone: "",
  country: "",
  timezone: "",
  address: "",
  source: "manual",
  label: "new",
  notes: "",
};

export default function LeadForm({ initial }: { initial: LeadFormValue }) {
  const [v, setV] = useState(initial);
  const { save, saving, error, saved } = useSave("/api/admin/leads", initial.id, (id) => `/ilv-studio/leads/${id}`);
  const set = <K extends keyof LeadFormValue>(k: K, val: LeadFormValue[K]) => setV((p) => ({ ...p, [k]: val }));
  const zones = useMemo(() => {
    try {
      return Intl.supportedValuesOf("timeZone");
    } catch {
      return [] as string[];
    }
  }, []);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(v);
      }}
      className="space-y-4"
    >
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Nama *">
          <input value={v.name} onChange={(e) => set("name", e.target.value)} required className={inputCls} />
        </Field>
        <Field label="Perusahaan">
          <input value={v.company} onChange={(e) => set("company", e.target.value)} className={inputCls} />
        </Field>
        <Field label="Email">
          <input type="email" value={v.email} onChange={(e) => set("email", e.target.value)} className={inputCls} />
        </Field>
        <Field label="WhatsApp / telepon" hint="Dengan kode negara, mis. +61 412 345 678">
          <input value={v.phone} onChange={(e) => set("phone", e.target.value)} className={inputCls} />
        </Field>
        <Field label="Negara">
          <select
            value={v.country}
            onChange={(e) => {
              const c = e.target.value;
              setV((p) => ({ ...p, country: c, timezone: p.timezone || COUNTRY_TIMEZONES[c] || "" }));
            }}
            className={inputCls}
          >
            <option value="">—</option>
            {COUNTRY_CODES.map((c) => (
              <option key={c} value={c}>
                {countryLabel(c)} ({c})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Zona waktu" hint="Dipakai untuk jam lokal klien & jadwal follow-up">
          <select value={v.timezone} onChange={(e) => set("timezone", e.target.value)} className={inputCls}>
            <option value="">—</option>
            {zones.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Sumber prospek">
          <select value={v.source} onChange={(e) => set("source", e.target.value as LeadSource)} className={inputCls}>
            {LEAD_SOURCES.map((s) => (
              <option key={s} value={s}>
                {LEAD_SOURCE_TEXT[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Label">
          <select value={v.label} onChange={(e) => set("label", e.target.value as LeadLabel)} className={inputCls}>
            {LEAD_LABELS.map((s) => (
              <option key={s} value={s}>
                {LEAD_LABEL_TEXT[s]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Alamat">
        <textarea value={v.address} onChange={(e) => set("address", e.target.value)} rows={2} className={inputCls} />
      </Field>
      <Field label="Catatan">
        <textarea value={v.notes} onChange={(e) => set("notes", e.target.value)} rows={4} className={inputCls} />
      </Field>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={saving} className={btnPrimary}>
        {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
        {saving ? "Menyimpan…" : saved ? "Tersimpan" : initial.id ? "Simpan perubahan" : "Simpan kontak"}
      </button>
    </form>
  );
}
