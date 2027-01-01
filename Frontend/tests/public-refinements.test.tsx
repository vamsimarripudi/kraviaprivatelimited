import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LeadershipContent, LeadershipPreview } from "../components/leadership/leadership-content";
import { leadershipAssets, leadershipJsonLd, leadershipPath, teamProfiles } from "../lib/leadership";
import { publicCompanyLinks, publicSocialProfiles } from "../lib/public-links";

const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const portraitHashes: Record<string, string> = {
  "anand-kumar-gowripattapu": "629d5013ec861837c4a853661327cd66a96cdf1c4ff0eb9bf7fc5b643fe1a8a0",
  "jaya-satyanarayana-mangam": "072a80ed1c640432481f7be7f8e7f8580b15e308bf35e24771d081e8f917b686",
  "vamsi-marripudi": "94092ef00724378fd110324264b5f807c575dc367a4985ee1296ca79a6fa2e6e",
  "satish-manohar-pennada": "5216a89d22f37364a0ae9b0a66e9fe43c3f25a606fe52c07a1b9510d2db81de5",
};
const expectedContributions: Record<string, string> = {
  "jaya-satyanarayana-mangam": "Operational Planning & Coordination",
  "anand-kumar-gowripattapu": "Revenue Growth & Digital Strategy",
  "vamsi-marripudi": "AI Engineering & Product Architecture",
  "satish-manohar-pennada": "Backend Engineering & VidyaLuma AI Tutor Design and Fulfilment",
};

