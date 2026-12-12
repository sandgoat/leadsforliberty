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
 * Creates the contact-form lead in GoHighLevel, with the message and service
 * interest attached as a note so it shows up in the conversation timeline.
 * Requires GHL_API_KEY (Private Integration token) and GHL_LOCATION_ID.
 * If those are not set, the submission is logged and the flow still succeeds,
 * so the form works in development before the CRM is wired.
 */
async function createGhlContact(body: ContactBody): Promise<{ ok: boolean; reason?: string; contactId?: string }> {
  const token = process.env.GHL_API_KEY;
  const locationId = process.env.GHL_LOCATION_ID;
  if (!token || !locationId) {
    console.warn('[contact] GHL env not set, lead not pushed to CRM:', {
      email: body.email,
      businessName: body.businessName,
      service: body.service,
    });
    return { ok: true, reason: 'crm-not-configured' };
  }

  const [firstName, ...rest] = (body.name || '').trim().split(/\s+/);
  const lastName = rest.join(' ') || undefined;

  const res = await fetch('https://services.leadconnectorhq.com/contacts/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Version: '2021-07-28',
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      locationId,
      email: body.email,
      firstName: firstName || undefined,
      lastName,
      phone: body.phone || undefined,
      companyName: body.businessName || undefined,
      source: 'Website Contact Form',
      tags: [
        'contact-form',
        body.service ? `interest-${body.service}` : 'interest-unspecified',
        body.smsConsent && body.phone ? 'sms-opt-in' : 'sms-no-consent',
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    console.error('[contact] GHL contact error', res.status, text);
    return { ok: false, reason: `crm-error-${res.status}` };
  }

  const data = (await res.json().catch(() => null)) as { contact?: { id?: string } } | null;
  const contactId = data?.contact?.id;

  if (contactId && body.message) {
    const noteRes = await fetch(`https://services.leadconnectorhq.com/contacts/${contactId}/notes`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Version: '2021-07-28',
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        body: `Service interest: ${body.service || 'not specified'}\n\nSMS consent: ${
          body.smsConsent && body.phone
            ? `YES — opted in via website contact form checkbox on ${new Date().toISOString()}`
            : 'no'
        }\n\n${body.message}`,
      }),
    });
    if (!noteRes.ok) {
      const text = await noteRes.text().catch(() => '');
      console.error('[contact] GHL note error', noteRes.status, text);
    }
  }

  return { ok: true, contactId };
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
 * not loaded yet (or is off). Same validation and CRM push as the JSON path,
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
    const result = await createGhlContact(body);
    if (!result.ok) return redirectTo('error=server');
    // One-time marker so /contact counts the lead only after a real submit,
    // not whenever someone opens a link with ?sent=1 in it.
    return redirectTo('sent=1', { 'Set-Cookie': `${LEAD_COOKIE}=1; Max-Age=120; Path=/contact; SameSite=Lax` });
  } catch (err) {
    console.error('[contact] unexpected error', err);
    return redirectTo('error=server');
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
    const result = await createGhlContact(body);
    if (!result.ok) {
      return Response.json({ ok: false, error: 'Something went wrong on our end. Please try again or call us.' }, { status: 502 });
    }
    return Response.json({ ok: true });
  } catch (err) {
    console.error('[contact] unexpected error', err);
    return Response.json({ ok: false, error: 'Something went wrong on our end. Please try again or call us.' }, { status: 500 });
  }
}
