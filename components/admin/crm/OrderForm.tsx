"use client";

import { useState } from "react";
import { Check, Save } from "lucide-react";
import { ORDER_FLOW, ORDER_STATUS_TEXT, type OrderStatus } from "@/lib/crm/constants";
import { Field, inputCls } from "@/components/admin/invoice/fields";
import LeadPicker, { type LeadOption } from "./LeadPicker";
import UploadField from "./UploadField";
import { Card, btnPrimary } from "./ui";
import { useSave } from "./useSave";

export interface InvoiceOption {
  id: number;
  number: string;
  customerName: string;
  status: string;
}

export interface OrderFormValue {
  id?: number;
  lead: LeadOption | null;
  invoiceId: number | null;
  title: string;
  status: OrderStatus;
  courier: string;
  trackingNumber: string;
  shippingDocUrl: string;
  targetDate: string;
  notes: string;
}

export default function OrderForm({ initial, invoices }: { initial: OrderFormValue; invoices: InvoiceOption[] }) {
  const [v, setV] = useState(initial);
  const { save, saving, error, saved } = useSave("/api/admin/orders", initial.id, (id) => `/ilv-studio/pesanan/${id}`);
  const set = <K extends keyof OrderFormValue>(k: K, val: OrderFormValue[K]) => setV((p) => ({ ...p, [k]: val }));
  const stepIndex = ORDER_FLOW.indexOf(v.status);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save({
          leadId: v.lead?.id ?? null,
          invoiceId: v.invoiceId,
          title: v.title,
          status: v.status,
          courier: v.courier,
          trackingNumber: v.trackingNumber,
          shippingDocUrl: v.shippingDocUrl,
          targetDate: v.targetDate || null,
          notes: v.notes,
        });
      }}
      className="space-y-6"
    >
      <Card title="Progres">
        <ol className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {ORDER_FLOW.map((s, i) => {
            const reached = v.status !== "cancelled" && i <= stepIndex;
            return (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => set("status", s)}
                  className={`w-full rounded-xl px-2 py-2.5 text-xs sm:text-sm transition-colors ${
                    v.status === s ? "admin-chip text-white font-semibold" : reached ? "bg-[#FDF1E3] text-[#9e5b24]" : "bg-white/60 text-stone-500 hover:bg-white"
                  }`}
                >
                  <span className="block text-[10px] opacity-70">{i + 1}</span>
                  {ORDER_STATUS_TEXT[s]}
                </button>
              </li>
            );
          })}
        </ol>
        <label className="inline-flex items-center gap-2 mt-3 text-sm text-stone-600">
          <input
            type="checkbox"
            className="accent-[#A8602A]"
            checked={v.status === "cancelled"}
            onChange={(e) => set("status", e.target.checked ? "cancelled" : "dp")}
          />
          Pesanan dibatalkan
        </label>
      </Card>

      <Card title="Detail pesanan">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Judul *" className="sm:col-span-2">
            <input value={v.title} onChange={(e) => set("title", e.target.value)} required placeholder="Mis. 2 copper bathtub – Villa Uluwatu" className={inputCls} />
          </Field>
          <Field label="Invoice" hint="Pilih invoice yang sudah dibayar (DP / lunas)">
            <select value={v.invoiceId ?? ""} onChange={(e) => set("invoiceId", e.target.value ? Number(e.target.value) : null)} className={inputCls}>
              <option value="">—</option>
              {invoices.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.number} · {i.customerName}
                  {i.status === "paid" ? " (lunas)" : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Kontak" hint="Kosongkan untuk mengambil dari invoice">
            <LeadPicker value={v.lead} onChange={(l) => set("lead", l)} />
          </Field>
          <Field label="Target selesai / kirim">
            <input type="date" value={v.targetDate} onChange={(e) => set("targetDate", e.target.value)} className={inputCls} />
          </Field>
        </div>
      </Card>

      <Card title="Pengiriman">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Ekspedisi / forwarder">
            <input value={v.courier} onChange={(e) => set("courier", e.target.value)} placeholder="DHL, FedEx, kargo laut…" className={inputCls} />
          </Field>
          <Field label="Nomor resi / B/L">
            <input value={v.trackingNumber} onChange={(e) => set("trackingNumber", e.target.value)} className={inputCls} />
          </Field>
          <Field label="Dokumen pengiriman" className="sm:col-span-2" hint="PDF atau foto (maks. 4 MB), atau tempel link">
            <UploadField kind="document" accept="application/pdf,image/png,image/jpeg,image/webp" value={v.shippingDocUrl} onChange={(u) => set("shippingDocUrl", u)} />
          </Field>
          <Field label="Catatan" className="sm:col-span-2">
            <textarea rows={3} value={v.notes} onChange={(e) => set("notes", e.target.value)} className={inputCls} />
          </Field>
        </div>
      </Card>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={saving} className={btnPrimary}>
        {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
        {saving ? "Menyimpan…" : saved ? "Tersimpan" : initial.id ? "Simpan perubahan" : "Buat pesanan"}
      </button>
    </form>
  );
}
