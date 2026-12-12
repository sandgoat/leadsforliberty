/**
 * Shared lead delivery for the site's forms (contact, /book, free audit,
 * newsletter). Each lead is emailed to the team through Resend's REST API.
 *
 * Needs RESEND_API_KEY. LEAD_TO_EMAIL and LEAD_FROM_EMAIL are optional.
 * If the key is not set, nothing can be sent. In local development
 * (`next dev`) the submission is logged without personal details and the call
 * reports success; anywhere else it reports failure, so a route never tells a
 * visitor "sent" for a lead nobody received.
 */

const DEFAULT_TO = 'hello@leadsforliberty.com';
const DEFAULT_FROM = 'Leads for Liberty <leads@send.leadsforliberty.com>';
const RESEND_TIMEOUT_MS = 10_000;

/** Plain addresses only. Anything odder stays in the body, never in reply_to. */
export const SIMPLE_EMAIL_RE = /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export type SendResult = { ok: boolean; reason?: string };

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Coerce any JSON value to a trimmed string so odd input can't throw. */
export function str(value: unknown): string {
  return (value == null ? '' : String(value)).trim();
}

/** Path of the page a form was sent from, taken from a same-site Referer. */
export function pagePathOf(request: Request): string {
  const referer = request.headers.get('referer');
  if (!referer) return 'unknown';
  try {
    const ref = new URL(referer);
    return ref.host === new URL(request.url).host ? ref.pathname : 'unknown';
  } catch {
    return 'unknown';
  }
}

/** Missing key: succeed quietly in `next dev`, fail everywhere else. */
function missingKey(tag: string, devDetails: Record<string, unknown>): SendResult {
  if (process.env.NODE_ENV !== 'development') {
    console.error(`[${tag}] RESEND_API_KEY not set: lead NOT delivered.`);
    return { ok: false, reason: 'email-not-configured' };
  }
  console.warn(`[${tag}] RESEND_API_KEY not set (dev): NO EMAIL SENT for this lead.`, devDetails);
  return { ok: true, reason: 'email-not-configured' };
}

/** Log the error type only: Resend's message can echo the visitor's address. */
async function logResendError(tag: string, what: string, res: Response): Promise<void> {
  const detail = (await res.json().catch(() => null)) as { name?: string } | null;
  console.error(`[${tag}] Resend ${what} error`, res.status, detail?.name ?? 'unknown');
}

export type LeadEmail = {
  /** Log prefix, e.g. "contact". */
  tag: string;
  subject: string;
  /** Heading at the top of the HTML email. */
  heading: string;
  /** Label/value rows, shown in this order in both the text and HTML parts. */
  fields: [string, string][];
  /** Visitor's address; used as reply_to only if it is a plain address. */
  replyTo?: string;
  /** Non-personal details to log in dev when the key is missing. */
  devDetails?: Record<string, unknown>;
};

export async function sendLeadEmail(lead: LeadEmail): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return missingKey(lead.tag, lead.devDetails ?? {});

  const text = lead.fields.map(([label, value]) => `${label}: ${value}`).join('\n');
  const rows = lead.fields
    .map(
      ([label, value]) =>
        `<tr><th align="left" valign="top" style="padding:4px 12px 4px 0">${escapeHtml(label)}</th>` +
        `<td style="padding:4px 0;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
    )
    .join('');
  const html =
    `<h2 style="font-family:sans-serif">${escapeHtml(lead.heading)}</h2>` +
    `<table style="font-family:sans-serif;font-size:14px;border-collapse:collapse">${rows}</table>`;

  // Header injection is not possible through a JSON body, but keep the subject to one line.
  const subject = lead.subject.replace(/[\r\n]+/g, ' ').slice(0, 200);
  const replyTo = str(lead.replyTo);

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.LEAD_FROM_EMAIL || DEFAULT_FROM,
      to: [process.env.LEAD_TO_EMAIL || DEFAULT_TO],
      // Only a plain address goes in reply_to, so an odd one Resend would reject
      // can't lose the lead. The address is always in the body either way.
      ...(SIMPLE_EMAIL_RE.test(replyTo) ? { reply_to: replyTo } : {}),
      subject,
      text,
      html,
    }),
    signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
  });

  if (!res.ok) {
    await logResendError(lead.tag, 'email', res);
    return { ok: false, reason: `email-error-${res.status}` };
  }
  return { ok: true };
}

/**
 * Adds an address to the Resend Audience in RESEND_AUDIENCE_ID, if that is set.
 * Returns { ok: true, reason: 'audience-not-configured' } when it is not.
 */
export async function addToResendAudience(tag: string, email: string): Promise<SendResult> {
  const audienceId = str(process.env.RESEND_AUDIENCE_ID);
  if (!audienceId) return { ok: true, reason: 'audience-not-configured' };
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { ok: false, reason: 'email-not-configured' };

  const res = await fetch(`https://api.resend.com/audiences/${encodeURIComponent(audienceId)}/contacts`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, unsubscribed: false }),
    signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
  });

  if (!res.ok) {
    await logResendError(tag, 'audience', res);
    return { ok: false, reason: `audience-error-${res.status}` };
  }
  return { ok: true };
}
