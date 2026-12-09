# VidyaLuma growth bridge

KRAVIA Office Sales CRM includes a read-only VidyaLuma executive panel. It uses a same-origin BFF route, first-party Office identity, OWNER/DIRECTOR roles and company-scope sales.crm.read permission. The BFF signs a GET to the fixed VidyaLuma API host; no bridge secret or raw school data reaches the browser.

Set CRM_OFFICE_BRIDGE_ENABLED=true and CRM_OFFICE_BRIDGE_SECRET to the same separately generated 64-character hexadecimal key configured in VidyaLuma SSM. Keep both integrations disabled until staging and live authorization checks pass. Do not reuse session or provider secrets. No deployment or secret provisioning is performed by this change.

The panel shows source counts and verified gross INR receipts only, rejects malformed, stale and nonreconciling payloads, and never imports school contacts or writes to either CRM. The existing Office commercial handoff remains unchanged. Gross receipt figures are not a substitute for reconciled accounting revenue.

Acceptance: run Office lint/typecheck/tests/build, VidyaLuma CRM regression and P0 integration checks, cross-system signed GET plus invalid-signature/replay-window checks, authorization-denied and disabled/unavailable states, and authenticated executive browser inspection.
