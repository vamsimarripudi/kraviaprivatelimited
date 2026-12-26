import { corporateIdentity } from "./corporate-content";

/** Owner-supplied public profiles and product identity assets. */
export type LeadershipImage = {
  src: `/team/${string}` | `/brand/${string}`;
  width: number;
  height: number;
  objectPosition?: string;
};

export type TeamProfile = {
  id: string;
  name: string;
  initials: string;
  group: "founder" | "team";
  title: string;
  roleDetail: string;
  jobTitles?: readonly string[];
  disciplines: readonly string[];
  /** The opening sentence also answers "Who is ...?" in the FAQ and discovery files. */
  biography: readonly [string, ...string[]];
  responsibilities: readonly string[];
  contribution: string;
  portrait: LeadershipImage | null;
  email: string | null;
  linkedIn: `https://www.linkedin.com/in/${string}` | `https://linkedin.com/in/${string}` | null;
  instagram?: `https://www.instagram.com/${string}`;
  x?: `https://x.com/${string}`;
  portfolio?: `https://${string}` | null;
  publicationStatus: "approved" | "draft";
};

export const leadershipPath = "/company/leadership";
export const leadershipTitle = "Leadership & Team";
export const leadershipDescription = "Meet Vamsi Marripudi, Satish Manohar Pennada, Jaya Satyanarayana Mangam and Anand Kumar Gowripattapu, the people leading KRAVIA.";

export const startupOverview = {
  heading: "The people building KRAVIA.",
  introduction: "An early-stage, founder-led Indian technology startup building purposeful software products.",
  stage: "Pre-revenue · Product development",
  founded: "2026",
  paragraphs: [
    "KRAVIA PRIVATE LIMITED is a product-focused technology company developing software, intelligent systems and digital infrastructure around practical organisational needs. We are currently in our pre-revenue product development stage, with VidyaLuma as our flagship product.",
    "Vamsi leads product planning and day-to-day technical execution. Satish oversees the business and its finances while developing backend services for the VidyaLuma AI Tutor. Jaya coordinates operations across the company. Anand leads revenue and digital strategy.",
  ],
} as const;

export const defaultProfileImage: LeadershipImage = { src: "/team/default-profile.webp", width: 204, height: 192, objectPosition: "50% 50%" };

export const leadershipAssets: { vidyalumaLogo: LeadershipImage | null } = {
  vidyalumaLogo: { src: "/brand/vidyaluma-logo.png", width: 636, height: 474 },
};

const revenueAndDigitalRoles = ["Chief Revenue Officer", "Chief Digital Officer"] as const;

export const teamProfiles: readonly TeamProfile[] = [
  {
    id: "vamsi-marripudi",
    name: "Vamsi Marripudi",
    initials: "VM",
    group: "founder",
    title: "Founder & CTO",
    roleDetail: "Chief Technology Officer",
    disciplines: ["Product Architect", "Full-Stack Developer", "Director"],
    biography: [
      "Vamsi Marripudi is the Founder and Chief Technology Officer (CTO) of KRAVIA PRIVATE LIMITED.",
      "He leads AI engineering, product architecture and hands-on software development, including technical direction for VidyaLuma.",
    ],
    responsibilities: ["AI engineering", "Product architecture", "Full-stack development", "Day-to-day technical execution"],
    contribution: "AI Engineering & Product Architecture",
    portrait: { src: "/team/vamsi-marripudi.webp", width: 256, height: 256, objectPosition: "50% 50%" },
    email: "Vamsi@kraviaprivatelimited.com",
    linkedIn: "https://linkedin.com/in/vamsimarripudi/",
    instagram: "https://www.instagram.com/vamsi.compile/",
    x: "https://x.com/myselfvamsi27",
    portfolio: null,
    publicationStatus: "approved",
  },
  {
    id: "satish-manohar-pennada",
    name: "Satish Manohar Pennada",
    initials: "SP",
    group: "founder",
    title: "Co-Founder, CEO & CFO",
    roleDetail: "Chief Executive Officer & Chief Financial Officer",
    disciplines: ["Full-Stack Developer", "Director"],
    biography: [
      "Satish Manohar Pennada is the Co-Founder, Chief Executive Officer (CEO) and Chief Financial Officer (CFO) of KRAVIA PRIVATE LIMITED.",
      "He works on backend engineering and the design and implementation of the VidyaLuma AI Tutor, which is in development.",
    ],
    responsibilities: ["Backend development", "VidyaLuma AI Tutor design", "Implementation and fulfilment", "Technical collaboration"],
    contribution: "Backend Engineering & VidyaLuma AI Tutor Design and Fulfilment",
    portrait: { src: "/team/satish-manohar-pennada.webp", width: 256, height: 256, objectPosition: "50% 50%" },
    email: "Satish@kraviaprivatelimited.com",
    linkedIn: "https://linkedin.com/in/satish-manohar-9699a2253/",
    publicationStatus: "approved",
  },
  {
    id: "jaya-satyanarayana-mangam",
    name: "Jaya Satyanarayana Mangam",
    initials: "JM",
    group: "team",
    title: "Chief Operating Officer (COO)",
    roleDetail: "Company operations",
    disciplines: ["Operations", "Planning", "Team Coordination"],
    biography: [
      "Jaya Satyanarayana Mangam is the Chief Operating Officer (COO) of KRAVIA PRIVATE LIMITED.",
      "He turns company priorities into work plans, coordinates responsibilities across teams and follows up on delivery.",
    ],
    responsibilities: ["Operational planning", "Team coordination", "Delivery tracking"],
    contribution: "Operational Planning & Coordination",
    portrait: { src: "/team/jaya-satyanarayana-mangam.webp", width: 256, height: 256, objectPosition: "50% 50%" },
    email: "Satyanarayana@kraviaprivatelimited.com",
    linkedIn: "https://www.linkedin.com/in/jaya-satyanarayana-mangam-04b763451/",
    publicationStatus: "approved",
  },
  {
    id: "anand-kumar-gowripattapu",
    name: "Anand Kumar Gowripattapu",
    initials: "AKG",
    group: "team",
    title: "CRO & CDO",
    roleDetail: revenueAndDigitalRoles.join(" & "),
    jobTitles: revenueAndDigitalRoles,
    disciplines: ["Revenue", "Digital Strategy", "Customer Engagement"],
    biography: [
      "Anand Kumar Gowripattapu is the Chief Revenue Officer (CRO) and Chief Digital Officer (CDO) of KRAVIA PRIVATE LIMITED.",
      "He leads revenue planning and shapes how customers discover and engage with KRAVIA’s products through digital channels.",
    ],
    responsibilities: ["Revenue planning", "Digital strategy", "Customer outreach"],
    contribution: "Revenue Growth & Digital Strategy",
    portrait: { src: "/team/anand-kumar-gowripattapu.webp", width: 256, height: 256, objectPosition: "50% 50%" },
    email: "ak@kraviaprivatelimited.com",
    linkedIn: "https://www.linkedin.com/in/anand-gowripattapu-354667451/",
    publicationStatus: "approved",
  },
];

