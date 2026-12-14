import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Offline preflight only. This is not authorization, independent verification,
// a payroll rule, a policy publication or a production activation mechanism.
export const POLICY_IDS = Object.freeze(Array.from({ length: 25 }, (_, i) => `EMP-${String(i + 1).padStart(2, '0')}`));
export const REVIEW_GATES = Object.freeze(['legal', 'finance', 'corporate', 'integration', 'independent_qa']);
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const nonblank = x => typeof x === 'string' && x.trim().length > 0;
const date = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;

export function checkEmployeePolicyBundle(bundle) {
  const errors = [], blockers = [];
  if (!record(bundle)) return { valid: false, status: 'BLOCKED', errors: ['bundle:object_required'], blockers };
  if (bundle.schema_version !== 1) errors.push('bundle:unsupported_schema');
  if (!nonblank(bundle.version)) errors.push('bundle:version_required');
  if (!date(bundle.decision_date)) errors.push('bundle:decision_date_invalid');
  if (bundle.status !== 'MANAGEMENT_BASELINE') errors.push('bundle:unsupported_status');
  if (bundle.effective_on == null) blockers.push('bundle:effective_date_not_approved');
  else if (!date(bundle.effective_on) || (date(bundle.decision_date) && bundle.effective_on < bundle.decision_date)) errors.push('bundle:effective_date_invalid');
  for (const key of ['higher_applicable_entitlement_required', 'accrued_and_vested_entitlements_preserved', 'no_unverified_benefits_as_active', 'legal_review_required']) {
    if (bundle.statutory_safeguards?.[key] !== true) errors.push(`bundle:missing_safeguard:${key}`);
  }
  const seen = new Set();
  for (const entry of Array.isArray(bundle.decisions) ? bundle.decisions : []) {
    if (!record(entry) || !POLICY_IDS.includes(entry.id)) { errors.push('decision:unknown_id'); continue; }
    const id = entry.id;
    if (seen.has(id)) { errors.push(`${id}:duplicate`); continue; }
    seen.add(id);
    if (entry.status !== 'MANAGEMENT_APPROVED' || !nonblank(entry.title) || !nonblank(entry.target_module) || !record(entry.decision) || Object.keys(entry.decision).length === 0) errors.push(`${id}:invalid_decision`);
    for (const gate of REVIEW_GATES) {
      const review = entry.evidence?.[gate];
      if (!record(review) || review.outcome !== 'ACCEPTED' || !nonblank(review.reference) || !nonblank(review.prepared_by) || !nonblank(review.reviewed_by) || !date(review.reviewed_on)) { blockers.push(`${id}:${gate}:missing_accepted_evidence`); continue; }
      if (review.prepared_by.trim() === review.reviewed_by.trim()) blockers.push(`${id}:${gate}:self_review`);
      if (date(bundle.decision_date) && review.reviewed_on < bundle.decision_date) blockers.push(`${id}:${gate}:stale_evidence`);
    }
  }
  for (const id of POLICY_IDS) if (!seen.has(id)) errors.push(`${id}:missing`);
  return { valid: errors.length === 0, status: errors.length || blockers.length ? 'BLOCKED' : 'READY_FOR_INDEPENDENT_REVIEW', errors, blockers, decisionCount: seen.size };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 3) throw new Error('usage');
    const result = checkEmployeePolicyBundle(JSON.parse(readFileSync(process.argv[2], 'utf8')));
    // Report only known policy IDs and diagnostic codes, not the private payload.
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = !result.valid ? 2 : result.status === 'BLOCKED' ? 1 : 0;
  } catch {
    console.error('Unable to read policy bundle. Usage: node employee-policy-release-check.mjs <private-json-file>');
    process.exitCode = 2;
  }
}