describe("real leadership portraits and current contributions", () => {
  it("maps all four portraits and contributions to the correct people", () => {
    expect(teamProfiles.map((person) => person.name)).toEqual([
      "Vamsi Marripudi", "Satish Manohar Pennada", "Jaya Satyanarayana Mangam", "Anand Kumar Gowripattapu",
    ]);
    expect(Object.keys(portraitHashes).sort()).toEqual(teamProfiles.map((person) => person.id).sort());
    for (const person of teamProfiles) {
      expect(person.portrait).toMatchObject({
        src: "/team/" + person.id + ".webp",
        width: 256,
        height: 256,
      });
      expect(person.contribution).toBe(expectedContributions[person.id]);
    }
  });

  it("ships intact, optimized 256-square WebP portraits", () => {
    for (const person of teamProfiles) {
      const imagePath = resolve(process.cwd(), "public", person.portrait!.src.slice(1));
      expect(existsSync(imagePath)).toBe(true);
      const bytes = readFileSync(imagePath);
      expect(bytes.toString("ascii", 0, 4)).toBe("RIFF");
      expect(bytes.toString("ascii", 8, 12)).toBe("WEBP");
      expect(bytes.byteLength).toBeLessThan(25_000);
      expect(createHash("sha256").update(bytes).digest("hex")).toBe(portraitHashes[person.id]);
    }
  });

  it("ships the three approved search crops of Vamsi’s current portrait without private metadata", () => {
    const photos = teamProfiles.find((person) => person.id === "vamsi-marripudi")!.portrait!.renditions!;
    expect(photos.map(({ width, height }) => [width, height])).toEqual([[864, 864], [1080, 810], [1152, 648]]);
    const hashes = photos.map(({ src }) => {
      const bytes = readFileSync(resolve(process.cwd(), "public", src.slice(1)));
      expect(bytes.toString("ascii", 8, 12)).toBe("WEBP");
      expect(bytes.byteLength).toBeLessThan(100_000);
      expect(bytes.includes(Buffer.from("EXIF"))).toBe(false);
      expect(bytes.includes(Buffer.from("XMP "))).toBe(false);
      return createHash("sha256").update(bytes).digest("hex");
    });
    expect(hashes).toEqual([
      "1d6f24c71f60d6b23ced7b8466f40e2e84451b4ff4efcaad05cf6eaf624e3197",
      "73f444c6ab16f3fe3bb11af17e46464c2832fc8ae8d1dd0538d6cc98ca8caf9c",
      "1e7d3d8c6ec09bb103a4da8615557ac6316b55aead98cf888276eb9a3d8b1707",
    ]);
  });

  it("ships the approved transparent VidyaLuma logo with its intrinsic dimensions", () => {
    const vidyalumaLogo = leadershipAssets.vidyalumaLogo;
    if (!vidyalumaLogo) throw new Error("The approved VidyaLuma logo must be configured");
    expect(vidyalumaLogo).toEqual({ src: "/brand/vidyaluma-logo.png", width: 636, height: 474 });
    const logoPath = resolve(process.cwd(), "public", vidyalumaLogo.src.slice(1));
    const bytes = readFileSync(logoPath);
    expect(bytes.toString("ascii", 1, 4)).toBe("PNG");
    expect(bytes.readUInt32BE(16)).toBe(636);
    expect(bytes.readUInt32BE(20)).toBe(474);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe("b823e97f8f124ff95cb53f947e12d0a3d70f126c71027c1138d461dc07f9fb9f");
  });

  it("renders four real profile images and clearly labelled current contributions", () => {
    const html = renderToStaticMarkup(<LeadershipContent />);
    expect(html.match(/data-media-state="image"/g)).toHaveLength(5);
    expect(html).not.toContain('data-media-state="default"');
    expect(html).toContain("Current contribution");
    for (const person of teamProfiles) {
      expect(html).toContain('alt="' + person.name + '"');
      expect(html).toContain(person.contribution.replaceAll("&", "&amp;"));
      expect(html).toContain(person.name);
    }
    expect(html).toContain('alt="VidyaLuma"');
    expect(html).toContain("vidyaluma-logo.png");
  });

  it("shows approved KRAVIA email and LinkedIn contacts while retaining internal team navigation", () => {
    const html = renderToStaticMarkup(<LeadershipContent />);
    const preview = renderToStaticMarkup(<LeadershipPreview />);
    for (const person of teamProfiles) {
      expect(person.email).toMatch(/^[A-Za-z]+@kraviaprivatelimited\.com$/);
      expect(html).toContain(`href="mailto:${person.email}"`);
      expect(html).toContain(`aria-label="Email ${person.name} at ${person.email}"`);
      if (person.linkedIn) {
        expect(html).toContain(`href="${person.linkedIn}"`);
        expect(html).toContain(`aria-label="View ${person.name} on LinkedIn"`);
      }
      expect(person.portfolio ?? null).toBeNull();
      expect(preview).toContain('href="' + leadershipPath + "/" + person.id + '"');
      expect(preview).toContain('alt="' + person.name + '"');
    }
    expect(teamProfiles.map((person) => person.email)).toEqual([
      "Vamsi@kraviaprivatelimited.com",
      "Satish@kraviaprivatelimited.com",
      "Satyanarayana@kraviaprivatelimited.com",
      "ak@kraviaprivatelimited.com",
    ]);
    expect(teamProfiles.map((person) => person.linkedIn)).toEqual([
      "https://linkedin.com/in/vamsimarripudi/",
      "https://linkedin.com/in/satish-manohar-9699a2253/",
      "https://www.linkedin.com/in/jaya-satyanarayana-mangam-04b763451/",
      "https://www.linkedin.com/in/anand-gowripattapu-354667451/",
    ]);
    expect(html.match(/href="mailto:/g)).toHaveLength(4);
    expect(html.match(/aria-label="View [^"]+ on LinkedIn"/g)).toHaveLength(4);
    expect(html).not.toContain("tel:");
    expect(html).not.toContain("vamsimarripudi.me");
    expect(html).toContain('aria-label="View Jaya Satyanarayana Mangam on LinkedIn"');
    expect(html).toContain('aria-label="View Anand Kumar Gowripattapu on LinkedIn"');
    expect(preview).not.toContain("mailto:");
    expect(preview).not.toContain("vamsimarripudi.me");
    expect(source("components/leadership/leadership-content.tsx")).toContain("profileLinks");
    expect(publicCompanyLinks.linkedIn).toBe("https://linkedin.com/company/kravia-private-limited");
    expect(publicSocialProfiles).toEqual([
      { key: "facebook", label: "Facebook", href: "https://www.facebook.com/profile.php?id=61595906774125" },
      { key: "instagram", label: "Instagram", href: "https://www.instagram.com/kravia_private_limited/" },
      { key: "x", label: "X", href: "https://x.com/KraviaOfficial" },
      { key: "linkedIn", label: "LinkedIn", href: "https://linkedin.com/company/kravia-private-limited" },
    ]);
  });

  it("publishes approved corporate contacts in Person JSON-LD without telephone or unprovided social links", () => {
    const schema = JSON.parse(JSON.stringify(leadershipJsonLd("https://www.kraviaprivatelimited.com")));
    const graph: Array<Record<string, unknown>> = schema["@graph"];
    const people = graph.filter((entry) => entry["@type"] === "Person");
    expect(people).toHaveLength(4);
    for (const person of teamProfiles) {
      const entry = people.find((candidate) => candidate.name === person.name);
      expect(entry).toMatchObject({
        image: person.portrait!.renditions?.map((photo) => "https://www.kraviaprivatelimited.com" + photo.src)
          ?? "https://www.kraviaprivatelimited.com" + person.portrait!.src,
        jobTitle: person.jobTitles ?? person.title,
      });
      expect(entry).toHaveProperty("email", person.email);
      const links = person.id === "vamsi-marripudi"
        ? [person.linkedIn, "https://www.instagram.com/vamsi.compile/", "https://x.com/myselfvamsi27"]
        : [person.linkedIn];
      expect(entry).toHaveProperty("sameAs", links);
      expect(entry).not.toHaveProperty("telephone");
    }
  });

  it("retains small circular avatars and the public-only compact typography scale", () => {
    const css = source("components/leadership/leadership.module.css");
    expect(css).toContain("width: 128px; height: 128px;");
    expect(css).toContain("width: 104px; height: 104px;");
    expect(css).toContain("width: 48px; height: 48px;");
    expect(css).toContain("border-radius: 50%");
    expect(css).toContain(".currentFocus");
    expect(css).not.toContain(".portraitLink");
    expect(css).not.toContain(".emailLink");
    expect(css).toContain(".profileLinks");
    expect(css).toContain(".profileLink:focus-visible");
    const publicCss = source("app/public-typography.css");
    expect(source("app/layout.tsx")).toContain('import "./public-typography.css"');
    expect(publicCss).toContain("@media screen");
    expect(publicCss).toContain("body:has(.nav-wrap) .hero h1");
    expect(publicCss).not.toContain("zoom:");
  });

  it("tightens only Leadership, Technology and Newsroom spacing without changing the global layout", () => {
    const leaderStyles = source("components/leadership/leadership.module.css");
    const editorialStyles = source("app/public-next-age.css");
    const routes = source("app/(public)/[...segments]/page.tsx");
    expect(leaderStyles).toContain("margin-bottom: clamp(1.25rem, 2.8vw, 2.5rem)");
    expect(leaderStyles).toContain("align-items: center; gap: clamp(1.5rem, 4vw, 4rem)");
    expect(editorialStyles).toContain("main.compact-public-editorial > .page-hero");
    expect(editorialStyles).toContain("main.compact-public-editorial > .newsroom-shell");
    expect(editorialStyles).toContain("main.compact-public-editorial > .detail-shell");
    expect(editorialStyles).toContain("@media (max-width: 760px)");
    expect(routes).toContain('key === "technology" || key === "newsroom"');
    expect(routes).toContain('className={key === "technology" || key === "newsroom" ? "compact-public-editorial" : undefined}');
  });

  it("loads the unified public visual system with radiant accents and reduced-motion fallbacks", () => {
    const publicNextAge = source("app/public-next-age.css");
    expect(source("app/layout.tsx")).toContain('import "./public-next-age.css"');
    expect(publicNextAge).toContain("--public-font");
    expect(publicNextAge).toContain("--font-serif: var(--public-font)");
    expect(publicNextAge).toContain("body:has(.nav-wrap) .nav-wrap { padding-block: 14px; background: transparent;");
    expect(publicNextAge).toContain("background-clip: text");
    expect(publicNextAge).toContain("@media (prefers-reduced-motion: reduce)");
    expect(publicNextAge).toContain("@media (max-width: 760px)");
    expect(publicNextAge).toContain(".legal-trust-center h1");
    expect(publicNextAge).toContain("body:has(.nav-wrap) .page-hero h1");
    expect(publicNextAge).toContain("color: var(--public-ink);");
    expect(publicNextAge).toContain("@supports not ((-webkit-background-clip: text) or (background-clip: text))");
  });
});
