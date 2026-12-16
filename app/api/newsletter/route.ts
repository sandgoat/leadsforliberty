import { addToResendAudience, pagePathOf, sendLeadEmail } from '@/app/lib/leadEmail';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Newsletter signup from the /resources page. The form is a plain HTML POST,
 * so this handler reads form-encoded data and redirects back to /resources
 * with a status flag instead of returning JSON.
 *
 * Each signup is emailed to the team (see app/lib/leadEmail.ts). If
 * RESEND_AUDIENCE_ID is set, the address is also added to that Resend
 * Audience. The signup counts as received if either one worked, so an
 * Audience hiccup never shows the visitor an error once the email went out.
 * The confirmation copy on /resources only says we got the address, because
 * without an Audience the team adds it to the list by hand.
 */
export async function POST(request: Request) {
  const url = new URL(request.url);
  const redirectTo = (status: 'subscribed' | 'invalid' | 'error') =>
    Response.redirect(new URL(`/resources?newsletter=${status}#newsletter`, url.origin), 303);

  let email = '';
  try {
    const form = await request.formData();
    const value = form.get('email');
    email = typeof value === 'string' ? value.trim() : '';
  } catch {
    return redirectTo('invalid');
  }

  if (!EMAIL_RE.test(email)) {
    return redirectTo('invalid');
  }

  const pagePath = pagePathOf(request);
  const [emailResult, audienceResult] = await Promise.allSettled([
    sendLeadEmail({
      tag: 'newsletter',
      subject: `New newsletter signup: ${email}`,
      heading: 'New newsletter signup',
      replyTo: email,
      devDetails: { pagePath },
      fields: [
        ['Email', email],
        ['Page', pagePath],
        ['Received', new Date().toISOString()],
      ],
    }),
    addToResendAudience('newsletter', email),
  ]);

  const emailed = emailResult.status === 'fulfilled' && emailResult.value.ok;
  if (emailResult.status === 'rejected') {
    console.error('[newsletter] email failed', emailResult.reason instanceof Error ? emailResult.reason.name : 'unknown');
  }
  // Only a real Audience add counts here, not "no Audience configured".
  const addedToAudience =
    audienceResult.status === 'fulfilled' && audienceResult.value.ok && !audienceResult.value.reason;
  if (audienceResult.status === 'rejected') {
    console.error('[newsletter] audience add failed', audienceResult.reason instanceof Error ? audienceResult.reason.name : 'unknown');
  }

  return redirectTo(emailed || addedToAudience ? 'subscribed' : 'error');
}
