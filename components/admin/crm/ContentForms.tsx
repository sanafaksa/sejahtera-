"use client";

import { useState } from "react";
import { Check, Plus, Save, Star, X } from "lucide-react";
import { COUNTRY_CODES, Field, Toggle, countryLabel, inputCls } from "@/components/admin/invoice/fields";
import { slugify } from "@/lib/crm/schema";
import UploadField from "./UploadField";
import { Card, btnPrimary } from "./ui";
import { useSave } from "./useSave";

function SaveBar({ saving, saved, error, isNew, label }: { saving: boolean; saved: boolean; error: string | null; isNew: boolean; label: string }) {
  return (
    <div className="space-y-2">
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={saving} className={btnPrimary}>
        {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
        {saving ? "Menyimpan…" : saved ? "Tersimpan" : isNew ? label : "Simpan perubahan"}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
export interface CatalogFormValue {
  id?: number;
  title: string;
  description: string;
  fileUrl: string;
  coverUrl: string;
  gated: boolean;
  published: boolean;
}

export function CatalogForm({ initial }: { initial: CatalogFormValue }) {
  const [v, setV] = useState(initial);
  const { save, saving, error, saved } = useSave("/api/admin/catalogs", initial.id, (id) => `/ilv-studio/katalog/${id}`);
  const set = <K extends keyof CatalogFormValue>(k: K, val: CatalogFormValue[K]) => setV((p) => ({ ...p, [k]: val }));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(v);
      }}
    >
      <Card>
        <div className="space-y-4">
          <Field label="Judul *">
            <input value={v.title} onChange={(e) => set("title", e.target.value)} required placeholder="Ilavioo Copper Bathtub Catalogue 2026" className={inputCls} />
          </Field>
          <Field label="Deskripsi">
            <textarea rows={3} value={v.description} onChange={(e) => set("description", e.target.value)} className={inputCls} />
          </Field>
          <Field label="File PDF *" hint="Upload maks. 4 MB, atau tempel link (Google Drive, Dropbox, dll.) untuk file lebih besar">
            <UploadField kind="catalog" accept="application/pdf" value={v.fileUrl} onChange={(u) => set("fileUrl", u)} />
          </Field>
          <Field label="Cover (opsional)">
            <UploadField kind="content" accept="image/png,image/jpeg,image/webp" value={v.coverUrl} onChange={(u) => set("coverUrl", u)} />
          </Field>
          <div className="flex flex-col gap-2">
            <Toggle checked={v.gated} onChange={(x) => set("gated", x)} label="Minta nama + email/WhatsApp sebelum unduh (otomatis masuk Leads)" />
            <Toggle checked={v.published} onChange={(x) => set("published", x)} label="Tampilkan di halaman /catalog" />
          </div>
          <SaveBar saving={saving} saved={saved} error={error} isNew={!initial.id} label="Simpan katalog" />
        </div>
      </Card>
    </form>
  );
}

// ---------------------------------------------------------------------------
export interface PostFormValue {
  id?: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverUrl: string;
  status: "draft" | "published";
  seoTitle: string;
  metaDescription: string;
}

export function PostForm({ initial }: { initial: PostFormValue }) {
  const [v, setV] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(!!initial.id);
  const { save, saving, error, saved } = useSave("/api/admin/posts", initial.id, (id) => `/ilv-studio/artikel/${id}`);
  const set = <K extends keyof PostFormValue>(k: K, val: PostFormValue[K]) => setV((p) => ({ ...p, [k]: val }));
  const words = v.content.trim() ? v.content.trim().split(/\s+/).length : 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(v);
      }}
      className="grid lg:grid-cols-3 gap-6 items-start"
    >
      <div className="lg:col-span-2 space-y-6">
        <Card>
          <div className="space-y-4">
            <Field label="Judul *">
              <input
                value={v.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setV((p) => ({ ...p, title, slug: slugTouched ? p.slug : slugify(title) }));
                }}
                required
                className={`${inputCls} text-lg font-medium`}
              />
            </Field>
            <Field label="Slug (URL)" hint={`/blog/${v.slug || "…"}`}>
              <input
                value={v.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", e.target.value);
                }}
                className={inputCls}
              />
            </Field>
            <Field label="Ringkasan" hint="1–2 kalimat, tampil di daftar artikel">
              <textarea rows={2} maxLength={320} value={v.excerpt} onChange={(e) => set("excerpt", e.target.value)} className={inputCls} />
            </Field>
            <Field
              label="Isi artikel *"
              hint={`${words} kata · Format: baris kosong = paragraf baru, ## Judul bagian, ### Sub-judul, - daftar, **tebal**, [teks](https://link)`}
            >
              <textarea rows={22} value={v.content} onChange={(e) => set("content", e.target.value)} required className={`${inputCls} font-mono text-[13px] leading-relaxed`} />
            </Field>
          </div>
        </Card>
      </div>
      <div className="space-y-6 lg:sticky lg:top-24">
        <Card title="Publikasi">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-1.5">
              {(["draft", "published"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => set("status", s)}
                  className={`rounded-xl px-3 py-2 text-sm ${v.status === s ? "admin-chip text-white font-medium" : "bg-white/60 text-stone-600 hover:bg-white"}`}
                >
                  {s === "draft" ? "Draf" : "Terbit"}
                </button>
              ))}
            </div>
            <Field label="Gambar cover">
              <UploadField kind="content" accept="image/png,image/jpeg,image/webp" value={v.coverUrl} onChange={(u) => set("coverUrl", u)} />
            </Field>
            <SaveBar saving={saving} saved={saved} error={error} isNew={!initial.id} label="Simpan artikel" />
          </div>
        </Card>
        <Card title="SEO">
          <div className="space-y-4">
            <Field label="SEO title" hint={`${(v.seoTitle || v.title).length}/60 karakter`}>
              <input value={v.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} placeholder={v.title} className={inputCls} />
            </Field>
            <Field label="Meta description" hint={`${(v.metaDescription || v.excerpt).length}/158 karakter`}>
              <textarea rows={3} maxLength={320} value={v.metaDescription} onChange={(e) => set("metaDescription", e.target.value)} placeholder={v.excerpt} className={inputCls} />
            </Field>
          </div>
        </Card>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
