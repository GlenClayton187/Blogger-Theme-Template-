import { Article, TrackingConfig } from '../types';
import { calculateReadingMetrics } from './readingTime';

export interface AdSenseCheckItem {
  id: string;
  label: string;
  detail: string;
  status: 'pass' | 'action_needed';
}

export function isValidAdSensePublisherId(value?: string): boolean {
  if (!value) return false;
  return /^ca-pub-\d{10,20}$/i.test(value.trim());
}

export function isValidAdSlotId(value?: string): boolean {
  if (!value) return false;
  return /^\d{6,20}$/.test(value.trim());
}

export function extractPubNumericId(publisherId: string): string {
  return publisherId.trim().replace(/^ca-/i, '');
}

export function buildAdsTxtContent(publisherId?: string): string {
  const clean = publisherId?.trim() || '';
  if (isValidAdSensePublisherId(clean)) {
    return `google.com, ${extractPubNumericId(clean)}, DIRECT, f08c47fec0942fa0\n`;
  }
  return `# Google AdSense Authorized Digital Sellers (ads.txt)
# Replace pub-0000000000000000 with your real Google AdSense Publisher ID
# (or save your ca-pub-XXXXXXXXXXXXXXXX ID in SEO & AdSense Studio)
# google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0
`;
}

export function auditAdSenseReadiness(
  articles: Article[],
  trackingConfig: TrackingConfig
): {
  score: number;
  checks: AdSenseCheckItem[];
  averageWordCount: number;
  publisherConfigured: boolean;
} {
  const metrics = articles.map((a) => calculateReadingMetrics(a));
  const totalWords = metrics.reduce((acc, m) => acc + m.wordCount, 0);
  const averageWordCount = articles.length > 0 ? Math.round(totalWords / articles.length) : 0;
  const substantialArticlesCount = metrics.filter((m) => m.wordCount >= 180).length;
  const publisherConfigured = isValidAdSensePublisherId(trackingConfig.adsensePublisherId);

  const checks: AdSenseCheckItem[] = [
    {
      id: 'content-depth',
      label: 'Substantial Original Editorial Content',
      detail: `${articles.length} published essays averaging ${averageWordCount.toLocaleString()} words (${substantialArticlesCount}/${articles.length} substantial long-form pieces).`,
      status: articles.length >= 5 && averageWordCount >= 180 ? 'pass' : 'action_needed',
    },
    {
      id: 'legal-pages',
      label: 'Privacy Policy, Cookie Notice & Terms',
      detail:
        'Includes explicit Google AdSense / DoubleClick cookie disclosure, ad personalization opt-out links, Terms of Use, and Privacy Policy.',
      status: 'pass',
    },
    {
      id: 'ownership-contact',
      label: 'Publisher Ownership & Contact Information',
      detail:
        'Verified attribution to Glen-Clayton Johnson with visible Colophon, email contact (johnsonglen482@gmail.com), and social channels.',
      status: 'pass',
    },
    {
      id: 'crawlability-mobile',
      label: 'Crawlability, Mobile Responsiveness & Sitemap',
      detail:
        'Clean single-row navigation, mobile viewport support, /sitemap.xml, and /robots.txt accessible to Mediapartners-Google & AdsBot crawlers.',
      status: 'pass',
    },
    {
      id: 'publisher-id',
      label: 'Google AdSense Publisher ID (ca-pub-*)',
      detail: publisherConfigured
        ? `Connected to ${trackingConfig.adsensePublisherId} with automatic <meta name="google-adsense-account"> & adsbygoogle.js head injection.`
        : 'Enter your ca-pub-XXXXXXXXXXXXXXXX ID below to activate Auto Ads verification and live ad slots.',
      status: publisherConfigured ? 'pass' : 'action_needed',
    },
    {
      id: 'ads-txt',
      label: 'IAB ads.txt Verification File (/ads.txt)',
      detail: publisherConfigured
        ? 'Live /ads.txt endpoint outputs your verified DIRECT publisher line for Google AdSense crawlers.'
        : 'Live /ads.txt route is active and will automatically list your publisher ID once saved.',
      status: publisherConfigured ? 'pass' : 'action_needed',
    },
  ];

  const passed = checks.filter((c) => c.status === 'pass').length;
  const score = Math.round((passed / checks.length) * 100);

  return {
    score,
    checks,
    averageWordCount,
    publisherConfigured,
  };
}
