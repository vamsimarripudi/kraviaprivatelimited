import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { makeGrowthReadHeaders, parseGrowthResponse } from "@/lib/office/vidyaluma-growth-server";
const stamp="1796800800000",key="ab".repeat(32);
describe("VidyaLuma growth bridge contract",()=>{
  it("binds the signature to the read-only path and timestamp",()=>{
    const headers=makeGrowthReadHeaders(key,stamp);
    expect(headers["x-kravia-growth-signature"]).toBe(createHmac("sha256",Buffer.from(key,"hex")).update("kravia-office-growth-v1\nGET\n/internal-integrations/kravia-office/growth/v1\n"+stamp).digest("hex"));
    expect(()=>makeGrowthReadHeaders("invalid",stamp)).toThrow();
  });
  it("rejects stale, mismatched, and unexpected personal data",()=>{
    const observedAt=new Date(Number(stamp)).toISOString();
    const aggregate={schemaVersion:1,source:"vidyaluma-canonical-crm",observedAt,currency:"INR",leads:2,active:1,won:1,lost:0,nurture:0,pendingInternalWork:1,verifiedPaidReceipts:1,grossVerifiedReceiptPaise:10000,excludedUnverifiedOrConflictingReceipts:0,receiptBasis:"recorded_verified_gross_receipts_not_net_revenue"};
    expect(parseGrowthResponse({ok:true,aggregate},Number(stamp)).leads).toBe(2);
    expect(()=>parseGrowthResponse({ok:true,aggregate:{...aggregate,email:"private@example.test"}},Number(stamp))).toThrow();
    expect(()=>parseGrowthResponse({ok:true,aggregate:{...aggregate,leads:10}},Number(stamp))).toThrow();
    expect(()=>parseGrowthResponse({ok:true,aggregate},Number(stamp)+180000)).toThrow();
  });
});
