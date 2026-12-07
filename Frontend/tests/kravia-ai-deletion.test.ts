import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { kraviaAiPolicyDisclosures, kraviaAiProduct } from "../lib/kravia-ai";

const page = readFileSync(new URL("../app/account-deletion/kravia-ai/page.tsx", import.meta.url), "utf8");
const product = readFileSync(new URL("../lib/kravia-ai.ts", import.meta.url), "utf8");
const route = readFileSync(new URL("../app/api/account-deletion/kravia-ai/route.ts", import.meta.url), "utf8");
const form = readFileSync(new URL("../components/kravia-ai-deletion-request.tsx", import.meta.url), "utf8");
const legalReader = readFileSync(new URL("../components/legal-document.tsx", import.meta.url), "utf8");
const footer = readFileSync(new URL("../components/footer.tsx", import.meta.url), "utf8");
const trustCenter = readFileSync(new URL("../components/legal-trust-center.tsx", import.meta.url), "utf8");
const sitemap = readFileSync(new URL("../app/sitemap.ts", import.meta.url), "utf8");

describe("KRAVIA AI public privacy integration", () => {
  it("keeps the verified product identifiers in one public facts source", () => {
    expect(kraviaAiProduct).toMatchObject({
      name: "KRAVIA AI",
      operator: "KRAVIA PRIVATE LIMITED",
      androidPackage: "com.kraviaprivatelimited.kraviaai",
      memberWebsite: "https://ai.kraviaprivatelimited.com",
      backend: "https://api.ai.kraviaprivatelimited.com",
      mobileConfiguration: "https://app.ai.kraviaprivatelimited.com",
      privacyEmail: "privacy@kraviaprivatelimited.com",
    });
  });

  it("adds the product notice to all five policy readers without replacing the governed reader", () => {
    expect(Object.keys(kraviaAiPolicyDisclosures)).toEqual(expect.arrayContaining(["privacy", "ai-policy", "data-rights", "retention-deletion", "subprocessors"]));
    expect(legalReader).toContain("KraviaAiPolicyNotice");
    expect(legalReader).toContain("kraviaAiPolicySlugs");
  });

  it("publishes a public, app-install-free deletion route and links it from trust surfaces", () => {
    expect(page).toContain("KRAVIA AI — Account and Data Deletion");
    expect(page).toContain("cannot sign in or no longer have the app installed");
    expect(product).toContain("api.ai.kraviaprivatelimited.com");
    expect(product).toContain("app.ai.kraviaprivatelimited.com");
    expect(page).toContain("kraviaAiProduct.mobileConfiguration");
    expect(page).toContain("/legal/privacy");
    expect(page).toContain("/legal/data-rights");
    expect(page).toContain("/legal/retention-deletion");
    expect(page).toContain("/legal/subprocessors");
    expect(footer).toContain("/account-deletion/kravia-ai");
    expect(trustCenter).toContain("/account-deletion/kravia-ai");
    expect(sitemap).toContain("account-deletion/kravia-ai");
  });

  it("accepts only the deletion fields needed for a private case and never asks for secrets", () => {
    expect(route).toContain('z.literal("KRAVIA_AI")');
    expect(route).toContain('z.literal("ACCOUNT_DELETION")');
    expect(route).toContain("KRAVIA_AI_ACCOUNT_DELETION");
    expect(route).toContain('privacyAcknowledged: "true"');
    expect(form).toContain('name="website"');
    expect(form).toContain('name="email"');
    expect(form).toContain('name="deletionScope"');
    expect(form).toContain('name="confirmation"');
    expect(form).not.toMatch(/name="password"|name="otp"|name="apiKey"|name="identityDocument"/i);
    expect(form).toContain("Never include a password");
  });
});
