import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { denyIfNotAdmin } from "@/lib/admin-auth";
import { logActivity, type AuditEntity } from "@/lib/audit";
import { isNotFound, jsonError, parseId, readBody } from "@/lib/crm/server";

type Params = { params: Promise<{ id: string }> };

/**
 * Admin create / update / delete handlers for simple content tables, with
 * validation, audit logging and consistent error messages.
 */
export function crudHandlers<T>(opts: {
  schema: ZodType<T>;
  entity: AuditEntity;
  /** Indonesian noun for messages, e.g. "katalog". */
  noun: string;
  create: (data: T) => Promise<{ id: number; label: string }>;
  update: (id: number, data: T) => Promise<{ id: number; label: string }>;
  remove: (id: number) => Promise<{ id: number; label: string }>;
  /** Runs after any change (e.g. cache revalidation). */
  after?: () => void;
}) {
  const POST = async (request: Request) => {
    const denied = await denyIfNotAdmin();
    if (denied) return denied;
    const body = await readBody(request, opts.schema);
    if ("error" in body) return body.error;
    try {
      const row = await opts.create(body.data);
      opts.after?.();
      await logActivity({ action: "create", entity: opts.entity, entityId: row.id, summary: `Menambah ${opts.noun}: ${row.label}` });
      return NextResponse.json({ id: row.id }, { status: 201 });
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("USER:")) return jsonError(error.message.slice(5));
      console.error(`Failed to create ${opts.noun}:`, error);
      return jsonError(`Gagal menyimpan ${opts.noun}`, 500);
    }
  };

  const PUT = async (request: Request, { params }: Params) => {
    const denied = await denyIfNotAdmin();
    if (denied) return denied;
    const id = parseId((await params).id);
    if (!id) return jsonError(`${opts.noun} tidak ditemukan`, 404);
    const body = await readBody(request, opts.schema);
    if ("error" in body) return body.error;
    try {
      const row = await opts.update(id, body.data);
      opts.after?.();
      await logActivity({ action: "update", entity: opts.entity, entityId: id, summary: `Mengubah ${opts.noun}: ${row.label}` });
      return NextResponse.json({ id });
    } catch (error) {
      if (isNotFound(error)) return jsonError(`${opts.noun} tidak ditemukan`, 404);
      if (error instanceof Error && error.message.startsWith("USER:")) return jsonError(error.message.slice(5));
      console.error(`Failed to update ${opts.noun}:`, error);
      return jsonError(`Gagal menyimpan ${opts.noun}`, 500);
    }
  };

  const DELETE = async (_request: Request, { params }: Params) => {
    const denied = await denyIfNotAdmin();
    if (denied) return denied;
    const id = parseId((await params).id);
    if (!id) return jsonError(`${opts.noun} tidak ditemukan`, 404);
    try {
      const row = await opts.remove(id);
      opts.after?.();
      await logActivity({ action: "delete", entity: opts.entity, entityId: id, summary: `Menghapus ${opts.noun}: ${row.label}` });
      return NextResponse.json({ ok: true });
    } catch (error) {
      if (isNotFound(error)) return jsonError(`${opts.noun} tidak ditemukan`, 404);
      return jsonError(`Gagal menghapus ${opts.noun}`, 500);
    }
  };

  return { POST, PUT, DELETE };
}
