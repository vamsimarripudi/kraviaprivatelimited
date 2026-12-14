# Employee policy release preflight

This is a non-activating engineering candidate. The public repository must not contain internal policy amounts, employee data, actual review evidence, or the private approved baseline. Store them in an access-controlled location outside Git.

Run from Frontend:

```sh
node --test scripts/employee-policy-release-check.node-test.mjs
node scripts/employee-policy-release-check.mjs /secure/location/private-policy-bundle.json
```

Exit code 0 means the submitted structure is ready for independent review, **not** that it is approved, valid in law, or ready for deployment. Exit 1 means missing qualification evidence; exit 2 means invalid structure or unreadable input. A reference string is not evidence verification. The verifier does not authenticate actors, retrieve or attest evidence, validate the substance of each policy, write data, publish policies or enforce runtime access. Do not use it as an authorization boundary.

The input schema is version 1. The root carries version, decision_date, effective_on (null until formally confirmed), status MANAGEMENT_BASELINE, statutory_safeguards, and decisions. Each decision EMP-01 to EMP-25 has title, target_module, decision (nonempty object), status MANAGEMENT_APPROVED, and evidence for legal, finance, corporate, integration and independent_qa. Each accepted review records outcome ACCEPTED, reference, prepared_by, reviewed_by, and reviewed_on. Review identities and evidence must be verified through existing authenticated governance mechanisms. An independently approved common review can be referenced by several decisions where it expressly covers each. Never fabricate a reference just to satisfy the preflight.

## Integration gates

- Preserve canonical office_policies, office_policy_versions, and acknowledgement records. Use existing policy publishing authority.
- Reuse office_payroll_rule_versions and existing payroll review functions. Preserve historical pay, accrued benefits and independently approved rule versions.
- Reconcile weekday premium floors, statutory overtime versus additional contractual hours, holiday classification and Flex Day eligibility before any pay change. Do not weaken existing protections by replacing constants.
- Map leave, holiday, attendance and payroll policies to existing worktime and payroll workflows; reconcile accrual, holidays and separation calculations against qualified legal review.
- Use existing workforce, people development, travel, asset, ethics and governance modules. Define explicit acceptance tests and source-of-truth ownership for uncovered features. No new parallel HR or payroll system.
- Real insurance enrollment, retirement registrations, salary benchmarks and corporate equity approvals remain external prerequisites. Do not display benefits as active without verified evidence.
- Validate policy changes in isolated staging, including negative authorization tests, maker-checker checks, date boundaries, historical entitlements, rollback and runtime evidence. Retain current production behavior until separately authorized.
- Integrate the release check into the existing qualification pipeline only after independent review of this candidate. Do not add a competing release workflow.

No database migration, role assignment, runtime integration, payroll change, policy publication, or production deployment is included in this change.
