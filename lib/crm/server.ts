import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import type { ZodType } from "zod";
import { prisma } from "@/lib/prisma";
import { ADMIN_TZ, dateKey } from "@/lib/timezones";

export function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function isNotFound(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025";
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Parse a JSON body with a schema; returns the data or a 400 response. */
export async function readBody<T>(request: Request, schema: ZodType<T>): Promise<{ data: T } | { error: NextResponse }> {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return { error: jsonError(parsed.error.issues[0]?.message ?? "Data tidak valid") };
  return { data: parsed.data };
}

export function dateOnly(iso: string | null): Date | null {
  return iso ? new Date(`${iso}T00:00:00Z`) : null;
}

/**
 * Next sequential document number ("QUO-2026-0001", "ORD-2026-0001").
 * Shares the atomic counter table with invoices, under its own scope.
 */
export async function nextDocNumber(
  tx: Prisma.TransactionClient,
  prefix: "QUO" | "ORD",
  exists: (number: string) => Promise<boolean>
): Promise<string> {
  const year = Number(dateKey(new Date(), ADMIN_TZ).slice(0, 4));
  const scope = `${prefix}:${year}`;
  for (let i = 0; i < 1000; i++) {
    const rows = await tx.$queryRaw<Array<{ last: number }>>`
      INSERT INTO "invoice_counters" ("scope", "last") VALUES (${scope}, 1)
      ON CONFLICT ("scope") DO UPDATE SET "last" = "invoice_counters"."last" + 1
      RETURNING "last"`;
    const number = `${prefix}-${year}-${String(Number(rows[0].last)).padStart(4, "0")}`;
    if (!(await exists(number))) return number;
  }
  throw new Error(`Could not allocate a ${prefix} number`);
}

/**
 * Find a contact by email or phone, or create one. Used by the public contact
 * and catalogue forms so every enquiry lands in Leads automatically.
 */
export async function upsertLeadFromEnquiry(input: {
  name: string;
  email?: string | null;
  phone?: string | null;
  country?: string | null;
  source: string;
  note?: string;
}): Promise<number | null> {
  const email = input.email?.trim().toLowerCase() || null;
  const phone = input.phone?.trim() || null;
  if (!email && !phone) return null;
  const digits = phone?.replace(/\D/g, "") ?? "";
  const existing = await prisma.lead.findFirst({
    where: {
      OR: [
        ...(email ? [{ email: { equals: email, mode: "insensitive" as const } }] : []),
        ...(digits.length >= 6 ? [{ phone: { contains: digits.slice(-9) } }] : []),
      ],
    },
    select: { id: true, notes: true },
  });
  const stamp = `[${dateKey(new Date(), ADMIN_TZ)}] ${input.note ?? ""}`.trim();
  if (existing) {
    if (input.note) {
      await prisma.lead.update({
        where: { id: existing.id },
        data: { notes: [existing.notes, stamp].filter(Boolean).join("\n").slice(-5000) },
      });
    }
    return existing.id;
  }
  const lead = await prisma.lead.create({
    data: {
      name: input.name.slice(0, 160),
      email,
      phone,
      country: input.country ?? null,
      source: input.source,
      label: "new",
      notes: input.note ? stamp.slice(0, 5000) : null,
    },
  });
  return lead.id;
}