export function publishedTeam(profiles: readonly TeamProfile[] = teamProfiles): readonly TeamProfile[] {
  return profiles.filter((profile) => profile.publicationStatus === "approved");
}

const profileNetworks = [["linkedIn", "LinkedIn"], ["instagram", "Instagram"], ["x", "X"]] as const;

export function profileSocialLinks(person: TeamProfile) {
  return profileNetworks.flatMap(([platform, label]) => {
    const href = person[platform];
    return href ? [{ platform, label, href }] : [];
  });
}

export function teamPersonId(origin: string, id: string): string {
  return `${origin.replace(/\/$/, "")}${leadershipPath}#${id}`;
}

export function profilePath(person: TeamProfile): string {
  return `${leadershipPath}/${person.id}`;
}

export function publishedProfile(id: string, profiles: readonly TeamProfile[] = teamProfiles) {
  return publishedTeam(profiles).find((person) => person.id === id);
}

// Keep the existing person ID stable across the directory, organization and profile page.
function personSchema(base: string, person: TeamProfile) {
  const sameAs: string[] = profileSocialLinks(person).map((link) => link.href);
  if (person.portfolio) sameAs.push(person.portfolio);
  const url = base + profilePath(person);
  return {
    "@type": "Person",
    "@id": teamPersonId(base, person.id),
    name: person.name,
    url,
    mainEntityOfPage: { "@id": url + "#page" },
    jobTitle: person.jobTitles ?? person.title,
    ...(person.email ? { email: person.email } : {}),
    description: person.biography.join(" "),
    worksFor: { "@id": base + "#organization", "@type": "Corporation", name: corporateIdentity.legalName },
    ...(person.portrait ? { image: base + person.portrait.src } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function profileJsonLd(origin: string, person: TeamProfile) {
  if (person.publicationStatus !== "approved") return null;
  const base = origin.replace(/\/$/, "");
  const url = base + profilePath(person);
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": url + "#page",
    url,
    name: `${person.name}, ${person.title} at KRAVIA`,
    description: person.biography[0],
    isPartOf: { "@id": base + "#website" },
    publisher: { "@id": base + "#organization" },
    mainEntity: personSchema(base, person),
  };
}

/** Extends the site's existing company entity rather than defining a second company. */
export function leadershipRelationships(origin: string, profiles: readonly TeamProfile[] = teamProfiles) {
  const people = publishedTeam(profiles);
  return {
    founder: people.filter((person) => person.group === "founder").map((person) => ({ "@id": teamPersonId(origin, person.id) })),
    member: people.filter((person) => person.group === "team").map((person) => ({ "@id": teamPersonId(origin, person.id) })),
  };
}

export function leadershipJsonLd(origin: string, profiles: readonly TeamProfile[] = teamProfiles) {
  const base = origin.replace(/\/$/, "");
  const people = publishedTeam(profiles);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": `${base}${leadershipPath}#page`,
        url: `${base}${leadershipPath}`,
        name: leadershipTitle,
        description: leadershipDescription,
        about: { "@id": `${base}#organization` },
        mainEntity: people.map((person) => ({ "@id": teamPersonId(base, person.id) })),
      },
      ...people.map((person) => personSchema(base, person)),
    ],
  };
}

export function serializeLeadershipJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
