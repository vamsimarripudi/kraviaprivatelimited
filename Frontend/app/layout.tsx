import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./workspaces.css";
import "./public-typography.css";
import "./public-refinements.css";
import "./public-next-age.css";
import { isProductionSite, publicSiteIdentity, siteUrl } from "@/lib/site";
import { publicPageRobots } from "@/lib/crawler-policy";
import { PublicEdition } from "@/components/NewYearEntry";
import "./(public)/first-light.css";
import { BrandSplash } from "@/components/brand-splash";
import { CookiePreferences } from "@/components/cookie-preferences";
import { OptionalAnalytics } from "@/components/optional-analytics";
import { OrganizationJsonLd } from "@/components/structured-data";

const publicDescription = "KRAVIA PRIVATE LIMITED is an independent Indian software product company developing proprietary platforms, including VidyaLuma for school intelligence and operations.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: publicSiteIdentity.name,
  title: { default: "KRAVIA | Proprietary Software Product Company", template: `%s — ${publicSiteIdentity.name}` },
  description: publicDescription,
  keywords: ["KRAVIA PRIVATE LIMITED", "Kravia", "proprietary software products", "Indian technology startup", "product development company", "VidyaLuma", "school intelligence and operations", "software platform licensing"],
  creator: publicSiteIdentity.name,
  publisher: publicSiteIdentity.name,
  robots: publicPageRobots(isProductionSite),
  openGraph: {
    type: "website",
    siteName: publicSiteIdentity.name,
    title: "KRAVIA | Proprietary Software Product Company",
    description: publicDescription,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "KRAVIA | Proprietary Software Product Company",
    description: publicDescription,
  },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#071e45" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth"><head>
    {process.env.NEXT_PUBLIC_KRAVIA_FIRST_LIGHT === "off" && <meta name="kravia-season" content="off" />}
    <link rel="describedby" href="/llms.txt" />
    <link rel="stylesheet" href="/display-compat.css" />
    {/* A native deferred script can run even when the framework bootstrap cannot parse. */}
    <script defer src="/display-compat.js?v=4" />
  </head><body className="kravia-fonts"><OrganizationJsonLd /><BrandSplash /><PublicEdition>{children}</PublicEdition><CookiePreferences /><OptionalAnalytics /></body></html>;
}
