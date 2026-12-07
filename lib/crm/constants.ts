/** Labels, statuses and colours shared by the CRM pages (Indonesian admin). */

export const LEAD_LABELS = ["new", "hot", "warm", "cold", "customer", "repeat"] as const;
export type LeadLabel = (typeof LEAD_LABELS)[number];
export const LEAD_LABEL_TEXT: Record<LeadLabel, string> = {
  new: "Prospek baru",
  hot: "Hot lead",
  warm: "Warm",
  cold: "Cold",
  customer: "Pelanggan",
  repeat: "Repeat buyer",
};
export const LEAD_LABEL_STYLE: Record<LeadLabel, string> = {
  new: "bg-[#E6F0F8] text-[#1F5F8F]",
  hot: "bg-[#FDECEC] text-[#B42318]",
  warm: "bg-[#FDF1E3] text-[#9e5b24]",
  cold: "bg-stone-100 text-stone-600",
  customer: "bg-[#E7F4EC] text-[#1F6B45]",
  repeat: "bg-[#EFE8FB] text-[#5B3BA8]",
};

export const LEAD_SOURCES = [
  "website",
  "contact",
  "catalog",
  "whatsapp",
  "instagram",
  "email",
  "referral",
  "exhibition",
  "marketplace",
  "manual",
] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];
export const LEAD_SOURCE_TEXT: Record<LeadSource, string> = {
  website: "Website",
  contact: "Form kontak",
  catalog: "Unduh katalog",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  email: "Email",
  referral: "Referensi",
  exhibition: "Pameran",
  marketplace: "Marketplace",
  manual: "Input manual",
};

export const QUOTATION_STATUSES = ["new", "sent", "negotiation", "won", "lost"] as const;
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];
export const QUOTATION_STATUS_TEXT: Record<QuotationStatus, string> = {
  new: "Baru",
  sent: "Kirim penawaran",
  negotiation: "Negosiasi",
  won: "Deal",
  lost: "Batal",
};
export const QUOTATION_STATUS_STYLE: Record<QuotationStatus, string> = {
  new: "bg-[#E6F0F8] text-[#1F5F8F]",
  sent: "bg-[#FDF1E3] text-[#9e5b24]",
  negotiation: "bg-[#EFE8FB] text-[#5B3BA8]",
  won: "bg-[#E7F4EC] text-[#1F6B45]",
  lost: "bg-stone-100 text-stone-500",
};
/** Statuses that still count as an open deal. */
export const OPEN_QUOTATION_STATUSES: QuotationStatus[] = ["new", "sent", "negotiation"];

export const ORDER_STATUSES = ["dp", "production", "qc", "packing", "shipped", "done", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const ORDER_STATUS_TEXT: Record<OrderStatus, string> = {
  dp: "DP masuk",
  production: "Produksi",
  qc: "QC",
  packing: "Packing",
  shipped: "Dikirim",
  done: "Selesai",
  cancelled: "Dibatalkan",
};
export const ORDER_STATUS_STYLE: Record<OrderStatus, string> = {
  dp: "bg-[#E6F0F8] text-[#1F5F8F]",
  production: "bg-[#FDF1E3] text-[#9e5b24]",
  qc: "bg-[#FFF7D6] text-[#8A6100]",
  packing: "bg-[#EFE8FB] text-[#5B3BA8]",
  shipped: "bg-[#E3F5F7] text-[#16707A]",
  done: "bg-[#E7F4EC] text-[#1F6B45]",
  cancelled: "bg-stone-100 text-stone-500",
};
/** The production line in order, used for the progress bar. */
export const ORDER_FLOW: OrderStatus[] = ["dp", "production", "qc", "packing", "shipped", "done"];

export const POST_STATUSES = ["draft", "published"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export function pick<T extends string>(list: readonly T[], value: string | null | undefined, fallback: T): T {
  return (list as readonly string[]).includes(value ?? "") ? (value as T) : fallback;
}
