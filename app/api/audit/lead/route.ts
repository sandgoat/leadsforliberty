import { pagePathOf, sendLeadEmail, str, type SendResult } from '@/app/lib/leadEmail';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type LeadBody = {
  email: string;
  businessName: string;
  website: string;
  phone: string;
  score?: number;
  estimateMonthly?: number;
  /** True when the site could not be scanned automatically and needs a hand audit. */
  manual: boolean;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MANUAL_FAILED = 'We could not send your request just now. Please try again, or call or email us.';

/** A finite number, or a numeric string; anything else is treated as missing. */
function num(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

/**
 * JSON clients can send anything: null, an array, or numbers where strings
 * belong. Turn it into plain values before validation so nothing can throw.
 */
function normalizeJsonBody(raw: unknown): LeadBody {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const text = (value: unknown) =>
    typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? str(value) : '';
  return {
    email: text(obj.email),
    businessName: text(obj.businessName),
    website: text(obj.website),
    phone: text(obj.phone),
    score: num(obj.score),
    estimateMonthly: num(obj.estimateMonthly),
    manual: obj.manual === true,
  };
}

function scoreBucket(score: number | undefined): string {
  if (score === undefined) return 'unknown';
  return score < 50 ? 'low' : score < 75 ? 'medium' : 'high';
}

/** Emails the audit lead to the team (see app/lib/leadEmail.ts). */
function sendAuditEmail(body: LeadBody, pagePath: string): Promise<SendResult> {
  const bucket = scoreBucket(body.score);
  const who = body.businessName || body.website || 'unknown business';
  const subject = body.manual
    ? `New manual audit request: ${who}`
    : `New audit lead: ${who} (score ${body.score ?? 'n/a'})`;
  const estimate =
    body.estimateMonthly === undefined ? 'not given' : `$${body.estimateMonthly.toLocaleString('en-US')} per month`;

  return sendLeadEmail({
    tag: 'audit/lead',
    subject,
    heading: body.manual ? 'New manual audit request' : 'New free audit lead',
    replyTo: body.email,
    devDetails: { manual: body.manual, scoreBucket: bucket, pagePath },
    fields: [
      ['Email', body.email],
      ['Business', body.businessName || 'not given'],
      ['Website', body.website || 'not given'],
      ['Phone', body.phone || 'not given'],
      ['Score', body.score === undefined ? 'not given' : String(body.score)],
      ['Score bucket', bucket],
      ['Monthly estimate', estimate],
      [
        'Manual audit',
        body.manual ? 'Yes, the site could not be scanned automatically. Audit it by hand.' : 'No',
      ],
      ['Page', pagePath],
      ['Received', new Date().toISOString()],
    ],
  });
}

export async function POST(request: Request) {
  let body: LeadBody;
  try {
    body = normalizeJsonBody(await request.json());
  } catch {
    return Response.json({ ok: false, error: 'Invalid request.' }, { status: 400 });
  }

  if (!body.email || !EMAIL_RE.test(body.email)) {
    return Response.json({ ok: false, error: 'Please enter a valid email address.' }, { status: 400 });
  }

  let result: SendResult;
  try {
    result = await sendAuditEmail(body, pagePathOf(request));
  } catch (err) {
    console.error('[audit/lead] unexpected error', err instanceof Error ? err.name : 'unknown');
    result = { ok: false, reason: 'error' };
  }

  // A manual request is only a promise to audit by hand, so if the team never
  // got it, say so instead of confirming.
  if (!result.ok && body.manual) {
    return Response.json({ ok: false, error: MANUAL_FAILED }, { status: 502 });
  }
  // A scored lead already has its report on screen: never block it on the email.
  // `crm` keeps its old name for the client; it now reports the lead email.
  return Response.json({ ok: true, crm: result.ok ? (result.reason ?? 'created') : (result.reason ?? 'error') });
}
