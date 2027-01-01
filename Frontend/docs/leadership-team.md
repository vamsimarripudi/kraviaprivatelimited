# Leadership & Team

The public page at `/company/leadership`, the Company and About previews, and the structured data use the approved profiles in `lib/leadership.ts`. The two founders and two other executives appear in separate sections. Both use a two-column layout on larger screens and a single column on mobile.

| Profile | Role | Personal social links |
| --- | --- | --- |
| Vamsi Marripudi | Founder & CTO | LinkedIn, Instagram, X |
| Satish Manohar Pennada | Co-Founder, CEO & CFO | LinkedIn |
| Jaya Satyanarayana Mangam | Chief Operating Officer | LinkedIn |
| Anand Kumar Gowripattapu | Chief Revenue Officer & Chief Digital Officer | LinkedIn |

## Portraits and contact links

Use the supplied photograph for each person. Store the optimised 256 × 256 WebP card portrait at `public/team/<profile-id>.webp`. The circular frames measure 128px on desktop, 104px on mobile and 48px in previews. The default portrait is a fallback when an image fails to load.

If the person has published larger WebP versions for search, replace them together with the card photo. The first entry in `portrait.renditions` is the official square portrait. The profile, social previews, company FAQ and AI reading guides link to it. The other crops also appear in the person's structured data and the image sitemap. Keep original camera files private and strip embedded metadata from all public versions. Verify the crops and update the portrait integrity tests. Set `dateModified` to the actual date of a substantive profile change.

Profile contact buttons use each person's corporate email and approved social accounts. Store canonical profile URLs without sharing parameters. The same social links appear in the person's structured data. Company social links remain separate.

## Search and public answers

The directory and the Company and About previews link to `/company/leadership/<profile-id>`. Only approved profiles get a page and a sitemap entry. Preserve each existing directory anchor because the company, directory and individual page use it as the same person's structured data identifier.

Write the first biography paragraph as one sentence with the person's full name, role and company. The profile description, company FAQ, `/company/faq.md`, `/llms.txt` and `/llms-full.txt` reuse this answer. Keep separate full role names in `jobTitles` when the display title uses abbreviations for multiple roles.

## Release checks

Run the production dependency audit, secret scan, lint, typecheck, full tests and production build from `Frontend/`. Check portrait hashes, responsive layout, profile anchors, contact destinations and structured data. Publish approved changes only after the production dependency check passes.

Run `node scripts/search-smoke.mjs` against the production build on local port 3100. After release, repeat with `SEARCH_SMOKE_BASE_URL=https://www.kraviaprivatelimited.com`. These checks verify public responses. Use the search provider's inspection tools to confirm indexing.
