export type ColorMode = 'light' | 'sepia' | 'dark' | 'oled';
export type BodyFont = 'serif' | 'sans' | 'mono';
export type FontSize = 'sm' | 'base' | 'lg' | 'xl';
export type ColumnWidth = 'narrow' | 'default' | 'wide';
export type LineHeight = 'compact' | 'relaxed' | 'loose';
export type NavTab = 'feed' | 'archive' | 'video' | 'analytics' | 'playground' | 'about';

export interface ThemeConfig {
  colorMode: ColorMode;
  bodyFont: BodyFont;
  fontSize: FontSize;
  columnWidth: ColumnWidth;
  lineHeight: LineHeight;
  dropCaps: boolean;
  focusMode: boolean;
}

export interface VideoChapter {
  id: string;
  title: string;
  startSec: number;
  endSec: number;
  summary: string;
  narrationText: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  date: string;
  readTime: string;
  category: 'Essays' | 'Engineering' | 'Design' | 'Philosophy';
  coverImage?: string;
  coverCaption?: string;
  videoUrl?: string;
  videoDurationLabel?: string;
  focusKeyword?: string;
  author: {
    name: string;
    role: string;
    avatar: string;
    bio: string;
  };
  featuredTier: 'lead' | 'secondary' | 'standard';
  content: ArticleSection[];
  tags: string[];
}

export interface ArticleSection {
  id: string;
  heading?: string;
  paragraphs: string[];
  pullQuote?: {
    text: string;
    author?: string;
  };
  codeBlock?: {
    code: string;
    language: string;
    filename?: string;
  };
  image?: {
    url: string;
    caption: string;
  };
  footnotes?: Array<{
    id: number;
    text: string;
  }>;
}

export interface Comment {
  id: string;
  author: string;
  date: string;
  text: string;
  likes: number;
}

export interface SearchConsoleRow {
  item: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface AnalyticsPageRow {
  pagePath: string;
  views: number;
  activeUsers: number;
  avgEngagementSec: number;
  bounceRate: number;
}

export interface TrackingConfig {
  ga4MeasurementId: string;
  searchConsoleToken: string;
  siteUrl: string;
  enableVideoSchema: boolean;
  adsensePublisherId?: string;
  adsenseSlotFeed?: string;
  adsenseSlotArticle?: string;
  adsenseAutoAds?: boolean;
  adsenseShowSlotMarkers?: boolean;
}

export type NewsletterCadence = 'weekly' | 'per-post' | 'monthly';

export interface NewsletterSubscription {
  email: string;
  cadence: NewsletterCadence;
  topics: string[];
  subscribedAt: string;
}

export interface AssistantSource {
  uri: string;
  title: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: AssistantSource[];
  timestamp: string;
  isError?: boolean;
}

export interface TemplateExportOptions {
  blogTitle: string;
  ownerName: string;
  tagline: string;
  editionLabel: string;
  siteUrl: string;
  includeSampleArticles: boolean;
  includeDarkModeToggle: boolean;
  includeNewsletterForm: boolean;
  includeSocialLinks: boolean;
  includeVideoMode: boolean;
  includeTrackingTags: boolean;
  includeAdSenseSlots: boolean;
  adsensePublisherId?: string;
  useDropCaps: boolean;
  colorMode: ColorMode;
  bodyFont: BodyFont;
  fontSize: FontSize;
  columnWidth: ColumnWidth;
  lineHeight: LineHeight;
}

