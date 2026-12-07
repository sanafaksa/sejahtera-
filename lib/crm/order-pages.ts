import { prisma } from "@/lib/prisma";
import type { InvoiceOption } from "@/components/admin/crm/OrderForm";

/** Invoices that can back an order: anything not cancelled/draft, newest first. */
export async function loadOrderInvoices(includeId?: number | null): Promise<InvoiceOption[]> {
  return prisma.invoice
    .findMany({
      where: { OR: [{ status: { in: ["sent", "paid", "overdue"] } }, ...(includeId ? [{ id: includeId }] : [])] },
      orderBy: { issueDate: "desc" },
      take: 200,
      select: { id: true, number: true, customerName: true, status: true },
    })
    .catch(() => []);
}
