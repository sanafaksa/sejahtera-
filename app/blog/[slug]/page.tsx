import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import Markdown from "@/components/content/Markdown";
import { getPublishedPost } from "@/lib/content";
import { SITE, absoluteUrl, metaDescription, pageMetadata } from "@/lib/site";

export const revalidate = 600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPublishedPost((await params).slug);
  if (!post) return { title: "Article not found", robots: { index: false } };
  return pageMetadata({
    title: post.seoTitle || post.title,
    description: post.metaDescription || post.excerpt || metaDescription(plain(post.content)),
    path: `/blog/${post.slug}`,
    images: post.coverUrl ? [{ url: post.coverUrl, alt: post.title }] : undefined,
  });
}

/** Markdown source without its markup, for descriptions. */
function plain(md: string) {
  return md.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[#*>`_]/g, "");
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default async function BlogPostPage({ params }: Props) {
  const post = await getPublishedPost((await params).slug);
  if (!post) notFound();
  return (
    <article className="bg-[#faf8f5] min-h-screen">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.metaDescription || post.excerpt || metaDescription(plain(post.content)),
          image: post.coverUrl ? [post.coverUrl] : undefined,
          datePublished: post.publishedAt?.toISOString(),
          dateModified: post.updatedAt.toISOString(),
          mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`),
          author: { "@type": "Organization", name: SITE.name },
          publisher: { "@type": "Organization", name: SITE.name },
        }}
      />
      <header className="bg-[#3E2723] text-white pt-32 sm:pt-40 pb-16">
        <div className="max-w-3xl mx-auto px-6">
          <nav className="text-sm text-white/60 mb-6">
            <Link href="/" className="hover:text-white">Home</Link> / <Link href="/blog" className="hover:text-white">Journal</Link>
          </nav>
          <h1 className="text-3xl sm:text-5xl font-semibold leading-tight">{post.title}</h1>
          {post.publishedAt && <p className="mt-4 text-white/70">{dateFmt.format(post.publishedAt)}</p>}
        </div>
      </header>
      {post.coverUrl && (
        <div className="max-w-4xl mx-auto px-6 -mt-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.coverUrl} alt={post.title} className="w-full rounded-2xl shadow-xl aspect-[16/9] object-cover" />
        </div>
      )}
      <div className="max-w-3xl mx-auto px-6 py-14 prose-copper">
        {post.excerpt && <p className="text-xl text-stone-700 leading-relaxed">{post.excerpt}</p>}
        <Markdown source={post.content} />
      </div>
      <div className="max-w-3xl mx-auto px-6 pb-20">
        <div className="rounded-2xl bg-white p-8 shadow-sm text-center">
          <p className="text-lg font-semibold text-[#3E2723]">Planning a copper piece for your project?</p>
          <p className="text-stone-600 mt-1">Tell us the size and finish — we reply with a quote within one business day.</p>
          <Link href="/contact" className="inline-block mt-5 rounded-full bg-[#A8602A] hover:bg-[#8f4f21] text-white px-6 py-3 font-semibold">
            Request a quote
          </Link>
        </div>
      </div>
    </article>
  );
}
