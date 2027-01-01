import type { MetadataRoute } from "next";
import { listPublishedContent } from "@/lib/content/repository";
import { publicProducts } from "@/lib/corporate-content";
import { staticLegalRedirect } from "@/lib/legal/published-policy-pack";
import { leadershipPath, profileImages, profilePath, publishedTeam } from "@/lib/leadership";
import { buildPublicSitemap } from "@/lib/search-sitemap";
import { isProductionSite, publicPages, siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isProductionSite) return [];
  const productRoutes = publicProducts.filter((product) => product.public && product.href?.startsWith("/")).map((product) => product.href as string);
  const profiles = publishedTeam();
  const paths = ["/", "/support", "/account-deletion/kravia-ai", "/products/release-notes", leadershipPath, ...profiles.map(profilePath), "/company/faq", ...Object.keys(publicPages), ...productRoutes];
  const byUrl = new Map(profiles.map((person) => [siteUrl + profilePath(person), person]));
  return buildPublicSitemap(paths, await listPublishedContent(), siteUrl, staticLegalRedirect).map((entry) => {
    const profile = byUrl.get(entry.url);
    if (!profile) return entry;
    const images = profileImages(profile).map(({ src }) => siteUrl + src);
    // Preserve a newer timestamp if a published content record also covers this URL.
    const date = profile.dateModified;
    const newer = date && (!entry.lastModified || Date.parse(date) > new Date(entry.lastModified).getTime());
    return { ...entry, ...(images.length ? { images } : {}), ...(newer ? { lastModified: date } : {}) };
  });
}
