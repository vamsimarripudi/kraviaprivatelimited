import { z } from "zod";

const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
export const vidyaLumaGrowthAggregate = z.strictObject({
  schemaVersion:z.literal(1),
  source:z.literal("vidyaluma-canonical-crm"),
  observedAt:z.string().datetime({offset:true}),
  currency:z.literal("INR"),
  leads:count,active:count,won:count,lost:count,nurture:count,
  pendingInternalWork:count,verifiedPaidReceipts:count,grossVerifiedReceiptPaise:count,
  excludedUnverifiedOrConflictingReceipts:count,
  receiptBasis:z.literal("recorded_verified_gross_receipts_not_net_revenue"),
}).refine(value=>value.active+value.won+value.lost+value.nurture===value.leads,{message:"CRM aggregate does not reconcile"});
export type VidyaLumaGrowthAggregate = z.infer<typeof vidyaLumaGrowthAggregate>;
