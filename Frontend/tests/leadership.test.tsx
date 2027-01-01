import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LeadershipContent, LeadershipPreview } from "../components/leadership/leadership-content";
import { LeadershipMedia } from "../components/leadership/leadership-media";
import { defaultProfileImage, leadershipAssets, leadershipJsonLd, leadershipPath, leadershipRelationships, leadershipTitle, publishedTeam, serializeLeadershipJsonLd, startupOverview, teamPersonId, teamProfiles, type TeamProfile } from "../lib/leadership";
import { vidyaLumaProduct } from "../lib/products/vidyaluma";

const origin = "https://www.kraviaprivatelimited.com";
const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

// These tests exercise the same components used by the public route, not duplicate markup.
describe("Leadership & Team", () => {
  it("publishes the four owner-supplied names and separates founders from the team", () => {
    const people = publishedTeam();
    expect(people.map((person) => person.name)).toEqual(["Vamsi Marripudi", "Satish Manohar Pennada", "Jaya Satyanarayana Mangam", "Anand Kumar Gowripattapu"]);
    expect(people.filter((person) => person.group === "founder")).toHaveLength(2);
    expect(people.filter((person) => person.group === "team")).toHaveLength(2);
    expect(new Set(people.map((person) => person.id)).size).toBe(4);
  });

  it("keeps the selected titles and Vamsi's hands-on execution explicit", () => {
    expect(teamProfiles[0].title).toBe("Founder & CTO");
    expect(teamProfiles[0].disciplines).toContain("Product Architect");
    expect(teamProfiles[1].title).toBe("Co-Founder, CEO & CFO");
    expect(teamProfiles[2].title).toBe("Chief Operating Officer (COO)");
    expect(teamProfiles[2].roleDetail).toBe("Company operations");
    expect(teamProfiles[2].disciplines).toContain("Operations");
    expect(teamProfiles[2].responsibilities).toContain("Operational planning");
    const jayaProfile = JSON.stringify(teamProfiles[2]).toLowerCase();
    expect(jayaProfile).not.toContain("marketing");
    expect(jayaProfile).not.toContain("sales");
    expect(jayaProfile).not.toMatch(/frontend|company secretary|developer/);
    expect(startupOverview.paragraphs.join(" ")).not.toMatch(/three-person|frontend/i);
    expect(startupOverview.paragraphs.join(" ")).toContain("Jaya coordinates operations");
    expect(startupOverview.paragraphs.join(" ")).toContain("Vamsi leads product planning and day-to-day technical execution");
  });

  it("identifies Anand as the revenue and digital officer on the page and in the company preview", () => {
    const anand = teamProfiles[3];
    expect(anand).toMatchObject({
      group: "team",
      id: "anand-kumar-gowripattapu",
      title: "CRO & CDO",
      roleDetail: "Chief Revenue Officer & Chief Digital Officer",
      email: "ak@kraviaprivatelimited.com",
    });
    const html = renderToStaticMarkup(<LeadershipContent />);
    expect(html).toContain("Chief Revenue Officer &amp; Chief Digital Officer");
    expect(renderToStaticMarkup(<LeadershipPreview />)).toContain("CRO &amp; CDO");
    expect(leadershipJsonLd(origin)["@graph"]).toContainEqual(expect.objectContaining({
      "@id": teamPersonId(origin, anand.id), jobTitle: ["Chief Revenue Officer", "Chief Digital Officer"], email: anand.email,
    }));
  });

  it("publishes Jaya's COO title consistently in leadership cards and structured data", () => {
    const leader = teamProfiles[2];
    const html = renderToStaticMarkup(<LeadershipContent />);
    const preview = renderToStaticMarkup(<LeadershipPreview />);
    expect(html).toContain(leader.title);
    expect(preview).toContain(leader.title);
    const person = leadershipJsonLd(origin)["@graph"].find((entry) => entry["@id"] === teamPersonId(origin, leader.id));
    expect(person).toMatchObject({ jobTitle: "Chief Operating Officer (COO)" });
    expect(leader.group).toBe("team");
  });

  it("excludes draft profiles from published data, people schema and company relationships", () => {
    const draft: TeamProfile = { ...teamProfiles[0], id: "draft-person", publicationStatus: "draft" };
    expect(publishedTeam([draft])).toEqual([]);
    expect(leadershipJsonLd(origin, [draft])["@graph"]).toHaveLength(1);
    expect(leadershipRelationships(origin, [draft])).toEqual({ founder: [], member: [] });
  });

  it("renders every profile, a single h1 and the pre-revenue flagship narrative", () => {
    const html = renderToStaticMarkup(<LeadershipContent />);
    for (const person of teamProfiles) {
      expect(html).toContain(person.name);
      expect(html).toContain(`id="${person.id}"`);
    }
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html.match(/data-team-group="founder"/g)).toHaveLength(2);
    expect(html.match(/data-team-group="team"/g)).toHaveLength(2);
    expect(html).toContain("Pre-revenue");
    expect(html).toContain("Our flagship product");
    expect(html).toContain("In development");
  });

  it("renders the configured official VidyaLuma logo in the flagship section", () => {
    expect(leadershipAssets.vidyalumaLogo).toEqual({ src: "/brand/vidyaluma-logo.png", width: 636, height: 474 });
    const html = renderToStaticMarkup(<LeadershipContent />);
    expect(html).toContain('alt="VidyaLuma"');
    expect(html).toContain('data-media-state="image"');
    expect(html).toContain("vidyaluma-logo.png");
  });

  it("links to the existing product route and official product domain", () => {
    const html = renderToStaticMarkup(<LeadershipContent />);
    expect(html).toContain(`href="${vidyaLumaProduct.href}"`);
    expect(html).toContain(`href="${vidyaLumaProduct.website}"`);
    expect(html).toContain('rel="noopener noreferrer"');
    expect(existsSync(resolve(process.cwd(), "app/(public)/products/vidyaluma/page.tsx"))).toBe(true);
  });

  it("renders the supplied default avatar and a text-only pending product logo", () => {
    const html = renderToStaticMarkup(<><LeadershipMedia asset={null} name="Test profile" fallback="TP" /><LeadershipMedia asset={null} name="VidyaLuma" fallback="VidyaLuma" variant="logo" /></>);
    expect(html.match(/<img /g)).toHaveLength(1);
    expect(html).toContain('data-media-state="default"');
    expect(html.match(/data-media-state="text"/g)).toHaveLength(1);
    expect(html).toContain('alt="Default profile image for Test profile"');
    expect(html).toContain("VidyaLuma</span>");
  });

  it("requires configured assets to exist and carry valid dimensions", () => {
    const assets = [defaultProfileImage, ...teamProfiles.map((person) => person.portrait), leadershipAssets.vidyalumaLogo];
    for (const asset of assets) {
      if (!asset) continue;
      expect(asset.src).toMatch(/^\/(team|brand)\/[a-zA-Z0-9/_-]+\.(webp|avif|png|jpe?g)$/);
      expect(asset.width).toBeGreaterThan(0);
      expect(asset.height).toBeGreaterThan(0);
      expect(existsSync(resolve(process.cwd(), "public", asset.src.slice(1)))).toBe(true);
    }
  });

  it("supports a supplied portrait with alt text, dimensions and responsive delivery", () => {
    const html = renderToStaticMarkup(<LeadershipMedia asset={{ src: "/team/test-portrait.webp", width: 800, height: 1000 }} name="Test profile" fallback="TP" />);
    expect(html).toContain('alt="Test profile"');
    expect(html).toContain('width="800"');
    expect(html).toContain('height="1000"');
    expect(html).toContain('data-media-state="image"');
    expect(html).toContain("srcSet=");
  });

  it("supports a supplied logo independently of the portraits", () => {
    const html = renderToStaticMarkup(<LeadershipMedia asset={{ src: "/brand/test-logo.webp", width: 1000, height: 300 }} name="VidyaLuma" fallback="VidyaLuma" variant="logo" />);
    expect(html).toContain('alt="VidyaLuma"');
    expect(html).toContain('data-media-state="image"');
  });

  it("retains the approved-image error fallback mechanism", () => {
    const mediaSource = source("components/leadership/leadership-media.tsx");
    expect(mediaSource).toContain("failedSources");
    expect(mediaSource).toContain("onError={() => setFailedSources");
    expect(mediaSource).toContain("variant === \"portrait\"");
  });

  it("omits absent portraits and unprovided professional links from structured data", () => {
    const schema = leadershipJsonLd(origin, teamProfiles.map((person) => ({ ...person, portrait: null, email: null, linkedIn: null, instagram: undefined, x: undefined, portfolio: null })));
    expect(schema["@graph"]).toHaveLength(5);
    const people = schema["@graph"].filter((entry) => entry["@type"] === "Person");
    for (const person of people) {
      expect(person).not.toHaveProperty("image");
      expect(person).not.toHaveProperty("sameAs");
      expect(person).not.toHaveProperty("email");
      expect(person).toHaveProperty("worksFor", { "@id": `${origin}#organization`, "@type": "Corporation", name: "KRAVIA PRIVATE LIMITED" });
    }
    expect(schema["@graph"].some((entry) => ["Organization", "Corporation"].includes(entry["@type"]))).toBe(false);
  });

  it("connects both founders and both team members to the existing company entity", () => {
    expect(leadershipRelationships(origin)).toEqual({
      founder: teamProfiles.slice(0, 2).map((person) => ({
        "@type": "Person", "@id": teamPersonId(origin, person.id), name: person.name,
        url: origin + leadershipPath + "/" + person.id, jobTitle: person.jobTitles ?? person.title,
        image: origin + (person.portrait!.renditions?.[0] ?? person.portrait!).src,
      })),
      member: teamProfiles.slice(2).map((person) => ({ "@id": teamPersonId(origin, person.id) })),
    });
    expect(source("components/structured-data.tsx")).toContain("...leadershipRelationships(siteUrl)");
  });

  it("normalizes the origin and safely serializes script content", () => {
    expect(teamPersonId(`${origin}/`, "person")).toBe(`${origin}${leadershipPath}#person`);
    const value = { name: "</script><script>test</script>" };
    const serialized = serializeLeadershipJsonLd(value);
    expect(serialized).not.toContain("<");
    expect(JSON.parse(serialized)).toEqual(value);
  });

  it("keeps the approved contact links on the correct profile and drops sharing parameters", () => {
    const markup = renderToStaticMarkup(<LeadershipContent />);
    for (const person of publishedTeam()) {
      const card = markup.split(`<article id="${person.id}"`)[1].split("</article>")[0];
      expect(card).toContain(`href="mailto:${person.email}"`);
      expect(card).toContain(`href="${person.linkedIn}" target="_blank" rel="noopener noreferrer"`);
      expect(card).toContain(`aria-label="View ${person.name} on LinkedIn"`);
      if (person.id === "vamsi-marripudi") {
        expect(card).toContain('href="https://www.instagram.com/vamsi.compile/" target="_blank" rel="noopener noreferrer"');
        expect(card).toContain('href="https://x.com/myselfvamsi27" target="_blank" rel="noopener noreferrer"');
        expect(card).toContain('aria-label="View Vamsi Marripudi on Instagram"');
        expect(card).toContain('aria-label="View Vamsi Marripudi on X"');
      } else {
        expect(card).not.toMatch(/instagram\.com|x\.com/);
      }
      expect(card).not.toMatch(/utm_|evlk=/);
    }
  });

  it("links the directory and previews to the profiles and keeps old anchors working", () => {
    const html = renderToStaticMarkup(<LeadershipPreview />);
    const directory = renderToStaticMarkup(<LeadershipContent />);
    for (const person of teamProfiles) {
      expect(html).toContain(`href="${leadershipPath}/${person.id}"`);
      expect(directory).toContain(`href="${leadershipPath}/${person.id}"`);
      expect(directory).toContain(`id="${person.id}"`);
    }
    expect(html).toContain(`href="${leadershipPath}"`);
  });

  it("integrates both managed and fallback company pages, footer, sitemap and metadata", () => {
    expect(source("app/(public)/[...segments]/page.tsx").match(/<LeadershipPreview \/>/g)).toHaveLength(2);
    expect(source("components/footer.tsx")).toContain('["Leadership & Team", "/company/leadership"]');
    expect(source("app/sitemap.ts")).toContain("leadershipPath, ...profiles.map(profilePath)");
    const route = source("app/(public)/company/leadership/page.tsx");
    expect(route).toContain("publicPageRobots(isProductionSite)");
    expect(route).toContain("alternates: { canonical: leadershipPath }");
    expect(route).toContain("serializeLeadershipJsonLd(leadershipJsonLd(siteUrl))");
    expect(leadershipTitle).toBe("Leadership & Team");
  });
  it("keeps the shared entry splash hydration deterministic", () => {
    const splash = source("components/brand-splash.tsx");
    expect(splash).toContain("useSyncExternalStore(subscribeHydration, clientHydrationSnapshot, serverHydrationSnapshot)");
    expect(splash).toContain("const reducedMotion = hydrated && motionPreference");
    expect(splash).not.toContain("suppressHydrationWarning");
  });
});
