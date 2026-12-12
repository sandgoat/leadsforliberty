# LeadsforLiberty

Lead capture and booking platform for local service businesses, live at **[leadsforliberty.com](https://leadsforliberty.com)**.

Visitors run a free marketing audit of their business website; each lead is emailed to the team, and visitors can request a call.

## Stack

- **Next.js 16** (App Router, TypeScript) on Vercel
- **Tailwind CSS**
- **Resend** — contact, call request, audit and newsletter leads are emailed to the team (`RESEND_API_KEY`; optional `LEAD_TO_EMAIL`, `LEAD_FROM_EMAIL`, and `RESEND_AUDIENCE_ID` to also add newsletter signups to a Resend Audience). Without the key, `next dev` logs and continues; production shows the visitor an error
- **Google Places API** (optional) — adds Google Business Profile scoring (rating + review count) to the audit
- **GoHighLevel chat widget** — site-wide SMS chat on an A2P-registered number, plus the voice demo widget

## Features

- Automated website audit: on-page signal scoring plus optional Google reviews check
- Lead capture forms with SMS consent handling (A2P compliant)
- Request-a-call booking page
- Fully responsive, performance-tuned marketing pages

## Development

```bash
npm install
cp .env.example .env.local   # fill in keys, or leave empty for degraded mode
npm run dev
```
