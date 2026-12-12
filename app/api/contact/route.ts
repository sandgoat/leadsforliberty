export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ContactBody = {
  name?: string;
  email?: string;
  phone?: string;
  businessName?: string;
  service?: string;
  message?: string;
  smsConsent?: boolean;
};

const LEAD_COOKIE = 'lfl_lead_sent';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DEFAULT_TO = 'hello@leadsforliberty.com';
const DEFAULT_FROM = 'Leads for Liberty <leads@send.leadsforliberty.com>';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Path of the page the form was sent from, taken from a same-site Referer. */
function pagePathOf(request: Request): string {
  const referer = request.headers.get('referer');
  if (!referer) return 'unknown';
  try {
    const ref = new URL(referer);
    return ref.host === new URL(request.url).host ? ref.pathname : 'unknown';
  } catch {
    return 'unknown';
  }
}

/**
 * Emails the inquiry to the team through Resend's REST API, with reply-to set
 * to the visitor so a reply goes straight to them.
 * Needs RESEND_API_KEY. LEAD_TO_EMAIL and LEAD_FROM_EMAIL are optional.
 * If the key is not set (local development), nothing is sent: the submission
 * is logged without personal details and the flow still succeeds.
 */
async function sendLeadEmail(body: ContactBody, pagePath: string): Promise<{ ok: boolean; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn('[contact] RESEND_API_KEY not set: NO EMAIL SENT for this inquiry.', {
      service: body.service || 'not specified',
      pagePath,
    });
    return { ok: true, reason: 'email-not-configured' };
  }

  const smsConsent = body.smsConsent && body.phone ? 'Yes, checked the SMS consent box on the website form' : 'No';
  const fields: [string, string][] = [
    ['Name', body.name?.trim() || ''],
    ['Email', body.email || ''],
    ['Phone', body.phone?.trim() || 'not given'],
    ['Business', body.businessName?.trim() || ''],
    ['Service interest', body.service || 'not specified'],
    ['SMS consent', smsConsent],
    ['Message', body.message?.trim() || ''],
    ['Page', pagePath],
    ['Received', new Date().toISOString()],
  ];

  const text = fields.map(([label, value]) => `${label}: ${value}`).join('\n');
  const rows = fields
    .map(
      ([label, value]) =>
        `<tr><th align="left" valign="top" style="padding:4px 12px 4px 0">${escapeHtml(label)}</th>` +
        `<td style="padding:4px 0;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
    )
    .join('');
  const html = `<h2 style="font-family:sans-serif">New website inquiry</h2><table style="font-family:sans-serif;font-size:14px;border-collapse:collapse">${rows}</table>`;

  // Header injection is not possible through a JSON body, but keep the subject to one line.
  const subject = `New inquiry: ${body.businessName?.trim() || 'unknown business'} (${body.service || 'not specified'})`
    .replace(/[\r\n]+/g, ' ')
    .slice(0, 200);

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.LEAD_FROM_EMAIL || DEFAULT_FROM,
      to: [process.env.LEAD_TO_EMAIL || DEFAULT_TO],
      reply_to: body.email,
      subject,
      text,
      html,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.error('[contact] Resend error', res.status, detail.slice(0, 500));
    return { ok: false, reason: `email-error-${res.status}` };
  }
  return { ok: true };
}

/**
 * Field checks shared by the JSON and form-encoded paths. Returns a short
 * code plus the exact message the JSON client has always received.
 */
function validate(body: ContactBody): { code: string; message: string } | null {
  if (!body.email || !EMAIL_RE.test(body.email)) {
    return { code: 'email', message: 'Please enter a valid email address.' };
  }
  if (!body.name?.trim()) {
    return { code: 'name', message: 'Please enter your name.' };
  }
  if (!body.businessName?.trim()) {
    return { code: 'business', message: 'Please enter your business name.' };
  }
  if (!body.message?.trim()) {
    return { code: 'message', message: 'Please tell us a bit about your business.' };
  }
  return null;
}

function isFormPost(request: Request): boolean {
  const type = (request.headers.get('content-type') || '').toLowerCase();
  return type.startsWith('application/x-www-form-urlencoded') || type.startsWith('multipart/form-data');
}

/**
 * Plain HTML POST from the contact form, used when the page's JavaScript has
 * not loaded yet (or is off). Same validation and lead email as the JSON path,
 * but answers with a 303 redirect back to /contact instead of JSON. Only a
 * status code goes in the URL, never the visitor's details.
 */
async function handleFormPost(request: Request): Promise<Response> {
  const origin = new URL(request.url).origin;
  const redirectTo = (query: string, headers: Record<string, string> = {}) =>
    new Response(null, {
      status: 303,
      headers: { Location: new URL(`/contact?${query}#contact-form`, origin).toString(), ...headers },
    });

  let body: ContactBody;
  try {
    const form = await request.formData();
    const field = (key: string) => {
      const value = form.get(key);
      return typeof value === 'string' ? value : '';
    };
    body = {
      name: field('name'),
      email: field('email').trim(),
      phone: field('phone'),
      businessName: field('businessName'),
      service: field('service'),
      message: field('message'),
      smsConsent: form.get('smsConsent') === 'on',
    };
  } catch {
    return redirectTo('error=invalid');
  }

  const invalid = validate(body);
  if (invalid) return redirectTo(`error=${invalid.code}`);

  try {
    const result = await sendLeadEmail(body, pagePathOf(request));
    if (!result.ok) return redirectTo('error=send');
    // One-time marker so /contact counts the lead only after a real submit,
    // not whenever someone opens a link with ?sent=1 in it.
    return redirectTo('sent=1', { 'Set-Cookie': `${LEAD_COOKIE}=1; Max-Age=120; Path=/contact; SameSite=Lax` });
  } catch (err) {
    console.error('[contact] unexpected error', err);
    return redirectTo('error=send');
  }
}

export async function POST(request: Request) {
  if (isFormPost(request)) return handleFormPost(request);

  let body: ContactBody;
  try {
    body = (await request.json()) as ContactBody;
  } catch {
    return Response.json({ ok: false, error: 'Invalid request.' }, { status: 400 });
  }

  const invalid = validate(body);
  if (invalid) {
    return Response.json({ ok: false, error: invalid.message }, { status: 400 });
  }

  try {
    const result = await sendLeadEmail(body, pagePathOf(request));
    if (!result.ok) {
      return Response.json({ ok: false, error: 'Something went wrong on our end. Please try again or call us.' }, { status: 502 });
    }
    return Response.json({ ok: true });
  } catch (err) {
    console.error('[contact] unexpected error', err);
    return Response.json({ ok: false, error: 'Something went wrong on our end. Please try again or call us.' }, { status: 500 });
  }
}
