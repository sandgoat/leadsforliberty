import { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://www.leadsforliberty.com'

  // Fourth value: the day the page's content last changed. Update it when you
  // edit a page. Do not use the build time: a date that moves on every deploy
  // tells Google nothing, and it learns to ignore the field.
  const pages = [
    ['', 1, 'weekly', '2026-11-19'],
    ['/the-offer', 0.9, 'monthly', '2026-07-20'],
    ['/pricing', 0.9, 'monthly', '2026-11-19'],
    ['/liberty-hill', 0.8, 'monthly', '2026-10-23'],
    ['/about', 0.7, 'monthly', '2026-12-09'],
    ['/book', 0.8, 'monthly', '2026-12-16'],
    ['/contact', 0.7, 'monthly', '2026-12-16'],
    ['/case-studies', 0.7, 'weekly', '2026-12-16'],
    ['/resources', 0.8, 'weekly', '2026-12-16'],
    ['/services', 0.8, 'monthly', '2026-10-22'],
    // Capture products: indexable and linked, but were missing from the sitemap.
    ['/services/missed-call-text-back', 0.8, 'monthly', '2026-10-23'],
    ['/services/voice-ai', 0.8, 'monthly', '2026-11-24'],
    ['/services/chat-widget', 0.7, 'monthly', '2026-11-24'],
    ['/services/contact-forms', 0.7, 'monthly', '2026-11-24'],
    ['/services/business-texting', 0.7, 'monthly', '2026-11-24'],
    ['/services/websites', 0.7, 'monthly', '2026-10-22'],
    ['/services/google-business-profile', 0.7, 'monthly', '2026-10-23'],
    ['/services/facebook-ads', 0.7, 'monthly', '2026-10-23'],
    ['/services/google-ads', 0.7, 'monthly', '2026-11-24'],
    ['/services/email-marketing', 0.7, 'monthly', '2026-10-22'],
    ['/services/sms-marketing', 0.7, 'monthly', '2026-10-22'],
    ['/services/ai-lead-management', 0.7, 'monthly', '2026-10-22'],
    ['/services/reputation-management', 0.7, 'monthly', '2026-11-24'],
    ['/services/local-seo', 0.7, 'monthly', '2026-10-23'],
    ['/services/press-releases', 0.7, 'monthly', '2026-11-24'],
    ['/industries/home-services', 0.7, 'monthly', '2026-10-23'],
    ['/industries/contractors', 0.7, 'monthly', '2026-10-23'],
    ['/industries/real-estate', 0.7, 'monthly', '2026-10-21'],
    ['/industries/dental-medical', 0.7, 'monthly', '2026-10-22'],
    ['/industries/professional-services', 0.7, 'monthly', '2026-10-21'],
    ['/industries/auto-services', 0.7, 'monthly', '2026-10-22'],
    ['/legal/privacy', 0.3, 'yearly', '2026-12-12'],
    ['/legal/terms', 0.3, 'yearly', '2026-12-12'],
    ['/legal/accessibility', 0.3, 'yearly', '2026-12-12'],
  ] as const

  return pages.map(([path, priority, freq, updated]) => ({
    url: `${base}${path}`,
    lastModified: updated,
    changeFrequency: freq as MetadataRoute.Sitemap[number]['changeFrequency'],
    priority: priority as number,
  }))
}
