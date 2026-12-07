import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { crudHandlers } from "@/lib/crm/crud";
import { catalogInputSchema, postInputSchema, slugify, testimonialInputSchema, type PostInput } from "@/lib/crm/schema";

export const catalogHandlers = crudHandlers({
  schema: catalogInputSchema,
  entity: "catalog",
  noun: "katalog",
  create: async (d) => {
    const r = await prisma.catalogFile.create({ data: { ...d, fileUrl: d.fileUrl! } });
    return { id: r.id, label: r.title };
  },
  update: async (id, d) => {
    const r = await prisma.catalogFile.update({ where: { id }, data: { ...d, fileUrl: d.fileUrl! } });
    return { id: r.id, label: r.title };
  },
  remove: async (id) => {
    const r = await prisma.catalogFile.delete({ where: { id } });
    return { id: r.id, label: r.title };
  },
  after: () => revalidatePath("/catalog"),
});

async function postData(d: PostInput, id?: number) {
  const slug = slugify(d.slug || d.title);
  if (!slug) throw new Error("USER:Slug tidak valid");
  const taken = await prisma.post.findUnique({ where: { slug }, select: { id: true } });
  if (taken && taken.id !== id) throw new Error("USER:Slug sudah dipakai artikel lain");
  const prev = id ? await prisma.post.findUnique({ where: { id }, select: { publishedAt: true } }) : null;
  return {
    ...d,
    slug,
    publishedAt: d.status === "published" ? (prev?.publishedAt ?? new Date()) : (prev?.publishedAt ?? null),
  };
}

export const postHandlers = crudHandlers({
  schema: postInputSchema,
  entity: "post",
  noun: "artikel",
  create: async (d) => {
    const r = await prisma.post.create({ data: await postData(d) });
    return { id: r.id, label: r.title };
  },
  update: async (id, d) => {
    const r = await prisma.post.update({ where: { id }, data: await postData(d, id) });
    return { id: r.id, label: r.title };
  },
  remove: async (id) => {
    const r = await prisma.post.delete({ where: { id } });
    return { id: r.id, label: r.title };
  },
  after: () => {
    revalidatePath("/blog");
    revalidatePath("/blog/[slug]", "page");
    revalidatePath("/sitemap.xml");
  },
});

export const testimonialHandlers = crudHandlers({
  schema: testimonialInputSchema,
  entity: "testimonial",
  noun: "testimoni",
  create: async (d) => {
    const r = await prisma.testimonial.create({ data: d });
    return { id: r.id, label: r.clientName };
  },
  update: async (id, d) => {
    const r = await prisma.testimonial.update({ where: { id }, data: d });
    return { id: r.id, label: r.clientName };
  },
  remove: async (id) => {
    const r = await prisma.testimonial.delete({ where: { id } });
    return { id: r.id, label: r.clientName };
  },
  after: () => revalidatePath("/projects"),
});
