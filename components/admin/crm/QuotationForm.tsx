"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRightLeft, Check, Plus, Save, Trash2 } from "lucide-react";
import { CURRENCIES, formatMoney } from "@/lib/invoice/calc";
import { QUOTATION_STATUSES, QUOTATION_STATUS_TEXT, type QuotationStatus } from "@/lib/crm/constants";
import type { CatalogProduct } from "@/components/admin/invoice/InvoiceForm";
import { Field, inputCls } from "@/components/admin/invoice/fields";
import LeadPicker, { type LeadOption } from "./LeadPicker";
import { Card, btnGhost, btnPrimary } from "./ui";
import { useSave } from "./useSave";

export interface QuotationItemValue {
  productId: number | null;
  name: string;
  description: string | null;
  quantity: number;
  unitPrice: number;
}

export interface QuotationFormValue {
  id?: number;
  number?: string;
  lead: LeadOption | null;
  title: string;
  status: QuotationStatus;
  currency: string;
  items: QuotationItemValue[];
  shipping: number;
  validUntil: string;
  notes: string;
  lostReason: string;
  invoiceId?: number | null;
  invoiceNumber?: string | null;
}

const emptyItem = (): QuotationItemValue => ({ productId: null, name: "", description: null, quantity: 1, unitPrice: 0 });
const n = (v: string) => (v === "" ? 0 : Number(v));

