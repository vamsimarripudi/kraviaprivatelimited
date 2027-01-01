import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Mail } from "lucide-react";
import { LeadershipMedia } from "@/components/leadership/leadership-media";
import { SocialIcon } from "@/components/social-icon";
import { BreadcrumbJsonLd } from "@/components/structured-data";
import { corporateIdentity } from "@/lib/corporate-content";
import {
  leadershipPath, leadershipTitle, profileImages, profileJsonLd, profileLabel, profilePath, profileSocialLinks,
  publishedProfile, publishedTeam,
} from "@/lib/leadership";
import { buildPublicMetadata, serializeJsonLd } from "@/lib/search-metadata";
import { siteUrl } from "@/lib/site";
import styles from "./profile.module.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return publishedTeam().map(({ id }) => ({ slug: id }));
}

async function resolveProfile({ params }: Props) {
  const { slug } = await params;
  return publishedProfile(slug) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const person = await resolveProfile(props);
  const path = profilePath(person);
  const title = `${person.name}, ${person.title}`;
  const description = person.biography[0];
  const socialTitle = person.profileRole ? profileLabel(person) : `${title} | KRAVIA`;
  const images = profileImages(person).map((photo) => ({
    url: siteUrl + photo.src, width: photo.width, height: photo.height, alt: profileLabel(person),
  }));
  const metadata = buildPublicMetadata({ title, description, path });
  const { robots } = metadata;
  return {
    ...metadata,
    title: person.profileRole ? { absolute: socialTitle } : title,
    robots: person.portrait?.renditions && typeof robots === "object" && robots?.index
      ? { ...robots, "max-image-preview": "large" } : robots,
    openGraph: { ...metadata.openGraph, title: socialTitle, type: "profile", images },
    twitter: { card: "summary", title: socialTitle, description, site: "@KraviaOfficial", images: images.slice(0, 1) },
  };
}

export default async function LeadershipProfilePage(props: Props) {
  const person = await resolveProfile(props);
  const portrait = profileImages(person)[0];
  const pages = [
    { name: "Home", path: "/" },
    { name: "Company", path: "/company" },
    { name: leadershipTitle, path: leadershipPath },
  ];
  return (
    <>
      <BreadcrumbJsonLd items={[...pages, { name: person.name, path: profilePath(person) }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(profileJsonLd(siteUrl, person)) }} />
      <main id="main-content" className={`shell ${styles.page}`}>
        <nav aria-label="Breadcrumb" className={styles.crumbs}>
          {pages.map(({ name, path }) => <Link key={path} href={path}>{name}</Link>)}
          <span aria-current="page">{person.name}</span>
        </nav>
        <article aria-labelledby="profile-name">
          <header className={styles.heading}>
            <LeadershipMedia asset={portrait ?? null} name={person.profileRole ? profileLabel(person) : person.name} fallback={person.initials} />
            <div>
              <p className={styles.eyebrow}>{corporateIdentity.legalName}</p>
              <h1 id="profile-name">{person.name}</h1>
              <p className={styles.role}>{person.profileRole ?? person.title}</p>
            </div>
          </header>
          <div className={styles.details}>
            <section className={styles.biography} aria-labelledby="role-title">
              <h2 id="role-title" className={styles.eyebrow}>Role at KRAVIA</h2>
              {person.biography.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              <div className={styles.contacts}>
                {person.email && <a href={`mailto:${person.email}`}><Mail aria-hidden="true" />{person.email}</a>}
                {profileSocialLinks(person).map(({ platform, label, href }) => (
                  <a key={platform} href={href} target="_blank" rel="noopener noreferrer"
                    aria-label={`View ${person.name} on ${label} (opens in a new tab)`}>
                    <SocialIcon platform={platform} />{label}<ArrowUpRight aria-hidden="true" />
                  </a>
                ))}
                {person.portrait?.renditions && portrait && (
                  <a href={portrait.src} aria-label={`View the official portrait of ${person.name}`}>
                    Official portrait<ArrowUpRight aria-hidden="true" />
                  </a>
                )}
              </div>
            </section>
            <section className={styles.focus} aria-labelledby="focus-title">
              <h2 id="focus-title" className={styles.eyebrow}>Areas of focus</h2>
              <ul>{person.responsibilities.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
          </div>
        </article>
        <Link className={styles.back} href={`${leadershipPath}#${person.id}`}><ArrowLeft aria-hidden="true" />Back to leadership and team</Link>
      </main>
    </>
  );
}
