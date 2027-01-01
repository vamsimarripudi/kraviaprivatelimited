import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LeadershipProfilePage, { generateMetadata, generateStaticParams } from "../app/(public)/company/leadership/[slug]/page";
import { leadershipJsonLd, leadershipRelationships, profileImages, profileJsonLd, profilePath, publishedProfile, publishedTeam, teamPersonId } from "../lib/leadership";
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
    expect(profileImages(draft)).toEqual([]);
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
      mainEntityOfPage: { "@id": url + "#page" },
      image: person.portrait!.renditions?.map((photo) => siteUrl + photo.src) ?? siteUrl + person.portrait!.src,
    });
  });

  it("gives Vamsi one public identity and the same preferred portrait in all profile previews", async () => {
    const founder = publishedProfile("vamsi-marripudi")!;
    const label = "Vamsi Marripudi — Founder & CTO of KRAVIA";
    const personId = teamPersonId(siteUrl, founder.id);
    const url = siteUrl + "/company/leadership/vamsi-marripudi";
    const photos = ["", "-4x3", "-16x9"].map((ratio) => siteUrl + "/team/vamsi-marripudi-founder-cto-kravia" + ratio + ".webp");
    const metadata = await generateMetadata(props(founder.id));
    expect(metadata.title).toEqual({ absolute: label });
    expect(metadata.openGraph).toMatchObject({ title: label, url, images: photos.map((url) => ({ url, alt: label })) });
    expect(metadata.twitter).toMatchObject({ title: label, images: [{ url: photos[0], alt: label }] });
    const schema = profileJsonLd(siteUrl, founder);
    expect(schema).toMatchObject({
      name: label, dateModified: "2027-01-01",
      primaryImageOfPage: { "@type": "ImageObject", contentUrl: photos[0], width: 864, height: 864, about: { "@id": personId } },
      mainEntity: { "@id": personId, name: founder.name, jobTitle: ["Founder", "Chief Technology Officer"], image: photos },
    });
    expect(leadershipRelationships(siteUrl).founder).toContainEqual(expect.objectContaining({
      "@id": personId, name: founder.name, url, image: photos[0],
    }));
    const html = renderToStaticMarkup(await LeadershipProfilePage(props(founder.id)));
    expect(html).toContain("Founder &amp; CTO of KRAVIA");
    expect(html).toContain('href="' + new URL(photos[0]).pathname + '"');
    const question = companyFaqs().find((item) => item.question === "Who is Vamsi Marripudi?");
    expect(question).toMatchObject({
      answer: "Vamsi Marripudi is the Founder and Chief Technology Officer (CTO) of KRAVIA PRIVATE LIMITED.",
      subject: { id: personId, portrait: new URL(photos[0]).pathname },
    });
    for (const text of [companyFaqMarkdown(), llmsIndex(), await fullText().text()]) {
      expect(text).toContain(question!.answer);
      expect(text).toContain(label);
      expect(text).toContain(photos[0]);
      expect(text).toContain(url + ")");
      expect(text).not.toContain(founder.email);
    }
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
