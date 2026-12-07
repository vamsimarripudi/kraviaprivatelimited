import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { KraviaAiDeletionRequest } from "@/components/kravia-ai-deletion-request";
import { SiteNav } from "@/components/site-nav";
import { kraviaAiProduct } from "@/lib/kravia-ai";
import { siteUrl } from "@/lib/site";

const pageTitle = "KRAVIA AI — Account and Data Deletion";

export const metadata: Metadata = {
  title: pageTitle,
  description: "Request deletion of a KRAVIA AI account and associated personal data through KRAVIA PRIVATE LIMITED's public privacy channel.",
  alternates: { canonical: kraviaAiProduct.deletionPath },
};

export default function KraviaAiAccountDeletionPage() {
  const deletionUrl = new URL(kraviaAiProduct.deletionPath, siteUrl).toString();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${deletionUrl}#webpage`,
    name: pageTitle,
    description: "Request deletion of a KRAVIA AI account and associated personal data through KRAVIA PRIVATE LIMITED's public privacy channel.",
    url: deletionUrl,
    isPartOf: { "@id": `${siteUrl}#website` },
    about: { "@type": "SoftwareApplication", name: kraviaAiProduct.name, applicationCategory: "ProductivityApplication", operatingSystem: "Web, Android", publisher: { "@type": "Organization", name: kraviaAiProduct.operator } },
  };
  return <><SiteNav /><main id="main-content">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
    <section className="page-hero shell"><p className="eyebrow">KRAVIA AI · PUBLIC DATA CONTROL</p><h1>Account and data deletion.</h1><p className="lede">A clear route to request deletion of your {kraviaAiProduct.name} account and associated personal data, even if you cannot sign in or no longer have the app installed.</p></section>
    <section className="shell" aria-labelledby="deletion-meaning-title"><div className="detail-shell"><div className="detail-section"><span>01</span><div><h2 id="deletion-meaning-title">What this request means</h2><p>KRAVIA AI is developed and operated by <strong>{kraviaAiProduct.operator}</strong>. A verified deletion request starts a controlled review with the KRAVIA AI operations and privacy functions. It is not temporary suspension or deactivation, and this public form does not provide the corporate website unrestricted access to member databases.</p><dl className="facts-grid"><div><dt>Application</dt><dd>{kraviaAiProduct.name}</dd></div><div><dt>Developer / operator</dt><dd>{kraviaAiProduct.operator}</dd></div><div><dt>Android package</dt><dd><code>{kraviaAiProduct.androidPackage}</code></dd></div><div><dt>Member website</dt><dd><a href={kraviaAiProduct.memberWebsite} target="_blank" rel="noopener noreferrer">{kraviaAiProduct.memberWebsite} <ArrowUpRight aria-hidden="true" /></a></dd></div><div><dt>Backend API</dt><dd><a href={kraviaAiProduct.backend} target="_blank" rel="noopener noreferrer">{kraviaAiProduct.backend} <ArrowUpRight aria-hidden="true" /></a></dd></div><div><dt>Mobile configuration</dt><dd><a href={kraviaAiProduct.mobileConfiguration} target="_blank" rel="noopener noreferrer">{kraviaAiProduct.mobileConfiguration} <ArrowUpRight aria-hidden="true" /></a><small>App-link and configuration service, not a separate consumer website.</small></dd></div><div><dt>Privacy contact</dt><dd><a href={`mailto:${kraviaAiProduct.privacyEmail}`}>{kraviaAiProduct.privacyEmail}</a></dd></div></dl></div></div>
      <div className="detail-section"><span>02</span><div><h2>What is addressed</h2><p>Where the request is eligible and verified, the workflow addresses account and profile information, sessions, prompts and responses, conversation history, saved memories, private uploads, generated artifacts, agent preferences, personal scheduled tasks, connector authorizations and tokens, identifiable search indexes or derived data, device registrations and pending operations.</p><p>Shared project resources, another member&apos;s data, KRAVIA Office records and records subject to a legal, security, accounting or dispute hold are handled separately. We explain any restricted retention instead of claiming that every copy disappears immediately.</p></div></div>
      <div className="detail-section"><span>03</span><div><h2>Verification and timing</h2><p>Provide the registered account email and enough context to locate the account. We do not ask for a password, one-time code, API key or full identity document in this public form. If a sensitive change requires more assurance, the privacy function uses proportionate verification through a controlled follow-up.</p><p>KRAVIA targets acknowledgement of privacy requests within 48 hours. Completion timing depends on verification, product systems, shared-resource review, backup expiration and any required legal retention. A case reference and tracking code confirm submission; they are not a completion certificate.</p></div></div>
      <div className="detail-section"><span>04</span><div><h2>Backups and providers</h2><p>Backups and external providers may follow separate retention schedules. A backup that cannot be individually edited immediately is restricted and expires under its approved schedule; deletion instructions are reapplied after restoration. Provider-side records are handled through the relevant provider and contract controls. This page does not claim zero provider retention, exclusive Indian residency or instant universal erasure.</p><p>Read the <Link href="/legal/privacy">Global Privacy Policy</Link>, <Link href="/legal/data-rights">Data Rights Policy</Link>, <Link href="/legal/retention-deletion">Retention and Deletion Policy</Link> and <Link href="/legal/subprocessors">Provider Transparency Notice</Link> for the corporate framework.</p></div></div>
    </div></section>
    <section className="shell"><KraviaAiDeletionRequest /></section>
    <section className="shell official" aria-labelledby="deletion-support-title"><p className="eyebrow">NEED HELP FIRST?</p><h2 id="deletion-support-title">Ask a privacy question before deleting.</h2><p>If you need to understand what will happen to a shared project, connector or retained record, use the <Link href="/privacy-request">Privacy Request channel</Link> or contact <a href={`mailto:${kraviaAiProduct.privacyEmail}`}>{kraviaAiProduct.privacyEmail}</a>.</p><Link className="text-link" href="/trust">Open Trust Center <ArrowUpRight aria-hidden="true" /></Link></section>
  </main><Footer /></>;
}