export interface TestimonialFormValue {
  id?: number;
  clientName: string;
  clientCompany: string;
  country: string;
  projectTitle: string;
  quote: string;
  rating: number | null;
  imageUrls: string[];
  published: boolean;
  sortOrder: number;
}

export function TestimonialForm({ initial }: { initial: TestimonialFormValue }) {
  const [v, setV] = useState(initial);
  const [newImage, setNewImage] = useState("");
  const { save, saving, error, saved } = useSave("/api/admin/testimonials", initial.id, (id) => `/ilv-studio/testimoni/${id}`);
  const set = <K extends keyof TestimonialFormValue>(k: K, val: TestimonialFormValue[K]) => setV((p) => ({ ...p, [k]: val }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(v);
      }}
    >
      <Card>
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Nama klien *">
              <input value={v.clientName} onChange={(e) => set("clientName", e.target.value)} required className={inputCls} />
            </Field>
            <Field label="Perusahaan / hotel">
              <input value={v.clientCompany} onChange={(e) => set("clientCompany", e.target.value)} className={inputCls} />
            </Field>
            <Field label="Negara">
              <select value={v.country} onChange={(e) => set("country", e.target.value)} className={inputCls}>
                <option value="">—</option>
                {COUNTRY_CODES.map((c) => (
                  <option key={c} value={c}>
                    {countryLabel(c)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Nama proyek">
              <input value={v.projectTitle} onChange={(e) => set("projectTitle", e.target.value)} placeholder="Copper bathtubs for a boutique resort" className={inputCls} />
            </Field>
          </div>
          <Field label="Testimoni *">
            <textarea rows={4} value={v.quote} onChange={(e) => set("quote", e.target.value)} required className={inputCls} />
          </Field>
          <Field label="Rating">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((r) => (
                <button key={r} type="button" onClick={() => set("rating", v.rating === r ? null : r)} aria-label={`${r} bintang`}>
                  <Star className={`w-6 h-6 ${v.rating && r <= v.rating ? "fill-amber-400 text-amber-400" : "text-stone-300"}`} />
                </button>
              ))}
            </div>
          </Field>
          <Field label="Foto hasil proyek">
            <div className="space-y-2">
              {v.imageUrls.length > 0 && (
                <ul className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {v.imageUrls.map((u, i) => (
                    <li key={u + i} className="relative aspect-square rounded-xl overflow-hidden bg-stone-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={u} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => set("imageUrls", v.imageUrls.filter((_, j) => j !== i))}
                        className="absolute top-1 right-1 p-1 rounded-full bg-white/90 text-stone-600 hover:text-red-600"
                        aria-label="Hapus foto"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex gap-2 items-start">
                <div className="flex-1">
                  <UploadField kind="content" accept="image/png,image/jpeg,image/webp" value={newImage} onChange={setNewImage} />
                </div>
                <button
                  type="button"
                  disabled={!/^https:\/\//.test(newImage)}
                  onClick={() => {
                    set("imageUrls", [...v.imageUrls, newImage]);
                    setNewImage("");
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#A8602A] text-[#A8602A] px-3 py-2 text-sm disabled:opacity-40"
                >
                  <Plus className="w-4 h-4" /> Tambah
                </button>
              </div>
            </div>
          </Field>
          <div className="flex flex-wrap items-center gap-6">
            <Toggle checked={v.published} onChange={(x) => set("published", x)} label="Tampilkan di website (/projects)" />
            <label className="inline-flex items-center gap-2 text-sm text-stone-700">
              Urutan
              <input type="number" value={v.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value) || 0)} className={`${inputCls} w-20`} />
            </label>
          </div>
          <SaveBar saving={saving} saved={saved} error={error} isNew={!initial.id} label="Simpan testimoni" />
        </div>
      </Card>
    </form>
  );
}
