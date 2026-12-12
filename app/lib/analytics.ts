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
export function trackGenerateLead(formName: string, triesLeft = 20): void {
  if (typeof window === 'undefined') return;
  if (typeof window.gtag !== 'function') {
    if (triesLeft > 0) window.setTimeout(() => trackGenerateLead(formName, triesLeft - 1), 250);
    return;
  }
  try {
    window.gtag('event', 'generate_lead', {
      form_name: formName,
      page_path: window.location.pathname,
    });
  } catch {
    // Analytics must never break the form.
  }
}
