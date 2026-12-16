import type { Metadata } from "next";
import Link from "next/link";
import { CalendarBlank, Phone, EnvelopeSimple } from "@phosphor-icons/react/dist/ssr";
import ContactForm from "@/app/components/ContactForm";

export const metadata: Metadata = {
  title: "Book Your Free 30-Minute Walkthrough",
  description:
    "Request a free 30-minute walkthrough and see how every call, text, email, and DM your business gets can become a booked appointment. First month free.",
};

// Optional self-serve scheduling page (e.g. a Cal.com or Google Calendar
// appointment page). Leave empty to show only the request-a-call form; when set,
// a "Pick a time on our calendar" button appears above the form.
const BOOKING_URL: string = "";

export default function BookPage() {
  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section
        aria-labelledby="book-hero-heading"
        style={{ background: "var(--color-liberty-blue)" }}
        className="py-20 px-4 sm:px-6 lg:px-8 text-center"
      >
        <div className="mx-auto max-w-2xl">
          <p
            className="text-sm font-semibold uppercase tracking-widest mb-4"
            style={{ color: "var(--color-eagle-gold)", fontFamily: "var(--font-sans)" }}
          >
            First Month Free · No Contracts · No Obligation
          </p>
          <h1
            id="book-hero-heading"
            className="text-white text-4xl md:text-5xl font-bold leading-tight mb-5"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Book Your Free 30-Minute Walkthrough
          </h1>
          <p
            className="text-lg"
            style={{ color: "rgba(255,255,255,0.82)", fontFamily: "var(--font-sans)" }}
          >
            In 30 minutes we&apos;ll show you exactly how every call, missed call, text, email, and DM
            your business already gets can be captured and booked onto your calendar, automatically,
            so nothing slips through the cracks.
          </p>
        </div>
      </section>

      {/* ── What to Expect ────────────────────────────────────────────────── */}
      <section
        aria-labelledby="expect-heading"
        className="py-14 px-4 sm:px-6 lg:px-8"
        style={{ background: "var(--color-parchment)" }}
      >
        <div className="mx-auto max-w-3xl">
          <h2
            id="expect-heading"
            className="section-heading centered mb-10"
          >
            What Happens on the Call
          </h2>
          <ol className="space-y-5" aria-label="What to expect during your walkthrough">
            {[
              {
                number: "01",
                heading: "We map where inquiries reach you today",
                body: "We look at every way customers already reach out: phone calls, missed calls, texts, emails, website forms, and Instagram and Facebook DMs. Most businesses are losing more of these than they realize.",
              },
              {
                number: "02",
                heading: "We show you the capture-and-booking system",
                body: "We walk you through exactly how each inquiry gets captured the moment it comes in, followed up automatically, and turned into a booked appointment on your calendar without you lifting a finger.",
              },
              {
                number: "03",
                heading: "You see how fast it goes live, with your first month free",
                body: "We handle the setup for you and have you live in days. No setup fees, no contracts, cancel anytime with 30 days notice. Every inquiry captured, or your next month is on us. If we're a good fit, great. If not, you still leave knowing exactly where you're losing business.",
              },
            ].map((step) => (
              <li
                key={step.number}
                className="flex gap-5 items-start"
              >
                <div
                  className="shrink-0 w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold"
                  style={{
                    background: "var(--color-liberty-blue)",
                    color: "var(--color-eagle-gold)",
                    fontFamily: "var(--font-sans)",
                  }}
                  aria-hidden="true"
                >
                  {step.number}
                </div>
                <div>
                  <h3
                    className="font-semibold mb-1 text-base"
                    style={{ color: "var(--color-liberty-blue)", fontFamily: "var(--font-sans)" }}
                  >
                    {step.heading}
                  </h3>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "var(--color-iron)", fontFamily: "var(--font-sans)" }}
                  >
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Request a Call ────────────────────────────────────────────────── */}
      <section
        aria-labelledby="request-heading"
        className="py-14 px-4 sm:px-6 lg:px-8"
        style={{ background: "#ffffff" }}
      >
        <div className="mx-auto max-w-3xl">
          <h2
            id="request-heading"
            className="section-heading centered mb-4"
          >
            Request Your Walkthrough
          </h2>
          <p
            className="text-center text-base mb-8 mx-auto max-w-xl"
            style={{ color: "var(--color-iron)", fontFamily: "var(--font-sans)" }}
          >
            Tell us a good time to talk. We&apos;ll reply by email or phone to confirm it,
            typically within 2 hours during business hours.
          </p>

          {BOOKING_URL ? (
            <div className="text-center mb-8">
              <a
                href={BOOKING_URL}
                className="btn-primary"
                target="_blank"
                rel="noopener noreferrer"
              >
                <CalendarBlank size={20} weight="regular" aria-hidden="true" />
                Pick a time on our calendar
              </a>
              <p
                className="text-sm mt-4"
                style={{ color: "#6b7280", fontFamily: "var(--font-sans)" }}
              >
                Or send a request below and we&apos;ll set a time with you.
              </p>
            </div>
          ) : null}

          <div
            className="rounded-xl p-5 sm:p-8"
            style={{
              border: "1px solid rgba(10,42,102,0.15)",
              background: "var(--parchment-50, #fefdfb)",
            }}
          >
            <ContactForm
              formLabel="Request a walkthrough call"
              leadFormName="book"
              messageLabel="When is a good time to call, and what should we know?"
              messagePlaceholder="e.g. Weekday mornings work best. We run a 3-truck HVAC company and miss a lot of calls while on jobs..."
              submitLabel="Request My Call →"
              successHeading="Request received."
              successNote={
                <>
                  We&apos;ll reply to confirm a time, typically within 2 hours during business
                  hours. Need us sooner? Call{" "}
                  <a href="tel:+15593496165" className="font-semibold underline">
                    (559) 349-6165
                  </a>
                  .
                </>
              }
            />
          </div>

          <p
            className="text-sm text-center mt-6"
            style={{ color: "#6b7280", fontFamily: "var(--font-sans)" }}
          >
            Rather skip the form? Call{" "}
            <a
              href="tel:+15593496165"
              className="font-semibold underline"
              style={{ color: "var(--color-liberty-blue)" }}
            >
              (559) 349-6165
            </a>{" "}
            or email{" "}
            <a
              href="mailto:hello@leadsforliberty.com"
              className="font-semibold underline break-all"
              style={{ color: "var(--color-liberty-blue)" }}
            >
              hello@leadsforliberty.com
            </a>
            .
          </p>
        </div>
      </section>

      {/* ── Prefer Phone or Email ─────────────────────────────────────────── */}
      <section
        aria-labelledby="contact-alt-heading"
        className="py-12 px-4 sm:px-6 lg:px-8 text-center"
        style={{ background: "var(--color-parchment)", borderTop: "1px solid var(--parchment-300, #f0e9d3)" }}
      >
        <div className="mx-auto max-w-xl">
          <h2
            id="contact-alt-heading"
            className="mb-6"
            style={{
              color: "var(--color-liberty-blue)",
              fontFamily: "var(--font-serif)",
              fontSize: "1.5rem",
            }}
          >
            Prefer to Call or Email?
          </h2>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <a
              href="tel:+15593496165"
              className="flex items-center gap-3 text-lg font-semibold"
              style={{ color: "var(--color-liberty-blue)", fontFamily: "var(--font-sans)", textDecoration: "none" }}
              aria-label="Call us at (559) 349-6165"
            >
              <Phone size={22} weight="regular" aria-hidden="true" />
              (559) 349-6165
            </a>
            <span
              className="hidden sm:block text-xl"
              style={{ color: "#d1d5db" }}
              aria-hidden="true"
            >
              ·
            </span>
            <a
              href="mailto:hello@leadsforliberty.com"
              className="flex items-center gap-3 text-lg font-semibold"
              style={{ color: "var(--color-liberty-blue)", fontFamily: "var(--font-sans)", textDecoration: "none" }}
              aria-label="Email us at hello@leadsforliberty.com"
            >
              <EnvelopeSimple size={22} weight="regular" aria-hidden="true" />
              hello@leadsforliberty.com
            </a>
          </div>
          <p
            className="text-sm mt-6"
            style={{ color: "#9ca3af", fontFamily: "var(--font-sans)" }}
          >
            Mon to Fri 8am to 6pm CT · We typically respond within 2 hours during business hours
          </p>
          <div className="mt-8">
            <Link href="/the-offer" className="btn-secondary">
              Or Claim Your First Month Free →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
