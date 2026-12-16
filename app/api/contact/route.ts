import { pagePathOf, sendLeadEmail, str, type SendResult } from '@/app/lib/leadEmail';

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

/**
 * Emails the inquiry to the team (see app/lib/leadEmail.ts), with reply-to set
 * to the visitor so a reply goes straight to them.
 */
async function sendContactEmail(body: ContactBody, pagePath: string): Promise<SendResult> {
  const service = str(body.service) || 'not specified';
  const business = str(body.businessName);
  const smsConsent = body.smsConsent && str(body.phone) ? 'Yes, checked the SMS consent box on the website form' : 'No';
  return sendLeadEmail({
    tag: 'contact',
    subject: `New inquiry: ${business || 'unknown business'} (${service})`,
    heading: 'New website inquiry',
    replyTo: body.email,
    devDetails: { service, pagePath },
    fields: [
      ['Name', str(body.name)],
      ['Email', str(body.email)],
      ['Phone', str(body.phone) || 'not given'],
      ['Business', business],
      ['Service interest', service],
      ['SMS consent', smsConsent],
      ['Message', str(body.message)],
      ['Page', pagePath],
      ['Received', new Date().toISOString()],
    ],
  });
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

/**
 * JSON clients can send anything: null, an array, or numbers where strings
 * belong. Turn it into plain strings before validation so nothing can throw.
 */
function normalizeJsonBody(raw: unknown): ContactBody {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const str = (value: unknown) =>
    typeof value === 'string' ? value : typeof value === 'number' || typeof value === 'boolean' ? String(value) : '';
  return {
    name: str(obj.name),
    email: str(obj.email).trim(),
    phone: str(obj.phone),
    businessName: str(obj.businessName),
    service: str(obj.service),
    message: str(obj.message),
    smsConsent: obj.smsConsent === true,
  };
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
  let formSource = '';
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
    formSource = field('formSource');
  } catch {
    return redirectTo('error=invalid');
  }
  // Which form sent it (allowlisted), so /contact labels the lead event right.
  const leadSource = formSource === 'book' ? 'book' : '1';

  const invalid = validate(body);
  if (invalid) return redirectTo(`error=${invalid.code}`);

  try {
    const result = await sendContactEmail(body, pagePathOf(request));
    if (!result.ok) return redirectTo('error=send');
    // One-time marker so /contact counts the lead only after a real submit,
    // not whenever someone opens a link with ?sent=1 in it.
    return redirectTo('sent=1', { 'Set-Cookie': `${LEAD_COOKIE}=${leadSource}; Max-Age=120; Path=/contact; SameSite=Lax` });
  } catch (err) {
    console.error('[contact] unexpected error', err);
    return redirectTo('error=send');
  }
}

export async function POST(request: Request) {
  if (isFormPost(request)) return handleFormPost(request);

  let body: ContactBody;
  try {
    body = normalizeJsonBody(await request.json());
  } catch {
    return Response.json({ ok: false, error: 'Invalid request.' }, { status: 400 });
  }

  const invalid = validate(body);
  if (invalid) {
    return Response.json({ ok: false, error: invalid.message }, { status: 400 });
  }

  try {
    const result = await sendContactEmail(body, pagePathOf(request));
    if (!result.ok) {
      return Response.json({ ok: false, error: 'Something went wrong on our end. Please try again or call us.' }, { status: 502 });
    }
    return Response.json({ ok: true });
  } catch (err) {
    console.error('[contact] unexpected error', err);
    return Response.json({ ok: false, error: 'Something went wrong on our end. Please try again or call us.' }, { status: 500 });
  }
}
