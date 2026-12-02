import { Article, SearchConsoleRow, AnalyticsPageRow } from '../types';
import { calculateReadingMetrics } from './readingTime';
import { buildVideoChapters } from './videoChapters';

export interface ArticleSeoAudit {
  article: Article;
  titleLength: number;
  titleStatus: 'optimal' | 'short' | 'long';
  descriptionLength: number;
  descriptionStatus: 'optimal' | 'short' | 'long';
  headingCount: number;
  wordCount: number;
  readingTimeText: string;
  videoChaptersCount: number;
  videoDurationSec: number;
  hasCoverImage: boolean;
}

export function auditArticleSeo(article: Article): ArticleSeoAudit {
  const titleLength = article.title.trim().length;
  const descriptionLength = article.excerpt.trim().length;
  const headingCount = article.content.filter((s) => Boolean(s.heading)).length;
  const { wordCount, readingTimeText } = calculateReadingMetrics(article);
  const { chapters, totalDurationSec } = buildVideoChapters(article);

  const titleStatus: 'optimal' | 'short' | 'long' =
    titleLength >= 30 && titleLength <= 60
      ? 'optimal'
      : titleLength < 30
      ? 'short'
      : 'long';

  const descriptionStatus: 'optimal' | 'short' | 'long' =
    descriptionLength >= 120 && descriptionLength <= 165
      ? 'optimal'
      : descriptionLength < 120
      ? 'short'
      : 'long';

  return {
    article,
    titleLength,
    titleStatus,
    descriptionLength,
    descriptionStatus,
    headingCount,
    wordCount,
    readingTimeText,
    videoChaptersCount: chapters.length,
    videoDurationSec: totalDurationSec,
    hasCoverImage: Boolean(article.coverImage),
  };
}

export function buildArticleJsonLd(article: Article, siteUrl: string): string {
  const cleanBase = siteUrl.replace(/\/$/, '');
  const articleUrl = `${cleanBase}/?article=${encodeURIComponent(article.slug)}`;
  const { wordCount } = calculateReadingMetrics(article);
  const { chapters, totalDurationSec } = buildVideoChapters(article);

  const minutes = Math.floor(totalDurationSec / 60);
  const seconds = totalDurationSec % 60;
  const isoDuration = `PT${minutes}M${seconds}S`;

  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'BlogPosting',
      headline: article.title,
      description: article.excerpt,
      url: articleUrl,
      datePublished: article.date,
      wordCount,
      keywords: article.tags.join(', '),
      articleSection: article.category,
      author: {
        '@type': 'Person',
        name: article.author.name,
        jobTitle: article.author.role,
      },
      publisher: {
        '@type': 'Person',
        name: 'Glen-Clayton Johnson',
      },
      copyrightHolder: {
        '@type': 'Person',
        name: 'Glen-Clayton Johnson',
      },
      ...(article.coverImage
        ? { image: `${cleanBase}${article.coverImage}` }
        : {}),
    },
    {
      '@type': 'VideoObject',
      name: `${article.title} — Video Essay`,
      description: article.subtitle || article.excerpt,
      creator: {
        '@type': 'Person',
        name: article.author.name,
      },
      copyrightHolder: {
        '@type': 'Person',
        name: 'Glen-Clayton Johnson',
      },
      thumbnailUrl: article.coverImage
        ? `${cleanBase}${article.coverImage}`
        : undefined,
      uploadDate: article.date,
      duration: isoDuration,
      embedUrl: `${articleUrl}&mode=video`,
      hasPart: chapters.map((chap, idx) => ({
        '@type': 'Clip',
        name: chap.title,
        startOffset: chap.startSec,
        endOffset: chap.endSec,
        url: `${articleUrl}&mode=video&t=${chap.startSec}&part=${idx + 1}`,
      })),
    },
  ];

  return JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@graph': graph,
    },
    null,
    2
  );
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseNumber(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[%,"\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Parses Google Search Console CSV exports (Queries.csv or Pages.csv)
 */
export function parseSearchConsoleCsv(csvText: string): SearchConsoleRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const itemIdx = headers.findIndex(
    (h) => h.includes('query') || h.includes('queries') || h.includes('page') || h.includes('keyword')
  );
  const clicksIdx = headers.findIndex((h) => h.includes('click'));
  const impIdx = headers.findIndex((h) => h.includes('impression'));
  const ctrIdx = headers.findIndex((h) => h.includes('ctr'));
  const posIdx = headers.findIndex((h) => h.includes('position') || h.includes('pos'));

  if (itemIdx === -1 || clicksIdx === -1 || impIdx === -1) {
    return [];
  }

  return lines.slice(1).map((line) => {
    const cols = splitCsvLine(line);
    const clicks = parseNumber(cols[clicksIdx]);
    const impressions = parseNumber(cols[impIdx]);
    const rawCtr = ctrIdx !== -1 ? parseNumber(cols[ctrIdx]) : 0;
    const ctr =
      ctrIdx !== -1
        ? rawCtr
        : impressions > 0
        ? Number(((clicks / impressions) * 100).toFixed(2))
        : 0;
    const position = posIdx !== -1 ? parseNumber(cols[posIdx]) : 0;

    return {
      item: cols[itemIdx] || 'Unknown',
      clicks,
      impressions,
      ctr,
      position,
    };
  });
}

/**
 * Parses Google Analytics 4 CSV exports (Pages and screens)
 */
export function parseGa4Csv(csvText: string): AnalyticsPageRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const pageIdx = headers.findIndex(
    (h) => h.includes('page') || h.includes('path') || h.includes('title') || h.includes('screen')
  );
  const viewsIdx = headers.findIndex((h) => h.includes('view'));
  const usersIdx = headers.findIndex((h) => h.includes('user'));
  const engIdx = headers.findIndex(
    (h) => h.includes('engagement') || h.includes('duration') || h.includes('time')
  );
  const bounceIdx = headers.findIndex((h) => h.includes('bounce'));

  if (pageIdx === -1 || viewsIdx === -1) {
    return [];
  }

  return lines.slice(1).map((line) => {
    const cols = splitCsvLine(line);
    return {
      pagePath: cols[pageIdx] || '/',
      views: parseNumber(cols[viewsIdx]),
      activeUsers: usersIdx !== -1 ? parseNumber(cols[usersIdx]) : 0,
      avgEngagementSec: engIdx !== -1 ? parseNumber(cols[engIdx]) : 0,
      bounceRate: bounceIdx !== -1 ? parseNumber(cols[bounceIdx]) : 0,
    };
  });
}
