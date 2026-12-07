import type { Prisma } from "@prisma/client";
import type { OrderStatus } from "@/lib/crm/constants";

export interface OrderHistoryEntry {
  status: OrderStatus;
  at: string; // ISO
  by: string | null;
}

export function readHistory(value: Prisma.JsonValue): OrderHistoryEntry[] {
  return Array.isArray(value) ? (value as unknown as OrderHistoryEntry[]).filter((h) => h && typeof h.status === "string") : [];
}
