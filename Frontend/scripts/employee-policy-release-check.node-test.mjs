import test from 'node:test';
import assert from 'node:assert/strict';
import { checkEmployeePolicyBundle, POLICY_IDS, REVIEW_GATES } from './employee-policy-release-check.mjs';

// Synthetic fixtures only. No employee data or approved monetary values.
const bundle = () => ({
  schema_version: 1, version: 'test', status: 'MANAGEMENT_BASELINE', decision_date: '2026-01-01', effective_on: '2026-02-01',
  statutory_safeguards: { higher_applicable_entitlement_required: true, accrued_and_vested_entitlements_preserved: true, no_unverified_benefits_as_active: true, legal_review_required: true },
  decisions: POLICY_IDS.map(id => ({ id, title: 'Test', target_module: 'Test', status: 'MANAGEMENT_APPROVED', decision: { example: true }, evidence: Object.fromEntries(REVIEW_GATES.map(gate => [gate, { outcome: 'ACCEPTED', reference: 'synthetic-only', prepared_by: 'maker', reviewed_by: 'checker', reviewed_on: '2026-01-02' }])) }))
});
test('complete structure is only ready for independent review, never active', () => {
  assert.equal(checkEmployeePolicyBundle(bundle()).status, 'READY_FOR_INDEPENDENT_REVIEW');
});
test('missing effective date and missing evidence block release', () => {
  const x = bundle(); x.effective_on = null; x.decisions[0].evidence.finance = null;
  const r = checkEmployeePolicyBundle(x); assert.equal(r.valid, true); assert.equal(r.status, 'BLOCKED'); assert.ok(r.blockers.includes('EMP-01:finance:missing_accepted_evidence'));
});
test('duplicate and missing IDs are invalid', () => {
  const x = bundle(); x.decisions[1].id = x.decisions[0].id;
  const r = checkEmployeePolicyBundle(x); assert.equal(r.valid, false); assert.ok(r.errors.includes('EMP-01:duplicate')); assert.ok(r.errors.includes('EMP-02:missing'));
});
test('self-review and stale review evidence are blocked', () => {
  const x = bundle(); x.decisions[0].evidence.legal.reviewed_by = 'maker'; x.decisions[1].evidence.corporate.reviewed_on = '2025-12-31';
  const r = checkEmployeePolicyBundle(x); assert.ok(r.blockers.includes('EMP-01:legal:self_review')); assert.ok(r.blockers.includes('EMP-02:corporate:stale_evidence'));
});
test('invalid dates and removal of statutory protections are rejected', () => {
  const x = bundle(); x.effective_on = '2026-02-30'; x.statutory_safeguards.accrued_and_vested_entitlements_preserved = false;
  const r = checkEmployeePolicyBundle(x); assert.equal(r.valid, false); assert.ok(r.errors.includes('bundle:effective_date_invalid')); assert.ok(r.errors.includes('bundle:missing_safeguard:accrued_and_vested_entitlements_preserved'));
});
test('malformed or purported active payload is invalid', () => {
  assert.equal(checkEmployeePolicyBundle(null).valid, false);
  const x = bundle(); x.status = 'ACTIVE'; assert.equal(checkEmployeePolicyBundle(x).valid, false);
});
