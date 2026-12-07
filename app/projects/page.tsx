import { Quote, Star } from "lucide-react";
import PageHero from "@/components/PageHero";
import Flag from "@/components/admin/stats/Flag";
import { getPublishedTestimonials } from "@/lib/content";
import { pageMetadata } from "@/lib/site";

export const revalidate = 600;

export const metadata = pageMetadata({
  title: "Projects & Client Reviews",
  description:
    "Hotels, villas and homes around the world with Ilavioo handcrafted copper bathtubs, basins and lighting — in our clients' own words.",
  path: "/projects",
});

export default async function ProjectsPage() {
  const items = await getPublishedTestimonials();
  return (
    <div className="bg-[#faf8f5]">
      <PageHero icon={Quote} crumb="Projects" title="Projects & Reviews" description="Copper pieces from our Boyolali workshop, installed in homes, villas and hotels worldwide." />
      <section className="max-w-6xl mx-auto px-6 lg:px-8 py-16">
        {items.length === 0 ? (
          <p className="text-center text-stone-600">Project stories are coming soon.</p>
        ) : (
          <ul className="grid md:grid-cols-2 gap-8">
            {items.map((t) => (
              <li key={t.id} className="rounded-2xl bg-white shadow-sm overflow-hidden flex flex-col">
                {t.imageUrls.length > 0 && (
                  <div className={`grid gap-1 ${t.imageUrls.length > 1 ? "grid-cols-2" : ""}`}>
                    {t.imageUrls.slice(0, 2).map((u) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={u} src={u} alt={t.projectTitle ?? `Project for ${t.clientName}`} loading="lazy" className="w-full aspect-[4/3] object-cover" />
                    ))}
                  </div>
                )}
                <div className="p-7 flex-1 flex flex-col">
                  {t.projectTitle && <h2 className="text-lg font-semibold text-[#3E2723] mb-2">{t.projectTitle}</h2>}
                  {t.rating && (
                    <p className="flex mb-3" aria-label={`${t.rating} out of 5`}>
                      {Array.from({ length: t.rating }, (_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                      ))}
                    </p>
                  )}
                  <blockquote className="text-stone-700 leading-relaxed">“{t.quote}”</blockquote>
                  <p className="mt-auto pt-5 text-sm font-medium text-[#3E2723] inline-flex items-center gap-2">
                    {t.country && <Flag code={t.country} />}
                    {t.clientName}
                    {t.clientCompany && <span className="font-normal text-stone-500">· {t.clientCompany}</span>}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
