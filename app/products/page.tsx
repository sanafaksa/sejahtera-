import { getProductList } from "@/lib/public-data";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import CollectionNav from "@/components/CollectionNav";
import { SITE, absoluteUrl, webPageStructuredData } from "@/lib/site";
import ProductCard from "@/components/ProductCard";
import FadeInView from "@/components/animations/FadeInView";
import StaggerContainer, {
  StaggerItem,
} from "@/components/animations/StaggerContainer";
import ProductsFilter from "@/components/products/ProductsFilter";
import PageHero from "@/components/PageHero";
import { Suspense } from "react";
import { Package, Sparkles } from "lucide-react";
import Link from "next/link";
import HeroBackdrop from "@/components/HeroBackdrop";

// Dynamic because of searchParams; data itself comes from the tagged cache.
export const dynamic = "force-dynamic";

interface SearchParams {
  search?: string;
  sort?: string;
}

async function getProducts(searchParams: SearchParams) {
  try {
    return await getProductList(
      (searchParams.search ?? "").trim(),
      searchParams.sort ?? "newest"
    );
  } catch (error) {
    console.error("Error fetching products:", error);
    return [];
  }
}

const PRODUCTS_TITLE = "Copper Craftsmanship & Handcrafted Copper Products";
const PRODUCTS_DESCRIPTION =
  "Explore handcrafted copper and brass bathtubs, basins, lighting, doors and custom architectural products for luxury homes, hotels, resorts and villas worldwide.";
const PRODUCTS_SOCIAL_TITLE = `${PRODUCTS_TITLE} | ${SITE.name}`;

// Inline metadata (not pageMetadata) so the Indonesia-focused SITE_KEYWORDS are not
// merged in — this page is positioned for international "copper craftsmanship".
const PRODUCTS_META: Metadata = {
  title: PRODUCTS_TITLE,
  description: PRODUCTS_DESCRIPTION,
  keywords: [
    "copper craftsmanship",
    "handcrafted copper products",
    "custom copper products",
    "copper bathtubs",
    "copper wash basins",
    "brass doors",
    "copper lighting",
    "luxury copper products",
    "custom architectural metalwork",
  ],
  alternates: { canonical: "/products" },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: "en_US",
    url: "/products",
    title: PRODUCTS_SOCIAL_TITLE,
    description: PRODUCTS_DESCRIPTION,
    images: [{ url: SITE.ogImage, alt: "Handcrafted copper bathtub by Ilavioo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: PRODUCTS_SOCIAL_TITLE,
    description: PRODUCTS_DESCRIPTION,
    images: [SITE.ogImage],
  },
};

// Search and sort views are thin duplicates of /products: keep them out of the index.
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const params = await searchParams;
  const filtered = Boolean(params.search?.trim()) || Boolean(params.sort);
  return filtered ? { ...PRODUCTS_META, robots: { index: false, follow: true } } : PRODUCTS_META;
}

function ProductsLoadingSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <div key={i} className="animate-pulse">
          <div className="bg-gray-200 h-64 rounded-2xl mb-4"></div>
          <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      ))}
    </div>
  );
}

