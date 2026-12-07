import { z } from "zod";
import { submitSupportIntake } from "@/lib/corporate/support-intake";

const requestSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  organisation: z.string().trim().max(160).optional(),
  product: z.literal("KRAVIA_AI"),
  requestType: z.literal("ACCOUNT_DELETION"),
  deletionScope: z.enum(["FULL_ACCOUNT", "CONTENT_ONLY"]),
  clarification: z.string().trim().max(2000).optional(),
  confirmation: z.literal("true"),
  website: z.string().max(0).optional(),
});

export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return Response.json({ error: "Please provide the account email, name, deletion scope and confirmation." }, { status: 400 });
  const scopeLabel = parsed.data.deletionScope === "FULL_ACCOUNT" ? "Entire KRAVIA AI account and associated personal data" : "Conversations, memories and private content only";
  const clarification = parsed.data.clarification?.trim();
  return submitSupportIntake(request, {
    name: parsed.data.name,
    email: parsed.data.email,
    organisation: parsed.data.organisation,
    privacyAcknowledged: "true",
    website: parsed.data.website,
    subject: "KRAVIA AI account and data deletion request",
    description: [
      "Product: KRAVIA AI",
      "Request type: ACCOUNT_DELETION",
      `Requested scope: ${scopeLabel}`,
      clarification ? `Requester clarification: ${clarification}` : null,
      "Requester confirmed that this is a deletion review request and that shared or legally retained records may be handled separately.",
    ].filter(Boolean).join("\n\n"),
  }, {
    category: "KRAVIA AI account deletion",
    queue: "TRUST_DPDPA",
    requestKind: "KRAVIA_AI_ACCOUNT_DELETION",
    source: "DPDP_PORTAL",
    rateLimit: 3,
  });
}
