import { getServerSession } from "next-auth";
import type { Prisma } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type AuditEntity =
  | "product"
  | "gallery"
  | "invoice"
  | "lead"
  | "quotation"
  | "followup"
  | "order"
  | "catalog"
  | "post"
  | "testimonial"
  | "user"
  | "message";

export const AUDIT_ENTITY_TEXT: Record<AuditEntity, string> = {
  product: "Produk",
  gallery: "Galeri",
  invoice: "Invoice",
  lead: "Kontak",
  quotation: "Penawaran",
  followup: "Follow-up",
  order: "Pesanan",
  catalog: "Katalog",
  post: "Artikel",
  testimonial: "Testimoni",
  user: "Akun admin",
  message: "Pesan",
};

export const AUDIT_ACTION_TEXT: Record<string, string> = {
  create: "Membuat",
  update: "Mengubah",
  delete: "Menghapus",
  status: "Ubah status",
  convert: "Konversi",
  duplicate: "Duplikat",
};

/**
 * Record an admin action. Never throws: a failing audit write must not break
 * the action itself. Call after the change succeeded.
 */
export async function logActivity(entry: {
  action: string;
  entity: AuditEntity;
  entityId?: string | number | null;
  summary: string;
  meta?: Prisma.InputJsonValue;
}): Promise<void> {
  try {
    const session = await getServerSession(authOptions);
    await prisma.activityLog.create({
      data: {
        actorId: session?.user?.id ? String(session.user.id).slice(0, 64) : null,
        actorName: session?.user?.name?.slice(0, 160) ?? null,
        actorEmail: session?.user?.email?.slice(0, 200) ?? null,
        action: entry.action.slice(0, 24),
        entity: entry.entity,
        entityId: entry.entityId == null ? null : String(entry.entityId).slice(0, 64),
        summary: entry.summary.slice(0, 500),
        meta: entry.meta,
      },
    });
  } catch (error) {
    console.warn("Failed to write activity log:", error);
  }
}