export default function QuotationForm({ initial, products }: { initial: QuotationFormValue; products: CatalogProduct[] }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [converting, setConverting] = useState(false);
  const [convertError, setConvertError] = useState<string | null>(null);
  const { save, saving, error, saved } = useSave("/api/admin/quotations", initial.id, (id) => `/ilv-studio/penawaran/${id}`);
  const set = <K extends keyof QuotationFormValue>(k: K, val: QuotationFormValue[K]) => setV((p) => ({ ...p, [k]: val }));
  const setItem = (i: number, patch: Partial<QuotationItemValue>) =>
    setV((p) => ({ ...p, items: p.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) }));

  const subtotal = v.items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
  const total = subtotal + v.shipping;
  const fmt = (x: number) => formatMoney(x, v.currency, "id");

  const payload = () => ({
    leadId: v.lead?.id ?? null,
    title: v.title,
    status: v.status,
    currency: v.currency,
    items: v.items,
    shipping: v.shipping,
    validUntil: v.validUntil || null,
    notes: v.notes,
    lostReason: v.status === "lost" ? v.lostReason : null,
  });

  const convert = async () => {
    if (!initial.id) return;
    if (!confirm("Simpan penawaran lalu buat invoice draf dari data ini?")) return;
    setConverting(true);
    setConvertError(null);
    const ok = await save(payload());
    if (!ok) {
      setConverting(false);
      return;
    }
    const res = await fetch(`/api/admin/quotations/${initial.id}/convert`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setConverting(false);
    if (!res.ok) return setConvertError(data.error || "Gagal membuat invoice");
    router.push(`/ilv-studio/invoice/${data.invoiceId}`);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(payload());
      }}
      className="grid lg:grid-cols-3 gap-6 items-start"
    >
      <div className="lg:col-span-2 space-y-6">
        <Card title="Permintaan">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Kontak" className="sm:col-span-2" hint="Wajib diisi sebelum dikonversi jadi invoice">
              <LeadPicker value={v.lead} onChange={(l) => set("lead", l)} />
            </Field>
            <Field label="Judul *" className="sm:col-span-2">
              <input
                value={v.title}
                onChange={(e) => set("title", e.target.value)}
                required
                placeholder="Mis. 2 copper bathtub hammered untuk villa di Bali"
                className={inputCls}
              />
            </Field>
            <Field label="Mata uang">
              <select value={v.currency} onChange={(e) => set("currency", e.target.value)} className={inputCls}>
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Berlaku sampai">
              <input type="date" value={v.validUntil} onChange={(e) => set("validUntil", e.target.value)} className={inputCls} />
            </Field>
          </div>
        </Card>

        <Card
          title="Barang"
          action={
            <button
              type="button"
              onClick={() => set("items", [...v.items, emptyItem()])}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#A8602A] text-[#A8602A] px-3 py-1.5 text-sm font-medium hover:bg-amber-50"
            >
              <Plus className="w-4 h-4" /> Tambah barang
            </button>
          }
        >
          <ol className="space-y-3">
            {v.items.map((it, i) => (
              <li key={i} className="rounded-2xl bg-white/60 p-4 space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <Field label="Dari katalog">
                    <select
                      className={inputCls}
                      value={it.productId ?? ""}
                      onChange={(e) => {
                        const p = products.find((x) => x.id === Number(e.target.value));
                        setItem(
                          i,
                          p
                            ? { productId: p.id, name: p.name, description: it.description ?? p.description?.slice(0, 300) ?? null, unitPrice: p.price ?? it.unitPrice }
                            : { productId: null }
                        );
                      }}
                    >
                      <option value="">Isi manual</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                          {p.priceText ? ` — ${p.priceText}` : ""}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Nama barang *">
                    <input className={inputCls} value={it.name} required onChange={(e) => setItem(i, { name: e.target.value })} />
                  </Field>
                  <Field label="Deskripsi / ukuran" className="sm:col-span-2">
                    <textarea rows={2} className={inputCls} value={it.description ?? ""} onChange={(e) => setItem(i, { description: e.target.value || null })} />
                  </Field>
                </div>
                <div className="grid grid-cols-3 gap-3 items-end">
                  <Field label="Qty">
                    <input type="number" min={0} step="any" className={inputCls} value={it.quantity} onChange={(e) => setItem(i, { quantity: n(e.target.value) })} />
                  </Field>
                  <Field label={`Harga (${v.currency})`}>
                    <input type="number" min={0} step="any" className={inputCls} value={it.unitPrice} onChange={(e) => setItem(i, { unitPrice: n(e.target.value) })} />
                  </Field>
                  <div className="flex items-center justify-between gap-2 pb-2">
                    <span className="text-sm font-medium tabular-nums">{fmt(it.quantity * it.unitPrice)}</span>
                    {v.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => set("items", v.items.filter((_, j) => j !== i))}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-red-600"
                        aria-label="Hapus barang"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <Card title="Catatan">
          <textarea
            rows={4}
            value={v.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Konteks negosiasi, spesifikasi khusus, termin pembayaran…"
            className={inputCls}
          />
        </Card>
      </div>

      <div className="space-y-6 lg:sticky lg:top-24">
        <Card title="Status">
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-1.5">
              {QUOTATION_STATUSES.map((s, i) => (
                <label
                  key={s}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm cursor-pointer ${
                    v.status === s ? "admin-chip text-white font-medium" : "bg-white/60 text-stone-700 hover:bg-white"
                  }`}
                >
                  <input type="radio" name="status" className="sr-only" checked={v.status === s} onChange={() => set("status", s)} />
                  <span className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center ${v.status === s ? "bg-white/25" : "bg-stone-100"}`}>
                    {i + 1}
                  </span>
                  {QUOTATION_STATUS_TEXT[s]}
                </label>
              ))}
            </div>
            {v.status === "lost" && (
              <Field label="Alasan batal">
                <input value={v.lostReason} onChange={(e) => set("lostReason", e.target.value)} className={inputCls} placeholder="Harga, waktu produksi, …" />
              </Field>
            )}
          </div>
        </Card>

        <Card title="Ringkasan">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-500">Subtotal</dt>
              <dd className="tabular-nums">{fmt(subtotal)}</dd>
            </div>
            <div className="flex justify-between items-center gap-3">
              <dt className="text-stone-500">Ongkir</dt>
              <dd>
                <input type="number" min={0} step="any" value={v.shipping} onChange={(e) => set("shipping", n(e.target.value))} className={`${inputCls} w-32 text-right`} />
              </dd>
            </div>
            <div className="flex justify-between border-t border-stone-900/10 pt-2 text-base font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums">{fmt(total)}</dd>
            </div>
          </dl>
          {error && <p className="text-sm text-red-600 mt-3">{error}</p>}
          <button disabled={saving || converting} className={`${btnPrimary} w-full mt-4`}>
            {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saving ? "Menyimpan…" : saved ? "Tersimpan" : "Simpan penawaran"}
          </button>
          {initial.id &&
            (v.invoiceId ? (
              <Link href={`/ilv-studio/invoice/${v.invoiceId}`} className={`${btnGhost} w-full mt-2`}>
                Lihat invoice {v.invoiceNumber}
              </Link>
            ) : (
              <button type="button" onClick={convert} disabled={saving || converting || !v.lead} className={`${btnGhost} w-full mt-2`} title={v.lead ? undefined : "Pilih kontak dulu"}>
                <ArrowRightLeft className="w-4 h-4" /> {converting ? "Membuat invoice…" : "Deal → buat invoice"}
              </button>
            ))}
          {convertError && <p className="text-sm text-red-600 mt-2">{convertError}</p>}
        </Card>
      </div>
    </form>
  );
}
