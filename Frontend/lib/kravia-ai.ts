/**
 * Public KRAVIA AI product facts used by legal and deletion surfaces.
 *
 * Keep this deliberately small: it is not a secrets/configuration store. Values
 * here are the reviewed public identifiers and service endpoints that a person
 * needs to understand the product or submit a deletion request.
 */
export const kraviaAiProduct = {
  name: "KRAVIA AI",
  operator: "KRAVIA PRIVATE LIMITED",
  androidPackage: "com.kraviaprivatelimited.kraviaai",
  memberWebsite: "https://ai.kraviaprivatelimited.com",
  backend: "https://api.ai.kraviaprivatelimited.com",
  mobileConfiguration: "https://app.ai.kraviaprivatelimited.com",
  privacyEmail: "privacy@kraviaprivatelimited.com",
  deletionPath: "/account-deletion/kravia-ai",
} as const;

export const kraviaAiPolicySlugs = [
  "privacy",
  "ai-policy",
  "data-rights",
  "retention-deletion",
  "subprocessors",
] as const;

export type KraviaAiPolicySlug = (typeof kraviaAiPolicySlugs)[number];

export type KraviaAiDisclosure = {
  title: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
};

/**
 * Product-specific disclosures shown alongside the approved corporate policy.
 * Provider contracts, retention registers and product release approvals remain
 * the source of truth for operational commitments; this copy intentionally
 * calls out evidence still required rather than implying it.
 */
export const kraviaAiPolicyDisclosures: Record<KraviaAiPolicySlug, KraviaAiDisclosure> = {
  privacy: {
    title: "KRAVIA AI product notice",
    paragraphs: [
      `KRAVIA AI is a personal AI application developed and operated by ${kraviaAiProduct.operator}. The member website is ${kraviaAiProduct.memberWebsite}; its backend is ${kraviaAiProduct.backend}. The mobile configuration and app-link service is ${kraviaAiProduct.mobileConfiguration}. It is a configuration/service domain, not a separate consumer website.`,
      "When the feature is used, the relevant product account and identity details, authentication and session events, prompts and conversations, generated responses, deliberately uploaded documents/images/attachments, generated files, conversation history, agent instructions, preferences, projects, scheduled tasks and authorized agent activity may be processed to provide the requested function. Device authorization, diagnostic, IP and security-event information may be processed for access control, reliability and abuse prevention.",
      "The mobile client requests microphone access for an explicitly started live voice session and streams audio through the authorized voice path. The available product implementation does not establish a universal promise about raw-audio retention by every backend or provider, so this notice does not claim that raw audio is always retained or always erased immediately. Voice dictation, live voice processing, intentionally uploaded audio and transcripts are separate categories; the product and provider notices must be read for the applicable flow.",
      "KRAVIA AI may send the minimum relevant content to reviewed infrastructure providers to fulfil an authorized request. KRAVIA's corporate policy prohibits using private customer content to train general-purpose AI models, but provider-specific contract, configuration and retention evidence must support that commitment for the particular deployment. No zero-retention, exclusive residency or instant universal-erasure promise is made here.",
    ],
  },
  "ai-policy": {
    title: "KRAVIA AI responsible-use note",
    paragraphs: [
      "KRAVIA AI is assistive software, not a source of binding legal, medical, financial, employment or other high-impact decisions. Outputs can be wrong or incomplete and should be checked before consequential use. Agent actions are limited by account permissions and explicit task scope; irreversible or privacy-sensitive actions require appropriate confirmation or review.",
      "Personal memory is a separate, user-controlled feature where enabled. Reviewing, correcting, disabling or deleting saved memory is distinct from deleting the source conversation or a shared project resource. The product must make those controls and their result visible; disabling future personalization does not silently erase already saved memory.",
    ],
  },
  "data-rights": {
    title: "KRAVIA AI rights route",
    paragraphs: [
      `You do not need an account or an installed app to submit a KRAVIA AI privacy or deletion request. Use the dedicated deletion route at ${kraviaAiProduct.deletionPath} or contact ${kraviaAiProduct.privacyEmail}. We ask only for information needed to locate the account and assess the request, and use proportionate verification before disclosing or changing protected data.`,
      "A deletion request is a durable case submission, not proof that deletion has already completed. KRAVIA coordinates the request with the authorized KRAVIA AI operations workflow and protects other members, shared project resources, KRAVIA Office records and legally retained records from accidental deletion.",
    ],
  },
  "retention-deletion": {
    title: "KRAVIA AI deletion scope",
    paragraphs: [
      "Where the request is verified and eligible, the workflow addresses the KRAVIA AI account/profile, authentication sessions, conversations and prompts/responses, saved memories, private uploads and generated artifacts, agent preferences, scheduled tasks, connector authorizations/tokens, search indexes or other identifiable derivatives, device registrations and pending operations. Shared project material and records that KRAVIA or another party must retain are handled separately and are not silently removed from another member's account.",
      "The corporate retention framework does not automatically establish a KRAVIA AI conversation period. Product database, D1/R2, backup, audit and AI-provider schedules must be verified for the deployed release before a fixed duration is published. Backups may expire on their own schedule; if restored, approved deletion instructions must be reapplied. Legal, security, accounting and dispute holds can restrict deletion of a limited record.",
    ],
  },
  "subprocessors": {
    title: "KRAVIA AI provider roles",
    paragraphs: [
      "The KRAVIA AI repository identifies Cloudflare for backend execution/data services and security, Vercel for web hosting, and OpenAI for authorized AI inference, reasoning, research, image and supported audio processing. The member web and native clients call the KRAVIA AI API; the mobile configuration domain carries app-link and sign-in/service metadata.",
      "These role descriptions are not a substitute for the product-specific provider register. Processing locations, contractual safeguards, provider retention and training settings must be recorded and reviewed for the deployed release before KRAVIA publishes a provider-specific duration or residency promise. Connected applications may have their own controller responsibilities and independent records.",
    ],
  },
};
