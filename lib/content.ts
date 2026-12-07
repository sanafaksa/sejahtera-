/** Public reads for blog posts, catalogues and testimonials (DB errors give empty lists). */
import { prisma } from "@/lib/prisma";

// Pages that use these set `revalidate`, and admin saves call revalidatePath.
export async function getPublishedPosts() {
  return prisma.post
    .findMany({
      where: { status: "published" },
      orderBy: { publishedAt: "desc" },
      select: { id: true, title: true, slug: true, excerpt: true, coverUrl: true, publishedAt: true, updatedAt: true },
    })
    .catch(() => []);
}

export async function getPublishedPost(slug: string) {
  return prisma.post.findFirst({ where: { slug, status: "published" } }).catch(() => null);
}

export async function getPublicCatalogs() {
  return prisma.catalogFile
    .findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, description: true, coverUrl: true, gated: true, fileUrl: true },
    })
    .catch(() => []);
}

export async function getPublishedTestimonials() {
  return prisma.testimonial
    .findMany({ where: { published: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] })
    .catch(() => []);
}
