import Link from "next/link";
import { Newspaper } from "lucide-react";
import PageHero from "@/components/PageHero";
import { getPublishedPosts } from "@/lib/content";
import { pageMetadata } from "@/lib/site";

export const revalidate = 600;

export const metadata = pageMetadata({
  title: "Journal: Copper Craft, Care & Design Guides",
  description:
    "Guides and stories from our Boyolali workshop: choosing a copper bathtub, caring for patina, finishes, sizing and shipping handcrafted copper worldwide.",
  path: "/blog",
});

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default async function BlogIndexPage() {
  const posts = await getPublishedPosts();
  return (
    <div className="bg-[#faf8f5]">
      <PageHero icon={Newspaper} crumb="Journal" title="Journal" description="Guides, care tips and stories from our copper workshop in Boyolali." />
      <section className="max-w-6xl mx-auto px-6 lg:px-8 py-16">
        {posts.length === 0 ? (
          <p className="text-center text-stone-600">New articles are on their way.</p>
        ) : (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {posts.map((p) => (
              <li key={p.id}>
                <Link href={`/blog/${p.slug}`} className="group block h-full rounded-2xl bg-white shadow-sm hover:shadow-xl transition-shadow overflow-hidden">
                  <div className="aspect-[16/10] bg-[#efe4d6] overflow-hidden">
                    {p.coverUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.coverUrl} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                    )}
                  </div>
                  <div className="p-6">
                    {p.publishedAt && <p className="text-xs uppercase tracking-wider text-[#A8602A] mb-2">{dateFmt.format(p.publishedAt)}</p>}
                    <h2 className="text-xl font-semibold text-[#3E2723] group-hover:text-[#A8602A] transition-colors">{p.title}</h2>
                    {p.excerpt && <p className="text-stone-600 mt-2 line-clamp-3">{p.excerpt}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
