import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LeadershipProfilePage, { generateMetadata, generateStaticParams } from "../app/(public)/company/leadership/[slug]/page";
import { leadershipJsonLd, profileJsonLd, profilePath, publishedProfile, publishedTeam, teamPersonId } from "../lib/leadership";
import { companyFaqMarkdown, companyFaqs, llmsIndex } from "../lib/public-discovery";
import { siteUrl } from "../lib/site";
import { GET as fullText } from "../app/llms-full.txt/route";

const id = "anand-kumar-gowripattapu";
const name = "Anand Kumar Gowripattapu";
const path = "/company/leadership/" + id;
const summary = "Anand Kumar Gowripattapu is the Chief Revenue Officer (CRO) and Chief Digital Officer (CDO) of KRAVIA PRIVATE LIMITED.";
const props = (slug: string) => ({ params: Promise.resolve({ slug }) });

describe("leadership discovery", () => {
  it("publishes one profile per approved leader, rejects unknown paths and never exposes drafts", async () => {
    expect(generateStaticParams()).toEqual(publishedTeam().map(({ id }) => ({ slug: id })));
    const draft = { ...publishedTeam()[0], id: "unpublished", publicationStatus: "draft" as const };
    expect(publishedProfile(draft.id, [draft])).toBeUndefined();
    expect(profileJsonLd(siteUrl, draft)).toBeNull();
    await expect(LeadershipProfilePage(props("unpublished"))).rejects.toThrow(/404/);
    await expect(generateMetadata(props("unpublished"))).rejects.toThrow(/404/);
  });

  it.each(publishedTeam())("links the profile for $name to one organization and one person ID", async (person) => {
    const url = siteUrl + profilePath(person);
    const entityId = teamPersonId(siteUrl, person.id);
    const directoryPerson = leadershipJsonLd(siteUrl)["@graph"].find((entry) => entry["@id"] === entityId);
    const metadata = await generateMetadata(props(person.id));
    expect(metadata.alternates?.canonical).toBe(url);
    expect(metadata.openGraph).toMatchObject({ url, type: "profile" });
    expect(metadata.description).toBe(person.biography[0]);
    const schema = profileJsonLd(siteUrl + "/", person);
    expect(schema).toMatchObject({ "@type": "ProfilePage", "@id": url + "#page", url, mainEntity: directoryPerson });
    expect(schema?.mainEntity).toMatchObject({
      "@type": "Person", "@id": entityId, url, name: person.name, description: person.biography.join(" "),
      worksFor: { "@id": siteUrl + "#organization", name: "KRAVIA PRIVATE LIMITED" },
      mainEntityOfPage: { "@id": url + "#page" }, image: siteUrl + person.portrait!.src,
    });
  });

  it("provides a server-rendered answer, corporate email, portrait and verified social destination for Anand", async () => {
    const html = renderToStaticMarkup(await LeadershipProfilePage(props(id)));
    const visible = html.replace(/<script\b[\s\S]*?<\/script>/gi, "");
    expect(visible.match(/<h1\b/g)).toHaveLength(1);
    expect(visible).toContain(">" + name + "</h1>");
    expect(visible).toContain(summary);
    expect(visible).toContain('href="mailto:ak@kraviaprivatelimited.com"');
    expect(visible).toContain('href="https://www.linkedin.com/in/anand-gowripattapu-354667451/"');
    expect(visible).toContain('alt="' + name + '"');
    expect(visible).not.toMatch(/Chief Data Officer|Chief Risk Officer|Co-Founder/);
  });

  it("keeps the direct answer and the official URL identical across the FAQ and text guides", async () => {
    expect(companyFaqs().find((q) => q.id === id)).toMatchObject({ question: "Who is " + name + "?", answer: summary, source: path });
    for (const text of [llmsIndex(), companyFaqMarkdown(), await fullText().text()]) {
      expect(text).toContain(summary);
      expect(text).toContain(siteUrl + path + ")");
      expect(text).not.toContain("ak@kraviaprivatelimited.com");
      expect(text).not.toMatch(/utm_source=|evlk=/);
    }
  });
});
