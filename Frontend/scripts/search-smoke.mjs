import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";

const canonicalOrigin = "https://www.kraviaprivatelimited.com";
const base = new URL(process.env.SEARCH_SMOKE_BASE_URL || "http://127.0.0.1:3100");
assert(["localhost", "127.0.0.1", "www.kraviaprivatelimited.com"].includes(base.hostname), "Use the local test server or the approved public production domain");
assert(!base.username && !base.password, "Do not put credentials into the smoke-test URL");
const decode = (value) => value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map((match) => [match[1].toLowerCase(), decode(match[2])]));
const tags = (html, tag) => [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>`, "gi"))].map((match) => attrs(match[0]));
const get = async (path, userAgent) => {
  const response = await fetch(new URL(path, base), { headers: userAgent ? { "User-Agent": userAgent } : {}, signal: AbortSignal.timeout(25000) });
  assert.equal(response.status, 200, `${path}: HTTP ${response.status}`);
  return { response, body: await response.text() };
};

if (base.hostname !== "www.kraviaprivatelimited.com") {
  let available = false;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try { await get("/robots.txt"); available = true; break; } catch { await delay(500); }
  }
  assert(available, "Local Next.js production server did not start");
}

const results = [];
const profileRoot = "/company/leadership/";
const leaders = ["vamsi-marripudi", "satish-manohar-pennada", "jaya-satyanarayana-mangam", "anand-kumar-gowripattapu"];
const profilePaths = leaders.map((id) => profileRoot + id);
const vamsiPath = profileRoot + "vamsi-marripudi";
const vamsiTitle = "Vamsi Marripudi — Founder & CTO of KRAVIA";
const vamsiAnswer = "Vamsi Marripudi is the Founder and Chief Technology Officer (CTO) of KRAVIA PRIVATE LIMITED.";
const vamsiPortraits = ["", "-4x3", "-16x9"].map((ratio) => "/team/vamsi-marripudi-founder-cto-kravia" + ratio + ".webp");
const primaryPortrait = canonicalOrigin + vamsiPortraits[0];
const anandPath = profileRoot + "anand-kumar-gowripattapu";
const anandAnswer = "Anand Kumar Gowripattapu is the Chief Revenue Officer (CRO) and Chief Digital Officer (CDO) of KRAVIA PRIVATE LIMITED.";
const pagePaths = ["/", "/contact", "/support", "/company", "/company/about", "/company/startup-profile", "/company/leadership", ...profilePaths, "/company/faq", "/products/vidyaluma", "/products/nicerole", "/products/yukta", "/products/vorio"];
let faqHtml = "";
for (const path of pagePaths) {
  const { response, body } = await get(path);
  assert.match(response.headers.get("content-type") || "", /text\/html/);
  assert(!/noindex/i.test(response.headers.get("x-robots-tag") || ""), `${path}: response excludes indexing`);
  const metas = tags(body, "meta");
  const links = tags(body, "link");
  const canonicals = links.filter((link) => link.rel === "canonical");
  assert.equal(canonicals.length, 1, `${path}: must have one canonical`);
  assert.equal(new URL(canonicals[0].href).toString(), new URL(path, canonicalOrigin).toString(), `${path}: wrong canonical`);
  assert(metas.some((meta) => meta.property === "og:site_name" && meta.content === "KRAVIA"), `${path}: wrong site name`);
  assert(metas.some((meta) => meta.name === "robots" && /index/.test(meta.content) && !/noindex/.test(meta.content)), `${path}: wrong robots metadata`);
  assert(!metas.some((meta) => meta.name === "robots" && /noindex/i.test(meta.content)), `${path}: conflicting robots metadata`);
  assert(links.some((link) => link.rel === "icon" && link.href.startsWith("/icon.png")), `${path}: original favicon missing`);
  const structured = [...body.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
  const websites = structured.filter((item) => item["@type"] === "WebSite");
  assert.equal(websites.length, 1, `${path}: one WebSite identity expected`);
  assert.equal(websites[0].name, "KRAVIA");
  assert.equal(websites[0].alternateName, "KRAVIA PRIVATE LIMITED");
  assert.equal(new URL(websites[0].url).origin, canonicalOrigin);
  const organization = structured.find((item) => item["@type"] === "Corporation");
  assert.equal(organization?.sameAs?.length, 4, `${path}: corporate profile identity missing`);
  if (["/company", "/company/about", "/company/leadership", "/company/faq"].includes(path)) {
    const destinations = tags(body, "a").map((link) => link.href);
    for (const profile of profilePaths) assert(destinations.includes(profile), `${path}: missing link to ${profile}`);
  }
  if (profilePaths.includes(path)) {
    const page = structured.find((item) => item["@type"] === "ProfilePage");
    assert.equal(page?.url, canonicalOrigin + path);
    const person = page.mainEntity;
    assert.equal(person["@type"], "Person");
    assert.equal(person.url, page.url);
    assert.equal(person.worksFor["@id"], organization["@id"]);
    assert.equal(person.worksFor.name, organization.legalName);
    assert([...organization.member, ...organization.founder].some((ref) => ref["@id"] === person["@id"]));
    const photos = [person.image].flat();
    assert.equal(page.primaryImageOfPage.contentUrl, photos[0]);
    assert.equal(metas.find((m) => m.property === "og:image")?.content, photos[0]);
    if (path === vamsiPath) {
      assert.equal(decode(body.match(/<title>(.*?)<\/title>/)?.[1] ?? ""), vamsiTitle);
      assert.equal(metas.find((m) => m.name === "twitter:image")?.content, primaryPortrait);
      assert(metas.some((m) => m.name === "robots" && m.content.includes("max-image-preview:large")));
      assert.deepEqual(person.jobTitle, ["Founder", "Chief Technology Officer"]);
      assert.deepEqual(photos, vamsiPortraits.map((src) => canonicalOrigin + src));
      assert.equal(organization.founder.find((p) => p["@id"] === person["@id"])?.image, primaryPortrait);
      assert(tags(body, "a").some((link) => link.href === vamsiPortraits[0]));
      assert(tags(body, "img").some((img) => img.alt === vamsiTitle && decodeURIComponent(img.src).includes(vamsiPortraits[0])));
      assert(body.replace(/<script\b[\s\S]*?<\/script>/gi, "").includes(vamsiAnswer));
    }
    if (path === anandPath) {
      assert.deepEqual(person.jobTitle, ["Chief Revenue Officer", "Chief Digital Officer"]);
      assert.equal(person.email, "ak@kraviaprivatelimited.com");
      assert.deepEqual(person.sameAs, ["https://www.linkedin.com/in/anand-gowripattapu-354667451/"]);
      assert(body.replace(/<script\b[\s\S]*?<\/script>/gi, "").includes(anandAnswer), "Anand's role must be visible without JavaScript");
    }
  }
  if (path === "/company/startup-profile") {
    assert(body.includes("proprietary software"), "Startup profile must identify product ownership");
    assert(body.includes("/products/vidyaluma"), "Startup profile must link to the flagship product");
  }
  if (path === "/company/faq") {
    faqHtml = body;
    const faq = structured.find((item) => item["@type"] === "FAQPage");
    assert.equal(faq?.mainEntity?.length, 9 + leaders.length, "Expected company and leadership answers");
    const founderQuestion = faq.mainEntity.find((item) => item.name === "Who is Vamsi Marripudi?");
    assert.equal(founderQuestion?.acceptedAnswer.text, vamsiAnswer);
    assert.equal(founderQuestion.about.image, primaryPortrait);
    assert.equal(founderQuestion.about.url, canonicalOrigin + vamsiPath);
    assert(tags(body, "a").some((link) => link.href === vamsiPortraits[0]));
    assert(faq.mainEntity.some((item) => item.name === "Who is Anand Kumar Gowripattapu?" && item.acceptedAnswer.text === anandAnswer));
    assert(faq.mainEntity.some((item) => item.name.includes("consultancy")));
    assert(faq.mainEntity.some((item) => item.name.includes("business model")));
    const text = decode(body.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<[^>]*>/g, ""));
    for (const item of faq.mainEntity) { assert(text.includes(item.name)); assert(text.includes(item.acceptedAnswer.text)); }
    assert(links.some((link) => link.rel === "alternate" && link.type === "text/markdown" && link.href.endsWith("/company/faq.md")));
  }
  results.push({ check: "rendered-public-page", path, result: "PASS" });
}

if (base.hostname !== "www.kraviaprivatelimited.com") {
  // Next can start streaming before notFound() resolves. Both cases must exclude the page from search.
  const missing = await fetch(new URL(profileRoot + "unpublished-test", base), { signal: AbortSignal.timeout(25000) });
  const html = await missing.text();
  assert([200, 404].includes(missing.status));
  assert(tags(html, "meta").some((meta) => meta.name === "robots" && /noindex/i.test(meta.content)));
  assert(!html.includes('"@type":"ProfilePage"'));
  results.push({ check: "unknown-profile-excluded", result: "PASS" });
}

const { body: robots } = await get("/robots.txt");
const agents = ["Googlebot", "bingbot", "Applebot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Perplexity-User", "Claude-SearchBot", "Claude-User", "*"];
const blocked = ["/admin", "/api", "/auth", "/corporate", "/office", "/finance", "/privacy-request", "/legal/preview"];
const groups = robots.split(/\n\s*\n/);
for (const agent of agents) {
  const group = groups.find((value) => value.split("\n").includes(`User-Agent: ${agent}`));
  assert(group, `Missing ${agent} policy`);
  assert(group.includes("Allow: /"));
  for (const path of blocked) assert(group.split("\n").includes(`Disallow: ${path}`), `${agent}: ${path} boundary missing`);
}
assert(robots.includes(`Sitemap: ${canonicalOrigin}/sitemap.xml`));
results.push({ check: "crawler-policies", groups: agents.length, result: "PASS" });

const { body: sitemap } = await get("/sitemap.xml");
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => decode(match[1]));
assert(urls.length > 10);
assert.equal(new Set(urls).size, urls.length, "Duplicate sitemap URLs");
assert(urls.includes(`${canonicalOrigin}/company/faq`));
for (const path of profilePaths) assert(urls.includes(canonicalOrigin + path), `Missing profile ${path}`);
const founderEntry = sitemap.split(/<url>/).find((entry) => entry.includes(`<loc>${canonicalOrigin}${vamsiPath}</loc>`));
for (const path of vamsiPortraits) {
  assert(founderEntry?.includes(`<image:loc>${canonicalOrigin}${path}</image:loc>`));
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(25000) });
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get("content-type") || "", /^image\/webp/);
  assert(!/noindex|noimageindex/i.test(response.headers.get("x-robots-tag") || ""));
  assert((await response.arrayBuffer()).byteLength > 0);
}
results.push({ check: "founder-portrait-sitemap-and-images", images: vamsiPortraits.length, result: "PASS" });
assert(sitemap.includes(`<image:loc>${canonicalOrigin}/team/anand-kumar-gowripattapu.webp</image:loc>`));
assert(urls.includes(`${canonicalOrigin}/company/startup-profile`), "Startup profile must be listed in public sitemap");
for (const value of urls) {
  const url = new URL(value);
  assert.equal(url.origin, canonicalOrigin);
  assert.equal(url.search, "");
  assert.equal(url.hash, "");
  assert(!blocked.some((path) => url.pathname === path || url.pathname.startsWith(`${path}/`)));
  assert(!["/trust/privacy", "/trust/security", "/products/recruitflow"].includes(url.pathname));
}
results.push({ check: "canonical-sitemap", urls: urls.length, result: "PASS" });

for (const path of ["/llms.txt", "/llms-full.txt", "/company/faq.md"]) {
  const { response, body } = await get(path);
  assert.match(response.headers.get("content-type") || "", path.endsWith(".md") ? /text\/markdown/ : /text\/plain/);
  assert(body.startsWith("# KRAVIA"));
  assert(body.includes(vamsiAnswer) && body.includes(primaryPortrait) && body.includes(canonicalOrigin + vamsiPath), `${path}: missing founder source or portrait`);
  assert(body.includes(anandAnswer) && body.includes(canonicalOrigin + anandPath), `${path}: missing leadership source`);
  assert(!body.includes("<html"));
  assert(body.includes(canonicalOrigin));
  assert(!body.includes("https://kraviaprivatelimited.com"));
  assert(!body.includes("AANCK0043M"));
  for (const prefix of blocked) assert(!body.includes(`${canonicalOrigin}${prefix}/`));
  if (path !== "/llms.txt") {
    assert(body.includes("What is KRAVIA?"));
    assert(body.includes("not a claim of general availability"));
    assert(response.headers.get("link").includes(`${canonicalOrigin}/company/faq>; rel="canonical"`));
  }
  results.push({ check: "machine-readable-content", path, result: "PASS" });
}
assert(faqHtml.includes("/llms.txt"));

for (const agent of ["Googlebot", "bingbot", "OAI-SearchBot", "PerplexityBot", "Claude-SearchBot"]) {
  const { body } = await get("/", agent);
  assert(body.includes('"@type":"WebSite"'));
  assert(body.includes('"name":"KRAVIA"'));
  const profile = await get(anandPath, agent);
  assert(profile.body.replace(/<script\b[\s\S]*?<\/script>/gi, "").includes(anandAnswer), `${agent}: leadership answer missing`);
  assert(!/noindex/i.test(profile.response.headers.get("x-robots-tag") || ""));
  const founder = await get(vamsiPath, agent);
  assert(founder.body.replace(/<script\b[\s\S]*?<\/script>/gi, "").includes(vamsiAnswer), `${agent}: founder answer missing`);
  assert(tags(founder.body, "meta").some((m) => m.property === "og:image" && m.content === primaryPortrait));
  assert(!/noindex|noimageindex/i.test(founder.response.headers.get("x-robots-tag") || ""));
  results.push({ check: "home-and-leadership-user-agent-response", agent, result: "PASS" });
}

console.log(JSON.stringify({ target: base.origin, checks: results.length, status: "PASS", results }, null, 2));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Search discovery smoke test\n\n**PASS** — ${results.length} checks on ${base.origin}.\n\nRendered canonicals, site name, preserved favicon, public FAQ/JSON-LD parity, crawler boundaries, canonical sitemap and text endpoints passed. User-agent checks are HTTP tests from this runner, not proof of a search engine's actual crawl or indexing.\n`);
