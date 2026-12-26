# Leadership & Team

The public page at `/company/leadership`, the Company and About previews, and the structured data use the approved profiles in `lib/leadership.ts`. The two founders and two other executives appear in separate sections. Both use a two-column layout on larger screens and a single column on mobile.

| Profile | Role | Personal social links |
| --- | --- | --- |
| Vamsi Marripudi | Founder & CTO | LinkedIn, Instagram, X |
| Satish Manohar Pennada | Co-Founder, CEO & CFO | LinkedIn |
| Jaya Satyanarayana Mangam | Chief Operating Officer | LinkedIn |
| Anand Kumar Gowripattapu | Chief Revenue Officer & Chief Digital Officer | LinkedIn |

## Portraits and contact links

Use the supplied photograph for each person. Store only the optimised 256 × 256 WebP portrait at `public/team/<profile-id>.webp` without personal image metadata. The circular frames measure 128px on desktop, 104px on mobile and 48px in previews. The default portrait is a fallback when an image fails to load.

Profile contact buttons use each person's corporate email and approved social accounts. Store canonical profile URLs without sharing parameters. The same social links appear in the person's structured data. Company and About previews link to the matching profile on the leadership page. Company social links remain separate.

## Release checks

Run the production dependency audit, secret scan, lint, typecheck, full tests and production build from `Frontend/`. Check portrait hashes, responsive layout, profile anchors, contact destinations and structured data. Publish approved changes only after the production dependency check passes.
