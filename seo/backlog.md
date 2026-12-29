# SEO backlog: leadsforliberty.com

Ordered by expected conversions per hour. Updated 2026-12-28. Still a young, quiet site, so indexing (level 1) and outside vouching (level 5) come before page polish. This repo is public: keep Search Console and Analytics numbers in the OpenSEO project memory, not here.

| # | Change | Page | Evidence | Expected effect | Effort | Owner |
|---|---|---|---|---|---|---|
| 1 | Google Business Profile: create or claim one (service-area business, address hidden), text ready in `seo/outreach/google-business-profile.md` | off-site | No profile linked from the site and none on file; not confirmed on Google Maps (paid lookup unavailable) | A way to appear in the local pack, plus a first outside signal | 1 h | User |
| 2 | In Search Console, request indexing for `/services/missed-call-text-back`, `/services/voice-ai`, `/services` | money pages, hub | URL Inspection 2026-12-28: discovered, never crawled | Money pages can appear in results at all | 5 min | User |
| 3 | Mark `generate_lead` as a key event in GA4 | sitewide | GA4 key events are `close_convert_lead`, `qualify_lead`, `purchase`; the site sends `generate_lead` (`app/lib/analytics.ts`) | Form leads show up as conversions | 2 min | User |
| 4 | List the business on discoverlibertyhill.com and other core citations (`seo/outreach/citations.md`) | off-site | Not in that directory's sitemap; another marketing company is | Local, relevant outside mentions | 1-2 h | User |
| 5 | Count phone taps: send a GA4 event on `tel:` clicks | sitewide | Phone is a conversion path and nothing records it; the header link was broken unnoticed until 2026-12-28 | Calls become measurable | 30 min | Next session |
| 6 | Make `/liberty-hill` answer the local marketing searches it is starting to show for (contractor marketing, SEO, lead generation, Google Ads), and replace the "Google Map embed coming soon" box | `/liberty-hill` | It gets most of the site's impressions; hero says "Booking Appointments Everywhere" and names none of those services until the third section | Better match for local buyers | 1 h | Next session, after PR #9 merges |
| 7 | Link `/services` from the header, and link the features named on `/pricing` and `/the-offer` to their service pages | nav, `/pricing`, `/the-offer` | No page body links to `/services`; `/pricing` body links only to `/the-offer`; `/services/voice-ai` has 1 body link | Stronger internal path to pages Google has not crawled | 30 min | Next session |
| 8 | Real founder photo and bio (owner supplies them) | `/about` | Known gap; buyers check who is behind a service | Trust before the call request | 30 min | User + next session |
| 9 | Publish the `/resources` articles or trim the list until they exist | `/resources` | Every article card says "Coming Soon" | A thin page linked from the header becomes useful | High | Later |
| 10 | Keyword and SERP research for capture-product searches (missed call text back, AI receptionist, answering service for contractors) | `/services/missed-call-text-back`, `/services/voice-ai` | Not run; paid data was unavailable in both sessions | Picks the 2-3 pages worth deepening | 1 h | Next session |
| 11 | Add `sameAs` to the LocalBusiness data once real profiles exist | `app/layout.tsx` | No profiles on file | Clearer entity for Google and AI answers | 15 min | Later |
