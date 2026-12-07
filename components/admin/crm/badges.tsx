import {
  LEAD_LABEL_STYLE,
  LEAD_LABEL_TEXT,
  ORDER_STATUS_STYLE,
  ORDER_STATUS_TEXT,
  QUOTATION_STATUS_STYLE,
  QUOTATION_STATUS_TEXT,
  type LeadLabel,
  type OrderStatus,
  type QuotationStatus,
} from "@/lib/crm/constants";
import { Pill } from "./ui";

export function LeadLabelBadge({ label }: { label: string }) {
  const l = label as LeadLabel;
  return <Pill className={LEAD_LABEL_STYLE[l] ?? "bg-stone-100 text-stone-600"}>{LEAD_LABEL_TEXT[l] ?? label}</Pill>;
}
export function QuotationBadge({ status }: { status: string }) {
  const s = status as QuotationStatus;
  return <Pill className={QUOTATION_STATUS_STYLE[s] ?? "bg-stone-100"}>{QUOTATION_STATUS_TEXT[s] ?? status}</Pill>;
}
export function OrderBadge({ status }: { status: string }) {
  const s = status as OrderStatus;
  return <Pill className={ORDER_STATUS_STYLE[s] ?? "bg-stone-100"}>{ORDER_STATUS_TEXT[s] ?? status}</Pill>;
}
