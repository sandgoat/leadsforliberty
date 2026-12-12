declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Sends a GA4 `generate_lead` event through the gtag loaded in app/layout.tsx.
 * The GA snippet loads after the page becomes interactive, so if gtag is not
 * there yet this waits for it (up to about 5 seconds), then gives up quietly.
 * Only pass non-personal params: never a name, email or phone number.
 */
export function trackGenerateLead(formName: string): void {
  if (typeof window === 'undefined') return;
  sendLead(formName, window.location.pathname, 20);
}

function sendLead(formName: string, pagePath: string, triesLeft: number): void {
  if (typeof window.gtag !== 'function') {
    if (triesLeft > 0) window.setTimeout(() => sendLead(formName, pagePath, triesLeft - 1), 250);
    return;
  }
  try {
    window.gtag('event', 'generate_lead', { form_name: formName, page_path: pagePath });
  } catch {
    // Analytics must never break the form.
  }
}
