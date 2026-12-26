import type { MetadataRoute } from "next";
import { listPublishedContent } from "@/lib/content/repository";
import { publicProducts } from "@/lib/corporate-content";
import { staticLegalRedirect } from "@/lib/legal/published-policy-pack";
import { leadershipPath, profilePath, publishedTeam } from "@/lib/leadership";
import { buildPublicSitemap } from "@/lib/search-sitemap";
import { isProductionSite, publicPages, siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isProductionSite) return [];
  const productRoutes = publicProducts.filter((product) => product.public && product.href?.startsWith("/")).map((product) => product.href as string);
  const profiles = publishedTeam();
  const paths = ["/", "/support", "/account-deletion/kravia-ai", "/products/release-notes", leadershipPath, ...profiles.map(profilePath), "/company/faq", ...Object.keys(publicPages), ...productRoutes];
  const portraits = new Map(profiles.map((person) => [siteUrl + profilePath(person), person.portrait]));
  return buildPublicSitemap(paths, await listPublishedContent(), siteUrl, staticLegalRedirect).map((entry) => {
    const portrait = portraits.get(entry.url);
    return portrait ? { ...entry, images: [siteUrl + portrait.src] } : entry;
  });
}
