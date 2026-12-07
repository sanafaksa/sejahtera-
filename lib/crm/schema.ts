/** Zod validation for CRM and website-content input (server and client). */
import { z } from "zod";
import { isValidTimeZone } from "@/lib/timezones";
import {
  LEAD_LABELS,
  LEAD_SOURCES,
  ORDER_STATUSES,
  POST_STATUSES,
  QUOTATION_STATUSES,
} from "@/lib/crm/constants";

const text = (max: number) => z.string().trim().max(max);
export const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));
const email = optional(200).refine((v) => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Email tidak valid");
const country = z
  .string()
  .trim()
  .toUpperCase()
  .nullish()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^[A-Z]{2}$/.test(v), "Kode negara 2 huruf");
const timezone = z
  .string()
  .trim()
  .nullish()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || isValidTimeZone(v), "Zona waktu tidak dikenal");
const isoDate = z
  .string()
  .nullish()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Format tanggal YYYY-MM-DD");
const httpsUrl = optional(1000).refine(
  (v) => v === null || /^https:\/\//.test(v) || /^\/assets\/(?!.*\.\.)[\w./-]+$/.test(v),
  "URL harus diawali https://"
);
const money = z.coerce.number().finite().min(0).max(1e13);
const leadId = z.coerce
  .number()
  .int()
  .positive()
  .nullish()
  .transform((v) => v ?? null);

export const leadInputSchema = z
  .object({
    name: text(160).min(1, "Nama wajib diisi"),
    company: optional(160),
    email,
    phone: optional(60),
    country,
    timezone,
    address: optional(1000),
    source: z.enum(LEAD_SOURCES),
    label: z.enum(LEAD_LABELS),
    notes: optional(5000),
  })
  .refine((v) => v.email || v.phone, { message: "Isi email atau nomor WhatsApp", path: ["email"] });
export type LeadInput = z.infer<typeof leadInputSchema>;

export const quotationItemSchema = z.object({
  productId: z.coerce.number().int().positive().nullish().transform((v) => v ?? null),
  name: text(255).min(1, "Nama barang wajib diisi"),
  description: optional(2000),
  quantity: z.coerce.number().finite().positive("Jumlah harus lebih dari 0").max(1e6),
  unitPrice: money,
});
export type QuotationItem = z.infer<typeof quotationItemSchema>;

export const quotationInputSchema = z.object({
  leadId,
  title: text(200).min(1, "Judul penawaran wajib diisi"),
  status: z.enum(QUOTATION_STATUSES),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Kode mata uang 3 huruf"),
  items: z.array(quotationItemSchema).min(1, "Tambahkan minimal satu barang").max(100),
  shipping: money,
  validUntil: isoDate,
  notes: optional(3000),
  lostReason: optional(300),
});
export type QuotationInput = z.infer<typeof quotationInputSchema>;

export function quotationTotal(items: QuotationItem[], shipping: number): number {
  const sub = items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
  return Math.round((sub + shipping) * 100) / 100;
}

export const followUpInputSchema = z.object({
  leadId: z.coerce.number().int().positive("Pilih kontak"),
  dueAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Waktu tidak valid"),
  note: text(2000).min(1, "Catatan wajib diisi"),
});
export type FollowUpInput = z.infer<typeof followUpInputSchema>;

export const orderInputSchema = z.object({
  leadId,
  invoiceId: z.coerce.number().int().positive().nullish().transform((v) => v ?? null),
  title: text(200).min(1, "Judul pesanan wajib diisi"),
  status: z.enum(ORDER_STATUSES),
  courier: optional(120),
  trackingNumber: optional(120),
  shippingDocUrl: httpsUrl,
  targetDate: isoDate,
  notes: optional(3000),
});
export type OrderInput = z.infer<typeof orderInputSchema>;

export const catalogInputSchema = z.object({
  title: text(200).min(1, "Judul wajib diisi"),
  description: optional(2000),
  fileUrl: httpsUrl.refine((v) => v !== null, "File katalog wajib diisi"),
  coverUrl: httpsUrl,
  gated: z.boolean(),
  published: z.boolean(),
});
export type CatalogInput = z.infer<typeof catalogInputSchema>;

export const catalogRequestSchema = z
  .object({
    catalogId: z.coerce.number().int().positive(),
    name: text(160).min(1),
    email,
    phone: optional(60),
    country,
    // Honeypot
    website: z.string().optional(),
  })
  .refine((v) => v.email || v.phone, { message: "Email or WhatsApp is required", path: ["email"] });

export const postInputSchema = z.object({
  title: text(200).min(1, "Judul wajib diisi"),
  slug: text(200),
  excerpt: optional(320),
  content: z.string().max(100_000).min(1, "Isi artikel wajib diisi"),
  coverUrl: httpsUrl,
  status: z.enum(POST_STATUSES),
  seoTitle: optional(200),
  metaDescription: optional(320),
});
export type PostInput = z.infer<typeof postInputSchema>;

export const testimonialInputSchema = z.object({
  clientName: text(160).min(1, "Nama klien wajib diisi"),
  clientCompany: optional(160),
  country,
  projectTitle: optional(200),
  quote: text(3000).min(1, "Testimoni wajib diisi"),
  rating: z.coerce
    .number()
    .int()
    .min(1)
    .max(5)
    .nullish()
    .transform((v) => v ?? null),
  imageUrls: z.array(z.string().trim().regex(/^https:\/\//, "URL gambar harus https://")).max(12),
  published: z.boolean(),
  sortOrder: z.coerce.number().int().min(-9999).max(9999),
});
export type TestimonialInput = z.infer<typeof testimonialInputSchema>;

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}