async function ProductsList({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const products = await getProducts(params);

  if (products.length === 0) {
    const hasSearch = params.search;

    return (
      <div className="text-center py-20">
        <div className="max-w-md mx-auto">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Package className="w-12 h-12 text-gray-400" />
          </div>
          <h3 className="font-display text-2xl font-bold text-gray-900 mb-3">
            {hasSearch ? "No Products Found" : "No Products Available Yet"}
          </h3>
          <p className="text-gray-600 mb-8">
            {hasSearch
              ? `We couldn't find any products matching "${params.search}". Try adjusting your search.`
              : "Stay tuned for our exquisite handcrafted copper pieces! We're preparing something special for you."}
          </p>
          {hasSearch ? (
            <Link
              href="/products"
              className="inline-flex items-center px-6 py-3 copper-metal text-white rounded-full font-semibold relative overflow-hidden transition-[filter] duration-300 hover:brightness-[1.06]"
            >
              View All Products
            </Link>
          ) : (
            <Link
              href="/contact"
              className="inline-flex items-center px-6 py-3 copper-metal text-white rounded-full font-semibold relative overflow-hidden transition-[filter] duration-300 hover:brightness-[1.06]"
            >
              <Sparkles className="w-5 h-5 mr-2" />
              Request Custom Order
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {products.map((product) => (
        <StaggerItem key={product.id}>
          <ProductCard
            name={product.name}
            slug={product.slug}
            description={product.description}
            imageUrl={product.images[0]?.imageUrl || "/placeholder-product.jpg"}
            specifications={
              product.specifications
                ? {
                    size: product.specifications.size,
                    finishing: product.specifications.finishing,
                    material: product.specifications.material,
                    price: product.specifications.price,
                  }
                : null
            }
          />
        </StaggerItem>
      ))}
    </StaggerContainer>
  );
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const products = await getProducts(params);
  const isFiltered = Boolean(params.search?.trim()) || Boolean(params.sort);

  return (
    <main className="min-h-screen bg-[#faf8f5]">
      {!isFiltered && (
        <JsonLd
          data={webPageStructuredData({
            type: "CollectionPage",
            path: "/products",
            name: "Products",
            description:
              "Handcrafted copper and brass products for luxury homes, hotels, resorts, villas and architectural projects worldwide.",
            extra: {
              mainEntity: {
                "@type": "ItemList",
                numberOfItems: products.length,
                itemListElement: products.map((product, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  url: absoluteUrl(`/products/${product.slug}`),
                  name: product.name,
                })),
              },
            },
          })}
        />
      )}
      <PageHero
        title="Copper Craftsmanship & Handcrafted Products"
        description="Discover handcrafted copper bathtubs, basins, lighting, brass doors, and bespoke architectural pieces created for luxury residential and hospitality projects worldwide."
        fadeTo="#faf8f5"
      >
        <ProductsFilter />
      </PageHero>

      <CollectionNav className="container mx-auto px-4 sm:px-6 lg:px-8 pt-2" />

      <section className="pt-10 sm:pt-14" aria-labelledby="craftsmanship-intro">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <h2
              id="craftsmanship-intro"
              className="font-display text-2xl sm:text-3xl font-bold text-[#17120d] mb-4"
            >
              The Art of Copper Craftsmanship
            </h2>
            <p className="text-stone-600 leading-relaxed mb-4">
              Our collection brings together handcrafted copper and brass products
              shaped for distinctive interiors and architectural projects. From{" "}
              <Link
                href="/collections/copper-bathtubs"
                className="text-[#b87333] font-semibold underline-offset-2 hover:underline"
              >
                copper bathtubs
              </Link>{" "}
              and{" "}
              <Link
                href="/collections/copper-sinks-basins"
                className="text-[#b87333] font-semibold underline-offset-2 hover:underline"
              >
                copper wash basins
              </Link>{" "}
              to{" "}
              <Link
                href="/collections/copper-lighting"
                className="text-[#b87333] font-semibold underline-offset-2 hover:underline"
              >
                copper lighting
              </Link>
              ,{" "}
              <Link
                href="/collections/brass-doors-wall-panels"
                className="text-[#b87333] font-semibold underline-offset-2 hover:underline"
              >
                brass doors and wall panels
              </Link>
              , and bespoke architectural pieces, every product is created with careful
              attention to form, material, proportion, and finish.
            </p>
            <p className="text-stone-600 leading-relaxed">
              Explore refined products for luxury homes, boutique hotels, resorts, villas,
              and commercial interiors. Custom dimensions, finishes, and project-specific
              designs are available for architects, interior designers, hospitality teams,
              and private clients. Learn more about{" "}
              <Link
                href="/craftsmanship"
                className="text-[#b87333] font-semibold underline-offset-2 hover:underline"
              >
                our copper craftsmanship
              </Link>
              , explore{" "}
              <Link
                href="/export"
                className="text-[#b87333] font-semibold underline-offset-2 hover:underline"
              >
                custom and bespoke project orders
              </Link>
              , or browse our{" "}
              <Link
                href="/gallery"
                className="text-[#b87333] font-semibold underline-offset-2 hover:underline"
              >
                full craftsmanship gallery
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <Suspense
            key={JSON.stringify(params)}
            fallback={<ProductsLoadingSkeleton />}
          >
            <ProductsList searchParams={searchParams} />
          </Suspense>

          {products.length > 0 && (
            <FadeInView direction="up" className="mt-16">
              <div className="bg-[#3E2723] rounded-3xl px-6 py-12 sm:p-12 text-white text-center relative overflow-hidden">
                <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
                  <HeroBackdrop />
                </div>
                <div className="relative z-10">
                  <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
                    Looking for a Custom Copper or Brass Design?
                  </h2>
                  <p className="text-lg sm:text-xl text-white/80 mb-8 max-w-2xl mx-auto">
                    We create bespoke copper and brass products for luxury
                    interiors, hospitality projects, villas, and architectural
                    spaces. Share your requirements with our team and request a
                    custom quotation.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Link
                      href="/contact"
                      className="inline-flex items-center justify-center px-8 py-3.5 copper-metal text-white rounded-full font-semibold relative overflow-hidden hover:brightness-[1.06] transition-[filter] duration-300"
                    >
                      <Sparkles className="w-5 h-5 mr-2" />
                      Request a Custom Quote
                    </Link>
                    <Link
                      href="/craftsmanship"
                      className="inline-flex items-center justify-center px-8 py-3.5 leather-texture text-[#f3e3d2] rounded-full font-semibold relative overflow-hidden transition-[filter] duration-300 ring-1 ring-white/25 hover:brightness-110"
                    >
                      Explore Our Craftsmanship
                    </Link>
                  </div>
                </div>
              </div>
            </FadeInView>
          )}
        </div>
      </section>
    </main>
  );
}
