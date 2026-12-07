import { BookOpen } from "lucide-react";
import PageHero from "@/components/PageHero";
import CatalogDownload from "@/components/content/CatalogDownload";
import { getPublicCatalogs } from "@/lib/content";
import { pageMetadata } from "@/lib/site";

export const revalidate = 600;

export const metadata = pageMetadata({
  title: "Download Our Copper Catalogue",
  description:
    "Download the Ilavioo catalogue of handcrafted copper bathtubs, basins, lighting and doors with sizes, finishes and export information.",
  path: "/catalog",
});

export default async function CatalogPage() {
  const catalogs = await getPublicCatalogs();
  return (
    <div className="bg-[#faf8f5]">
      <PageHero icon={BookOpen} crumb="Catalogue" title="Catalogues" description="Sizes, finishes and lead times for our handcrafted copper collections." />
      <section className="max-w-6xl mx-auto px-6 lg:px-8 py-16">
        {catalogs.length === 0 ? (
          <p className="text-center text-stone-600">Our new catalogue is being prepared. Contact us and we will send it directly.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {catalogs.map((c) => (
              <CatalogDownload key={c.id} catalog={{ ...c, fileUrl: c.gated ? null : c.fileUrl }} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
