import { Article, TemplateExportOptions, ThemeConfig, TrackingConfig } from '../types';
import { calculateReadingMetrics } from './readingTime';
import { buildAdsTxtContent, isValidAdSensePublisherId } from './adsenseAudit';

function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function safeJsonForScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

function sanitizeSlug(slug: string): string {
  return (
    slug
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'untitled-essay'
  );
}

function getStarterPlaceholderArticle(ownerName: string): Article {
  return {
    id: 'starter-1',
    slug: 'welcome-to-your-quiet-journal',
    title: 'A Quiet Place to Write and Publish',
    subtitle:
      'Replace this starter essay with your own stories, technical notes, and long-form reflections.',
    excerpt:
      'Built around an optimal 68-character reading measure, warm paper & dark contrast themes, and clean semantic HTML with zero bloat.',
    date: 'November 2026',
    readTime: '3 min read',
    category: 'Essays',
    coverCaption: `Fig. 1 — Architectural composition · ${ownerName}.`,
    author: {
      name: ownerName,
      role: 'Owner & Publisher',
      avatar: '',
      bio: `${ownerName} publishes long-form essays on craft, design, technology, and enduring prose.`,
    },
    featuredTier: 'lead',
    tags: ['Editorial', 'Minimalism', 'Publishing'],
    content: [
      {
        id: 'starter-sec-1',
        paragraphs: [
          'Every publication begins with a blank sheet and an intentional frame. This HTML template preserves generous negative space, crisp typographic hierarchy, and four calibrated reading themes: Alabaster Light, Archival Sepia, Velvet Charcoal Dark, and True OLED Black.',
          'Edit the essay data array in theme.js or add dedicated static HTML pages using article.html as your blueprint. Because there are no framework runtimes or fragile build steps required, your writing remains portable and durable for decades.',
        ],
        pullQuote: {
          text: 'Typography exists to honor content—when measure, leading, and contrast align, reading becomes effortless.',
          author: ownerName,
        },
      },
      {
        id: 'starter-sec-2',
        heading: '01. Customizing Your Edition',
        paragraphs: [
          'Update CSS variables inside styles.css to adjust column measure, line spacing, drop caps, or font pairings. Add Google Analytics 4 or Search Console verification meta tags cleanly in the document head.',
        ],
      },
    ],
  };
}

function getMeasurePx(width: TemplateExportOptions['columnWidth']): string {
  if (width === 'narrow') return '620px';
  if (width === 'wide') return '800px';
  return '690px';
}

function getFontSizePx(size: TemplateExportOptions['fontSize']): string {
  switch (size) {
    case 'sm':
      return '15px';
    case 'lg':
      return '19px';
    case 'xl':
      return '21px';
    default:
      return '17px';
  }
}

function getLineHeightRatio(lh: TemplateExportOptions['lineHeight']): string {
  if (lh === 'compact') return '1.65';
  if (lh === 'loose') return '1.95';
  return '1.8';
}

function getBodyFontStack(font: TemplateExportOptions['bodyFont']): string {
  if (font === 'sans') return 'var(--font-sans)';
  if (font === 'mono') return 'var(--font-mono)';
  return 'var(--font-serif)';
}

function serializeArticlesForTemplate(articles: Article[]) {
  return articles.map((article, index) => {
    const metrics = calculateReadingMetrics(article);
    return {
      id: article.id,
      slug: sanitizeSlug(article.slug),
      title: article.title,
      subtitle: article.subtitle,
      excerpt: article.excerpt,
      date: article.date,
      readTime: metrics.readingTimeText,
      wordCount: metrics.wordCount,
      category: article.category,
      coverCaption:
        article.coverCaption || `Fig. ${index + 1} — Editorial study by ${article.author.name}.`,
      plateNumber: String(index + 1).padStart(2, '0'),
      author: {
        name: article.author.name,
        role: article.author.role,
        bio: article.author.bio,
      },
      featuredTier: article.featuredTier,
      tags: article.tags,
      content: article.content,
    };
  });
}

export function generateStylesCss(options: TemplateExportOptions): string {
  const measurePx = getMeasurePx(options.columnWidth);
  const fontSizePx = getFontSizePx(options.fontSize);
  const lineHeightRatio = getLineHeightRatio(options.lineHeight);
  const bodyFontVar = getBodyFontStack(options.bodyFont);

  return `/* ==========================================================================
   KALLOS EDITORIAL BLOG THEME — STANDALONE STYLESHEET
   Owner & Publisher: ${options.ownerName}
   4 Reading Palettes (Light / Sepia / Dark / OLED) · 68ch Optimal Measure
   ========================================================================== */

:root {
  --font-serif: "Newsreader", Georgia, "Times New Roman", serif;
  --font-sans: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;

  --body-font: ${bodyFontVar};
  --measure-width: ${measurePx};
  --reading-size: ${fontSizePx};
  --reading-leading: ${lineHeightRatio};
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --transition-fast: 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

/* 1. Calibrated Color Palettes */
html[data-theme="light"] {
  --bg-canvas: #fafaf9;
  --bg-surface: #f5f5f4;
  --bg-elevated: #ffffff;
  --bg-code: #141416;
  --text-primary: #1c1917;
  --text-secondary: #57534e;
  --text-muted: #78716c;
  --text-code: #f4f4f5;
  --border-hairline: #e7e5e4;
  --border-strong: #d6d3d1;
  --btn-bg: #1c1917;
  --btn-text: #fafaf9;
  --plate-bg-1: #efede8;
  --plate-bg-2: #e3dfd7;
  --plate-ink: #44403c;
  --accent-success: #047857;
}

html[data-theme="sepia"] {
  --bg-canvas: #f7f3e8;
  --bg-surface: #efe9da;
  --bg-elevated: #fbf8f0;
  --bg-code: #231d17;
  --text-primary: #2e261d;
  --text-secondary: #5e5143;
  --text-muted: #7d7265;
  --text-code: #f5efe2;
  --border-hairline: #e4ded0;
  --border-strong: #cfc5b0;
  --btn-bg: #3b2d1f;
  --btn-text: #fbf8f0;
  --plate-bg-1: #ece4d2;
  --plate-bg-2: #dfd4be;
  --plate-ink: #543e2b;
  --accent-success: #2c6648;
}

html[data-theme="dark"] {
  --bg-canvas: #121214;
  --bg-surface: #18181b;
  --bg-elevated: #1e1e22;
  --bg-code: #09090b;
  --text-primary: #f4f4f5;
  --text-secondary: #d4d4d8;
  --text-muted: #a1a1aa;
  --text-code: #f4f4f5;
  --border-hairline: #27272a;
  --border-strong: #3f3f46;
  --btn-bg: #f4f4f5;
  --btn-text: #121214;
  --plate-bg-1: #1c1c20;
  --plate-bg-2: #26262b;
  --plate-ink: #d4d4d8;
  --accent-success: #34d399;
}

html[data-theme="oled"] {
  --bg-canvas: #000000;
  --bg-surface: #0a0a0a;
  --bg-elevated: #111111;
  --bg-code: #070707;
  --text-primary: #ededed;
  --text-secondary: #c4c4c4;
  --text-muted: #888888;
  --text-code: #ededed;
  --border-hairline: #222222;
  --border-strong: #333333;
  --btn-bg: #ededed;
  --btn-text: #000000;
  --plate-bg-1: #0c0c0c;
  --plate-bg-2: #171717;
  --plate-ink: #c4c4c4;
  --accent-success: #34d399;
}

/* 2. Reset & Base Typography */
*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

body {
  margin: 0;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background-color: var(--bg-canvas);
  color: var(--text-primary);
  font-family: var(--font-sans);
  line-height: 1.6;
  transition: background-color 200ms ease, color 200ms ease;
}

a {
  color: inherit;
  text-decoration: none;
}

button {
  font-family: inherit;
  cursor: pointer;
  color: inherit;
  background: transparent;
  border: none;
}

button:focus-visible,
a:focus-visible,
input:focus-visible,
textarea:focus-visible {
  outline: 2px solid var(--text-primary);
  outline-offset: 2px;
}

.container {
  width: 100%;
  max-width: 1152px;
  margin: 0 auto;
  padding: 0 16px;
}

@media (min-width: 640px) {
  .container {
    padding: 0 24px;
  }
}

.reading-progress {
  position: fixed;
  top: 0;
  left: 0;
  height: 2px;
  width: 0%;
  background-color: var(--text-primary);
  z-index: 60;
  transition: width 80ms linear;
}

/* 3. Sticky 3-Zone Editorial Header */
.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background-color: color-mix(in srgb, var(--bg-canvas) 90%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border-hairline);
}

.header-inner {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.brand-wordmark {
  font-family: var(--font-serif);
  font-size: 1.0625rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.desktop-nav {
  display: none;
  align-items: center;
  gap: 24px;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-secondary);
}

.desktop-nav a,
.desktop-nav button {
  padding: 6px 0;
  white-space: nowrap;
  transition: color var(--transition-fast);
}

.desktop-nav a:hover,
.desktop-nav button:hover,
.desktop-nav .active {
  color: var(--text-primary);
}

.desktop-nav .active {
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 8px;
  text-decoration-thickness: 1px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 38px;
  padding: 6px 11px;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-sm);
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-secondary);
  transition: background-color var(--transition-fast), color var(--transition-fast);
  white-space: nowrap;
}

.icon-btn:hover {
  background-color: var(--bg-surface);
  color: var(--text-primary);
}

.primary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 38px;
  padding: 7px 14px;
  border-radius: var(--radius-sm);
  background-color: var(--btn-bg);
  color: var(--btn-text);
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
  transition: opacity var(--transition-fast);
}

.primary-btn:hover {
  opacity: 0.9;
}

.mobile-menu-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  border-radius: var(--radius-sm);
  color: var(--text-primary);
}

.mobile-drawer {
  display: none;
  border-top: 1px solid var(--border-hairline);
  background-color: var(--bg-canvas);
  padding: 16px;
}

.mobile-drawer.open {
  display: block;
}

.mobile-nav-list {
  display: grid;
  gap: 6px;
}

.mobile-nav-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 46px;
  padding: 10px 14px;
  border-radius: var(--radius-md);
  font-family: var(--font-serif);
  font-size: 1rem;
  font-weight: 600;
  text-align: left;
}

.mobile-nav-btn.active {
  background-color: var(--btn-bg);
  color: var(--btn-text);
}

.mobile-theme-row {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--border-hairline);
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.theme-chip {
  min-height: 38px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  font-size: 0.75rem;
  font-weight: 500;
}

.theme-chip.active {
  background-color: var(--btn-bg);
  color: var(--btn-text);
  border-color: var(--btn-bg);
}

@media (min-width: 768px) {
  .desktop-nav {
    display: flex;
  }
  .mobile-menu-toggle,
  .mobile-drawer {
    display: none !important;
  }
}

/* 4. Masthead & Filter Strip */
main {
  flex: 1;
  padding: 28px 0 64px;
}

.masthead {
  border-bottom: 1px solid var(--border-hairline);
  padding-bottom: 28px;
  margin-bottom: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

@media (min-width: 768px) {
  .masthead {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
  }
}

.kicker {
  display: block;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-muted);
  margin-bottom: 8px;
}

.masthead-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(2rem, 4.5vw, 3.35rem);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.025em;
  text-wrap: balance;
}

.masthead-deck {
  margin: 10px 0 0;
  font-family: var(--font-serif);
  font-style: italic;
  font-size: clamp(1rem, 1.5vw, 1.15rem);
  color: var(--text-secondary);
  max-width: 640px;
}

.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 14px;
  margin-bottom: 36px;
  border-bottom: 1px solid var(--border-hairline);
  overflow-x: auto;
}

.filter-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
}

.filter-tab {
  min-height: 36px;
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-secondary);
  white-space: nowrap;
  transition: all var(--transition-fast);
}

.filter-tab:hover {
  color: var(--text-primary);
}

.filter-tab.active {
  background-color: var(--btn-bg);
  color: var(--btn-text);
}

/* 5. Three-Tier Editorial Feed */
.lead-card {
  display: grid;
  grid-template-columns: 1fr;
  gap: 24px;
  padding-bottom: 44px;
  margin-bottom: 44px;
  border-bottom: 1px solid var(--border-hairline);
}

@media (min-width: 900px) {
  .lead-card {
    grid-template-columns: 1.15fr 1fr;
    gap: 40px;
    align-items: center;
  }
}

.plate-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-hairline);
  overflow: hidden;
  background: linear-gradient(145deg, var(--plate-bg-1), var(--plate-bg-2));
  display: flex;
  align-items: center;
  justify-content: center;
}

.plate-frame svg {
  width: 100%;
  height: 100%;
  display: block;
}

.meta-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.meta-category {
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-weight: 600;
  color: var(--text-primary);
}

.lead-title {
  margin: 10px 0 8px;
  font-family: var(--font-serif);
  font-size: clamp(1.75rem, 3vw, 2.5rem);
  font-weight: 700;
  line-height: 1.14;
  letter-spacing: -0.02em;
}

.card-hover {
  cursor: pointer;
}

.card-hover:hover .card-title-hover {
  opacity: 0.72;
}

.card-excerpt {
  margin: 10px 0 16px;
  color: var(--text-secondary);
  font-size: 0.95rem;
  line-height: 1.65;
}

.section-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 8px;
  margin-bottom: 24px;
  border-bottom: 1px solid var(--border-hairline);
}

.section-label {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-weight: 600;
  color: var(--text-muted);
}

.secondary-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 32px;
  margin-bottom: 52px;
}

@media (min-width: 768px) {
  .secondary-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 40px;
  }
}

.secondary-title {
  margin: 10px 0 6px;
  font-family: var(--font-serif);
  font-size: 1.4rem;
  font-weight: 700;
  line-height: 1.24;
}

.compact-list {
  border-top: 1px solid var(--border-hairline);
}

.compact-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 20px 0;
  border-bottom: 1px solid var(--border-hairline);
}

@media (min-width: 768px) {
  .compact-row {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
  }
}

.compact-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.2rem;
  font-weight: 600;
}

/* 6. Newsletter & Social Dispatch Card */
.dispatch-card {
  margin: 56px 0;
  padding: 28px;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  background-color: var(--bg-surface);
  display: grid;
  grid-template-columns: 1fr;
  gap: 28px;
}

@media (min-width: 900px) {
  .dispatch-card {
    padding: 40px;
    grid-template-columns: 1.05fr 1fr;
    align-items: center;
    gap: 44px;
  }
}

.dispatch-form {
  padding: 20px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-hairline);
  background-color: var(--bg-elevated);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.input-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

@media (min-width: 520px) {
  .input-row {
    flex-direction: row;
  }
}

.text-input {
  flex: 1;
  min-height: 42px;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background-color: var(--bg-canvas);
  color: var(--text-primary);
  font-size: 0.875rem;
}

.social-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.social-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  font-size: 0.75rem;
  color: var(--text-secondary);
  transition: background-color var(--transition-fast), color var(--transition-fast);
}

.social-link:hover {
  background-color: var(--bg-elevated);
  color: var(--text-primary);
}

/* 7. Article Reader View (68ch Optimal Measure) */
.article-shell {
  max-width: 1024px;
  margin: 0 auto;
}

.article-topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 18px;
  margin-bottom: 32px;
  border-bottom: 1px solid var(--border-hairline);
}

.article-header {
  max-width: var(--measure-width);
  margin: 0 auto 36px;
}

.article-title {
  margin: 12px 0;
  font-family: var(--font-serif);
  font-size: clamp(2rem, 4vw, 3rem);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.02em;
}

.article-subtitle {
  margin: 0 0 20px;
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 1.2rem;
  color: var(--text-secondary);
  line-height: 1.5;
}

.article-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 36px;
}

@media (min-width: 1024px) {
  .article-grid {
    grid-template-columns: 200px minmax(0, var(--measure-width));
    justify-content: center;
    gap: 48px;
  }
}

.toc-rail {
  font-size: 0.78rem;
  color: var(--text-muted);
}

@media (min-width: 1024px) {
  .toc-rail {
    position: sticky;
    top: 88px;
    align-self: start;
  }
}

.toc-list {
  list-style: none;
  margin: 10px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.toc-list a:hover {
  color: var(--text-primary);
  text-decoration: underline;
}

.article-prose {
  max-width: var(--measure-width);
  font-family: var(--body-font);
  font-size: var(--reading-size);
  line-height: var(--reading-leading);
  color: var(--text-primary);
}

.article-prose h2 {
  margin: 42px 0 16px;
  font-family: var(--font-serif);
  font-size: 1.6rem;
  font-weight: 700;
  line-height: 1.25;
}

.article-prose p {
  margin: 0 0 22px;
}

${
  options.useDropCaps
    ? `.article-prose .lead-paragraph::first-letter {
  float: left;
  font-family: var(--font-serif);
  font-size: 3.65rem;
  line-height: 0.85;
  font-weight: 600;
  margin-right: 0.65rem;
  margin-top: 0.25rem;
  color: var(--text-primary);
}`
    : ''
}

.pull-quote {
  margin: 34px 0;
  padding: 22px 0;
  border-top: 1px solid var(--border-strong);
  border-bottom: 1px solid var(--border-strong);
}

.pull-quote blockquote {
  margin: 0;
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 1.3rem;
  line-height: 1.5;
  color: var(--text-primary);
}

.pull-quote cite {
  display: block;
  margin-top: 10px;
  font-family: var(--font-sans);
  font-style: normal;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.code-block {
  margin: 28px 0;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-hairline);
  background-color: var(--bg-code);
  color: var(--text-code);
  overflow: hidden;
}

.code-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: #a1a1aa;
}

.code-block pre {
  margin: 0;
  padding: 16px;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  line-height: 1.6;
}

.footnote-box {
  margin: 20px 0 28px;
  padding-top: 14px;
  border-top: 1px solid var(--border-hairline);
  font-family: var(--font-sans);
  font-size: 0.8rem;
  color: var(--text-muted);
}

.video-player-panel {
  margin-bottom: 32px;
  padding: 24px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-hairline);
  background-color: var(--bg-surface);
}

.video-stage {
  padding: 28px 24px;
  border-radius: var(--radius-md);
  background-color: #111113;
  color: #fafaf9;
  min-height: 220px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
}

.video-controls {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.author-bio-card {
  margin-top: 44px;
  padding-top: 28px;
  border-top: 1px solid var(--border-hairline);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.share-bar {
  margin-top: 28px;
  padding: 16px 0;
  border-top: 1px solid var(--border-hairline);
  border-bottom: 1px solid var(--border-hairline);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

/* 8. Footer */
.site-footer {
  border-top: 1px solid var(--border-hairline);
  padding: 40px 0;
  margin-top: auto;
  font-size: 0.78rem;
  color: var(--text-muted);
}

.footer-bottom {
  display: flex;
  flex-direction: column;
  gap: 12px;
  justify-content: space-between;
}

@media (min-width: 640px) {
  .footer-bottom {
    flex-direction: row;
    align-items: center;
  }
}

.ad-slot {
  margin: 40px 0;
  padding: 18px;
  min-height: 112px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-hairline);
  background-color: var(--bg-surface);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 6px;
}

.ad-slot-label {
  font-size: 0.65rem;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-weight: 600;
  color: var(--text-muted);
}

.hidden {
  display: none !important;
}

@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }
  * {
    transition: none !important;
  }
}

@media print {
  .site-header,
  .site-footer,
  .article-topbar,
  .dispatch-card,
  .share-bar,
  .toc-rail {
    display: none !important;
  }
  body {
    background: #ffffff;
    color: #000000;
  }
}
`;
}

export function generateThemeJs(
  options: TemplateExportOptions,
  articles: Article[],
  mode: 'single-file' | 'multi-file'
): string {
  const serialized = serializeArticlesForTemplate(articles);
  const articleDataJson = safeJsonForScript(serialized);
  const defaultTheme = JSON.stringify(options.colorMode);
  const ownerNameJson = JSON.stringify(options.ownerName);

  return `/* ==========================================================================
   KALLOS EDITORIAL THEME — VANILLA RUNTIME SCRIPT
   Zero external runtime dependencies · Owner: ${options.ownerName}
   ========================================================================== */
(function () {
  "use strict";

  var ARTICLES = ${articleDataJson};
  var OWNER_NAME = ${ownerNameJson};
  var THEMES = ["light", "sepia", "dark", "oled"];
  var THEME_LABELS = { light: "Light", sepia: "Sepia Paper", dark: "Dark", oled: "OLED" };
  var activeCategory = "all";
  var activeSlug = ARTICLES[0] ? ARTICLES[0].slug : "";
  var videoChapterIndex = 0;

  function escapeText(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeStorageSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      // ignore sandbox or private mode storage restrictions
    }
  }

  function applyTheme(theme) {
    if (THEMES.indexOf(theme) === -1) theme = ${defaultTheme};
    document.documentElement.setAttribute("data-theme", theme);
    safeStorageSet("kallos_theme", theme);

    var toggleLabel = document.getElementById("theme-toggle-label");
    if (toggleLabel) toggleLabel.textContent = THEME_LABELS[theme] || theme;

    var chips = document.querySelectorAll("[data-theme-choice]");
    chips.forEach(function (chip) {
      var isMatch = chip.getAttribute("data-theme-choice") === theme;
      chip.classList.toggle("active", isMatch);
      chip.setAttribute("aria-pressed", String(isMatch));
    });
  }

  function cycleTheme() {
    var current = document.documentElement.getAttribute("data-theme") || ${defaultTheme};
    var nextIdx = (THEMES.indexOf(current) + 1) % THEMES.length;
    applyTheme(THEMES[nextIdx]);
  }

  function updateReadingProgress() {
    var bar = document.getElementById("reading-progress-bar");
    if (!bar) return;
    var scrollTop = window.scrollY || document.documentElement.scrollTop;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    bar.style.width = pct.toFixed(1) + "%";
  }

  function buildArchitecturalPlateSvg(plateNumber, title, category) {
    return (
      '<svg viewBox="0 0 800 500" role="img" aria-label="Editorial plate ' +
      escapeText(plateNumber) +
      '">' +
      '<defs>' +
      '<pattern id="grid-' + escapeText(plateNumber) + '" width="40" height="40" patternUnits="userSpaceOnUse">' +
      '<path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" stroke-opacity="0.09" stroke-width="1"/>' +
      "</pattern>" +
      "</defs>" +
      '<rect width="800" height="500" fill="url(#grid-' + escapeText(plateNumber) + ')" style="color:var(--plate-ink)" />' +
      '<circle cx="620" cy="145" r="95" fill="none" stroke="var(--plate-ink)" stroke-opacity="0.22" stroke-width="1.25"/>' +
      '<rect x="72" y="72" width="656" height="356" fill="none" stroke="var(--plate-ink)" stroke-opacity="0.25" stroke-width="1"/>' +
      '<line x1="72" y1="362" x2="728" y2="362" stroke="var(--plate-ink)" stroke-opacity="0.2" stroke-width="1"/>' +
      '<text x="98" y="128" fill="var(--plate-ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="14" letter-spacing="3" opacity="0.72">PLATE ' +
      escapeText(plateNumber) +
      " · " +
      escapeText(String(category).toUpperCase()) +
      "</text>" +
      '<text x="98" y="330" fill="var(--plate-ink)" font-family="Newsreader, Georgia, serif" font-size="30" font-weight="600">' +
      escapeText(title.length > 40 ? title.slice(0, 38) + "…" : title) +
      "</text>" +
      '<text x="98" y="396" fill="var(--plate-ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="13" opacity="0.7">' +
      escapeText(OWNER_NAME) +
      "</text>" +
      "</svg>"
    );
  }

  function renderFeed() {
    var feedRoot = document.getElementById("feed-articles-root");
    if (!feedRoot) return;

    var filtered = ARTICLES.filter(function (a) {
      return activeCategory === "all" || a.category === activeCategory;
    });
    if (filtered.length === 0) filtered = ARTICLES;

    var lead = filtered[0];
    var secondary = filtered.slice(1, 3);
    var stream = filtered.slice(3);

    var openHref = function (slug) {
      return ${
        mode === 'multi-file'
          ? '"article.html?slug=" + encodeURIComponent(slug)'
          : '"#article/" + encodeURIComponent(slug)'
      };
    };

    var html = "";
    if (lead) {
      html +=
        '<article class="lead-card card-hover" data-open-slug="' + escapeText(lead.slug) + '">' +
        '<div class="plate-frame">' + buildArchitecturalPlateSvg(lead.plateNumber, lead.title, lead.category) + "</div>" +
        '<div>' +
        '<div class="meta-line"><span class="meta-category">' + escapeText(lead.category) + "</span><span>·</span><span>" + escapeText(lead.date) + "</span><span>·</span><span>" + escapeText(lead.readTime) + "</span></div>" +
        '<h2 class="lead-title card-title-hover"><a href="' + openHref(lead.slug) + '">' + escapeText(lead.title) + "</a></h2>" +
        '<p class="card-excerpt">' + escapeText(lead.excerpt) + "</p>" +
        '<div class="meta-line"><span>By ' + escapeText(lead.author.name) + "</span><span>·</span><span>" + lead.wordCount.toLocaleString() + " words</span></div>" +
        "</div></article>";
    }

    if (secondary.length > 0) {
      html +=
        '<div class="section-label-row"><span class="section-label">Featured Explorations</span></div>' +
        '<div class="secondary-grid">';
      secondary.forEach(function (art) {
        html +=
          '<article class="card-hover" data-open-slug="' + escapeText(art.slug) + '">' +
          '<div class="plate-frame">' + buildArchitecturalPlateSvg(art.plateNumber, art.title, art.category) + "</div>" +
          '<div style="margin-top:14px">' +
          '<div class="meta-line"><span class="meta-category">' + escapeText(art.category) + "</span><span>·</span><span>" + escapeText(art.readTime) + "</span></div>" +
          '<h3 class="secondary-title card-title-hover"><a href="' + openHref(art.slug) + '">' + escapeText(art.title) + "</a></h3>" +
          '<p class="card-excerpt">' + escapeText(art.excerpt) + "</p>" +
          '<div class="meta-line"><span>' + escapeText(art.date) + "</span><span>·</span><span>By " + escapeText(art.author.name) + "</span></div>" +
          "</div></article>";
      });
      html += "</div>";
    }

    if (stream.length > 0) {
      html +=
        '<div class="section-label-row"><span class="section-label">Chronological Archive</span><span class="meta-line">' +
        filtered.length +
        " essays</span></div>" +
        '<div class="compact-list">';
      stream.forEach(function (art) {
        html +=
          '<article class="compact-row card-hover" data-open-slug="' + escapeText(art.slug) + '">' +
          '<div>' +
          '<div class="meta-line"><span class="meta-category">' + escapeText(art.category) + "</span><span>·</span><span>" + escapeText(art.date) + "</span><span>·</span><span>" + escapeText(art.readTime) + "</span></div>" +
          '<h3 class="compact-title card-title-hover" style="margin-top:6px"><a href="' + openHref(art.slug) + '">' + escapeText(art.title) + "</a></h3>" +
          "</div>" +
          '<a class="icon-btn" href="' + openHref(art.slug) + '">Read essay →</a>' +
          "</article>";
      });
      html += "</div>";
    }

    feedRoot.innerHTML = html;

    var cards = feedRoot.querySelectorAll("[data-open-slug]");
    cards.forEach(function (card) {
      card.addEventListener("click", function (ev) {
        var slug = card.getAttribute("data-open-slug");
        if (!slug) return;
        ${
          mode === 'single-file'
            ? 'ev.preventDefault(); openArticle(slug);'
            : 'if (ev.target && ev.target.tagName !== "A") { window.location.href = "article.html?slug=" + encodeURIComponent(slug); }'
        }
      });
    });
  }

  function stopVideoNarration() {
    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    } catch (e) {
      // ignore speech synthesis availability errors
    }
  }

  function renderArticle(slug) {
    var root = document.getElementById("article-reader-root");
    if (!root) return;
    stopVideoNarration();

    var article =
      ARTICLES.find(function (a) {
        return a.slug === slug;
      }) || ARTICLES[0];
    if (!article) return;
    activeSlug = article.slug;
    document.title = article.title + " — " + ${JSON.stringify(options.blogTitle)};

    var sections = article.content || [];
    var tocHtml = sections
      .filter(function (s) {
        return Boolean(s.heading);
      })
      .map(function (s) {
        return '<li><a href="#' + escapeText(s.id) + '">' + escapeText(s.heading) + "</a></li>";
      })
      .join("");

    var bodyHtml = "";
    sections.forEach(function (sec, sIdx) {
      bodyHtml += '<section id="' + escapeText(sec.id) + '">';
      if (sec.heading) {
        bodyHtml += "<h2>" + escapeText(sec.heading) + "</h2>";
      }
      (sec.paragraphs || []).forEach(function (p, pIdx) {
        var isLead = sIdx === 0 && pIdx === 0;
        bodyHtml += '<p class="' + (isLead ? "lead-paragraph" : "") + '">' + escapeText(p) + "</p>";
      });
      if (sec.pullQuote && sec.pullQuote.text) {
        bodyHtml +=
          '<div class="pull-quote"><blockquote>“' +
          escapeText(sec.pullQuote.text) +
          '”</blockquote>' +
          (sec.pullQuote.author ? "<cite>— " + escapeText(sec.pullQuote.author) + "</cite>" : "") +
          "</div>";
      }
      if (sec.codeBlock && sec.codeBlock.code) {
        bodyHtml +=
          '<div class="code-block"><div class="code-header"><span>' +
          escapeText(sec.codeBlock.filename || sec.codeBlock.language || "code") +
          "</span><span>" +
          escapeText(sec.codeBlock.language || "text") +
          "</span></div><pre><code>" +
          escapeText(sec.codeBlock.code) +
          "</code></pre></div>";
      }
      if (sec.footnotes && sec.footnotes.length) {
        bodyHtml += '<div class="footnote-box">';
        sec.footnotes.forEach(function (fn) {
          bodyHtml += "<div>[" + fn.id + "] " + escapeText(fn.text) + "</div>";
        });
        bodyHtml += "</div>";
      }
      bodyHtml += "</section>";
    });

    var videoSectionHtml = ${
      options.includeVideoMode
        ? `'<div id="video-mode-panel" class="video-player-panel hidden">' +
          '<div class="video-stage">' +
          '<div class="meta-line" style="color:#a1a1aa"><span>VIDEO MODE ESSAY</span><span>·</span><span id="video-chapter-label">Chapter 1</span></div>' +
          '<p id="video-caption-text" style="font-family:var(--font-serif);font-size:1.25rem;line-height:1.5;margin:0">' +
          escapeText((sections[0] && sections[0].paragraphs && sections[0].paragraphs[0]) || article.excerpt) +
          "</p>" +
          "</div>" +
          '<div class="video-controls">' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button type="button" id="video-play-btn" class="primary-btn">Play Narration</button>' +
          '<button type="button" id="video-next-btn" class="icon-btn">Next Chapter</button>' +
          "</div>" +
          '<button type="button" id="video-close-btn" class="icon-btn">Back to Reading</button>' +
          "</div></div>"`
        : '""'
    };

    var backHref = ${mode === 'single-file' ? '"#feed"' : '"index.html"'};
    var shareUrl = window.location.href;

    root.innerHTML =
      '<div class="article-shell">' +
      '<div class="article-topbar">' +
      '<a href="' + backHref + '" id="back-to-feed-btn" class="icon-btn">← Back to Essays</a>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      (${options.includeVideoMode ? 'true' : 'false'} ? '<button type="button" id="toggle-video-mode-btn" class="icon-btn">Video Mode</button>' : "") +
      '<button type="button" id="copy-article-link-btn" class="icon-btn">Copy Link</button>' +
      "</div></div>" +
      videoSectionHtml +
      '<header class="article-header">' +
      '<div class="meta-line"><span class="meta-category">' +
      escapeText(article.category) +
      "</span><span>·</span><span>" +
      escapeText(article.date) +
      "</span><span>·</span><strong>" +
      escapeText(article.readTime) +
      "</strong><span>·</span><span>" +
      article.wordCount.toLocaleString() +
      " words</span></div>" +
      '<h1 class="article-title">' +
      escapeText(article.title) +
      "</h1>" +
      '<p class="article-subtitle">' +
      escapeText(article.subtitle) +
      "</p>" +
      '<div class="meta-line"><span>By ' +
      escapeText(article.author.name) +
      "</span><span>·</span><span>" +
      escapeText(article.author.role) +
      "</span></div>" +
      '<figure style="margin:28px 0 0"><div class="plate-frame">' +
      buildArchitecturalPlateSvg(article.plateNumber, article.title, article.category) +
      '</div><figcaption class="meta-line" style="margin-top:8px;font-style:italic">' +
      escapeText(article.coverCaption) +
      "</figcaption></figure></header>" +
      '<div class="article-grid">' +
      '<aside class="toc-rail">' +
      (tocHtml ? '<span class="section-label">Contents</span><ul class="toc-list">' + tocHtml + "</ul>" : "") +
      "</aside>" +
      '<div class="article-prose">' +
      bodyHtml +
      '<div class="share-bar">' +
      '<span class="section-label">Share this essay</span>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<a class="icon-btn" target="_blank" rel="noopener noreferrer" href="https://twitter.com/intent/tweet?text=' + encodeURIComponent(article.title) + '&url=' + encodeURIComponent(shareUrl) + '">Share on X</a>' +
      '<a class="icon-btn" target="_blank" rel="noopener noreferrer" href="https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(shareUrl) + '">LinkedIn</a>' +
      '<button type="button" id="share-copy-btn" class="icon-btn">Copy URL</button>' +
      "</div></div>" +
      '<div class="author-bio-card">' +
      '<span class="section-label">Published by</span>' +
      '<strong style="font-family:var(--font-serif);font-size:1.15rem">' +
      escapeText(article.author.name) +
      "</strong>" +
      '<p style="margin:0;color:var(--text-secondary);font-size:0.9rem">' +
      escapeText(article.author.bio) +
      "</p></div></div></div></div>";

    var backBtn = document.getElementById("back-to-feed-btn");
    if (backBtn && ${mode === 'single-file' ? 'true' : 'false'}) {
      backBtn.addEventListener("click", function (ev) {
        ev.preventDefault();
        showFeedView();
      });
    }

    [document.getElementById("copy-article-link-btn"), document.getElementById("share-copy-btn")].forEach(function (btn) {
      if (!btn) return;
      btn.addEventListener("click", function () {
        if (navigator.clipboard) {
          navigator.clipboard.writeText(window.location.href).catch(function () {});
        }
        var prev = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(function () {
          btn.textContent = prev;
        }, 1800);
      });
    });

    var videoPanel = document.getElementById("video-mode-panel");
    var toggleVideoBtn = document.getElementById("toggle-video-mode-btn");
    var closeVideoBtn = document.getElementById("video-close-btn");
    var playBtn = document.getElementById("video-play-btn");
    var nextBtn = document.getElementById("video-next-btn");
    var captionEl = document.getElementById("video-caption-text");
    var chapterEl = document.getElementById("video-chapter-label");

    var flatChapters = [];
    sections.forEach(function (sec, idx) {
      flatChapters.push({
        label: sec.heading || "Section " + (idx + 1),
        text: (sec.paragraphs || []).join(" "),
      });
    });
    if (flatChapters.length === 0) {
      flatChapters.push({ label: "Summary", text: article.excerpt });
    }
    videoChapterIndex = 0;

    function syncChapter() {
      var ch = flatChapters[videoChapterIndex % flatChapters.length];
      if (chapterEl) chapterEl.textContent = ch.label;
      if (captionEl) captionEl.textContent = ch.text.slice(0, 260) + (ch.text.length > 260 ? "…" : "");
    }

    function speakCurrentChapter() {
      syncChapter();
      var ch = flatChapters[videoChapterIndex % flatChapters.length];
      try {
        if ("speechSynthesis" in window) {
          window.speechSynthesis.cancel();
          var utter = new SpeechSynthesisUtterance(ch.text);
          utter.rate = 0.96;
          utter.onend = function () {
            if (videoChapterIndex < flatChapters.length - 1) {
              videoChapterIndex += 1;
              speakCurrentChapter();
            } else if (playBtn) {
              playBtn.textContent = "Replay Narration";
            }
          };
          window.speechSynthesis.speak(utter);
        }
      } catch (e) {
        // fallback caption progression only
      }
    }

    if (toggleVideoBtn && videoPanel) {
      toggleVideoBtn.addEventListener("click", function () {
        videoPanel.classList.toggle("hidden");
      });
    }
    if (closeVideoBtn && videoPanel) {
      closeVideoBtn.addEventListener("click", function () {
        stopVideoNarration();
        videoPanel.classList.add("hidden");
      });
    }
    if (playBtn) {
      playBtn.addEventListener("click", function () {
        if (playBtn.textContent === "Pause") {
          stopVideoNarration();
          playBtn.textContent = "Play Narration";
        } else {
          playBtn.textContent = "Pause";
          speakCurrentChapter();
        }
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        videoChapterIndex = (videoChapterIndex + 1) % flatChapters.length;
        if (playBtn && playBtn.textContent === "Pause") {
          speakCurrentChapter();
        } else {
          syncChapter();
        }
      });
    }
  }

  function showFeedView() {
    stopVideoNarration();
    var feedView = document.getElementById("view-feed");
    var articleView = document.getElementById("view-article");
    if (feedView) feedView.classList.remove("hidden");
    if (articleView) articleView.classList.add("hidden");
    document.title = ${JSON.stringify(options.blogTitle + ' — ' + options.ownerName)};
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openArticle(slug) {
    var feedView = document.getElementById("view-feed");
    var articleView = document.getElementById("view-article");
    if (feedView) feedView.classList.add("hidden");
    if (articleView) articleView.classList.remove("hidden");
    renderArticle(slug);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function initNewsletterForm() {
    var form = document.getElementById("newsletter-form");
    var status = document.getElementById("newsletter-status");
    if (!form || !status) return;
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var input = form.querySelector('input[type="email"]');
      var email = input ? input.value.trim() : "";
      if (!email || email.indexOf("@") === -1) {
        status.textContent = "Please enter a valid email address.";
        return;
      }
      safeStorageSet("kallos_subscriber_email", email);
      status.textContent = "Subscribed " + email + " to The Sunday Dispatch.";
      status.style.color = "var(--accent-success)";
      if (input) input.value = "";
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var savedTheme = safeStorageGet("kallos_theme") || ${defaultTheme};
    applyTheme(savedTheme);

    var themeBtn = document.getElementById("theme-cycle-btn");
    if (themeBtn) themeBtn.addEventListener("click", cycleTheme);

    document.querySelectorAll("[data-theme-choice]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        applyTheme(chip.getAttribute("data-theme-choice"));
      });
    });

    var menuBtn = document.getElementById("mobile-menu-btn");
    var drawer = document.getElementById("mobile-drawer");
    if (menuBtn && drawer) {
      menuBtn.addEventListener("click", function () {
        var isOpen = drawer.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", String(isOpen));
      });
    }

    document.querySelectorAll("[data-category-filter]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        activeCategory = tab.getAttribute("data-category-filter") || "all";
        document.querySelectorAll("[data-category-filter]").forEach(function (t) {
          t.classList.toggle("active", t === tab);
        });
        renderFeed();
      });
    });

    document.querySelectorAll("[data-nav-view]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        var target = btn.getAttribute("data-nav-view");
        if (target === "feed") {
          ${mode === 'single-file' ? 'ev.preventDefault(); showFeedView();' : ''}
        } else if (target === "latest" && ARTICLES[0]) {
          ${mode === 'single-file' ? 'ev.preventDefault(); openArticle(ARTICLES[0].slug);' : ''}
        } else if (target === "newsletter") {
          var el = document.getElementById("newsletter-section");
          if (el) {
            ${mode === 'single-file' ? 'showFeedView();' : ''}
            setTimeout(function () {
              el.scrollIntoView({ behavior: "smooth" });
            }, 40);
          }
        }
        if (drawer) drawer.classList.remove("open");
      });
    });

    initNewsletterForm();
    window.addEventListener("scroll", updateReadingProgress, { passive: true });
    updateReadingProgress();

    if (document.getElementById("feed-articles-root")) {
      renderFeed();
    }
    ${
      mode === 'multi-file'
        ? 'if (document.getElementById("article-reader-root")) { var params = new URLSearchParams(window.location.search); renderArticle(params.get("slug") || activeSlug); }'
        : ''
    }
  });
})();
`;
}

function buildTrackingHeadSnippet(
  options: TemplateExportOptions,
  tracking?: TrackingConfig
): string {
  const parts: string[] = [];
  if (options.includeTrackingTags && tracking) {
    if (tracking.searchConsoleToken?.trim()) {
      parts.push(
        `  <meta name="google-site-verification" content="${escapeHtml(tracking.searchConsoleToken.trim())}" />`
      );
    }
    if (tracking.ga4MeasurementId && /^G-[A-Z0-9]+$/i.test(tracking.ga4MeasurementId.trim())) {
      const id = tracking.ga4MeasurementId.trim();
      parts.push(
        `  <script async src="https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}"></script>`,
        `  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${escapeHtml(id)}',{anonymize_ip:true});</script>`
      );
    }
  }

  const pubId = (options.adsensePublisherId || tracking?.adsensePublisherId || '').trim();
  if (options.includeAdSenseSlots) {
    if (isValidAdSensePublisherId(pubId)) {
      parts.push(
        `  <meta name="google-adsense-account" content="${escapeHtml(pubId)}" />`,
        `  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(pubId)}" crossorigin="anonymous"></script>`
      );
    } else {
      parts.push(
        `  <!-- Google AdSense: Replace ca-pub-0000000000000000 and uncomment before review -->`,
        `  <!-- <meta name="google-adsense-account" content="ca-pub-0000000000000000" /> -->`,
        `  <!-- <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-0000000000000000" crossorigin="anonymous"></script> -->`
      );
    }
  }
  return parts.length > 0 ? '\n' + parts.join('\n') : '';
}

function buildAdSlotMarkup(
  options: TemplateExportOptions,
  tracking?: TrackingConfig
): string {
  if (!options.includeAdSenseSlots) return '';
  const pubId = (options.adsensePublisherId || tracking?.adsensePublisherId || '').trim();
  const hasPub = isValidAdSensePublisherId(pubId);
  return `<aside class="ad-slot" aria-label="Advertisement">
      <span class="ad-slot-label">Advertisement</span>
      ${
        hasPub
          ? `<ins class="adsbygoogle" style="display:block;width:100%" data-ad-client="${escapeHtml(pubId)}" data-ad-format="auto" data-full-width-responsive="true"></ins>
      <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>`
          : `<span style="font-size:0.78rem;color:var(--text-secondary)">AdSense Responsive Slot · Paste your ca-pub-* &amp; Slot ID or enable Auto Ads</span>`
      }
    </aside>`;
}

function buildHeaderMarkup(options: TemplateExportOptions, isArticlePage = false): string {
  const brandHref = isArticlePage ? 'index.html' : '#feed';
  const navFeedHref = isArticlePage ? 'index.html' : '#feed';
  const navNewsletterHref = isArticlePage ? 'index.html#newsletter-section' : '#newsletter-section';

  return `<div id="reading-progress-bar" class="reading-progress" aria-hidden="true"></div>
<header class="site-header">
  <div class="container header-inner">
    <a href="${brandHref}" data-nav-view="feed" class="brand-wordmark">${escapeHtml(options.ownerName)}</a>

    <nav class="desktop-nav" aria-label="Primary navigation">
      <a href="${navFeedHref}" data-nav-view="feed" class="${!isArticlePage ? 'active' : ''}">Essays</a>
      <a href="${isArticlePage ? 'article.html' : '#latest'}" data-nav-view="latest" class="${isArticlePage ? 'active' : ''}">Featured</a>
      <a href="${navNewsletterHref}" data-nav-view="newsletter">Dispatch</a>
      <a href="#site-footer">Colophon</a>
    </nav>

    <div class="header-actions">
      ${
        options.includeDarkModeToggle
          ? `<button type="button" id="theme-cycle-btn" class="icon-btn" aria-label="Switch reading color mode">
        <span id="theme-toggle-label">Theme</span>
      </button>`
          : ''
      }
      ${
        options.includeNewsletterForm
          ? `<a href="${navNewsletterHref}" data-nav-view="newsletter" class="primary-btn">Subscribe</a>`
          : ''
      }
      <button type="button" id="mobile-menu-btn" class="mobile-menu-toggle" aria-label="Toggle navigation menu" aria-expanded="false">☰</button>
    </div>
  </div>

  <div id="mobile-drawer" class="mobile-drawer">
    <div class="mobile-nav-list">
      <a href="${navFeedHref}" data-nav-view="feed" class="mobile-nav-btn ${!isArticlePage ? 'active' : ''}">Essays</a>
      <a href="${isArticlePage ? 'article.html' : '#latest'}" data-nav-view="latest" class="mobile-nav-btn ${isArticlePage ? 'active' : ''}">Featured Essay</a>
      <a href="${navNewsletterHref}" data-nav-view="newsletter" class="mobile-nav-btn">The Sunday Dispatch</a>
    </div>
    ${
      options.includeDarkModeToggle
        ? `<div class="mobile-theme-row" role="group" aria-label="Color mode">
      <button type="button" class="theme-chip" data-theme-choice="light">Light</button>
      <button type="button" class="theme-chip" data-theme-choice="sepia">Sepia</button>
      <button type="button" class="theme-chip" data-theme-choice="dark">Dark</button>
      <button type="button" class="theme-chip" data-theme-choice="oled">OLED</button>
    </div>`
        : ''
    }
  </div>
</header>`;
}

function buildDispatchSectionMarkup(options: TemplateExportOptions): string {
  if (!options.includeNewsletterForm && !options.includeSocialLinks) return '';

  return `<section id="newsletter-section" class="dispatch-card">
  <div>
    <span class="meta-category">The Sunday Dispatch · ${escapeHtml(options.ownerName)}</span>
    <h2 style="font-family:var(--font-serif);font-size:1.8rem;margin:10px 0 8px">One thoughtful essay. Zero clutter.</h2>
    <p style="margin:0;color:var(--text-secondary);font-size:0.92rem">
      Quiet reflections on software craft, enduring prose, and independent publishing sent directly to readers.
    </p>
    ${
      options.includeSocialLinks
        ? `<div class="social-row" aria-label="Social media channels">
      <a href="#newsletter-section" class="social-link">X / Twitter</a>
      <a href="#newsletter-section" class="social-link">GitHub</a>
      <a href="#newsletter-section" class="social-link">YouTube</a>
      <a href="#newsletter-section" class="social-link">LinkedIn</a>
      <a href="rss.xml" class="social-link">RSS Feed</a>
    </div>`
        : ''
    }
  </div>
  ${
    options.includeNewsletterForm
      ? `<form id="newsletter-form" class="dispatch-form">
    <strong style="font-size:0.85rem">Subscribe to ${escapeHtml(options.blogTitle)}</strong>
    <div class="input-row">
      <input type="email" required placeholder="reader@domain.com" aria-label="Email address" class="text-input" />
      <button type="submit" class="primary-btn">Subscribe</button>
    </div>
    <span id="newsletter-status" style="font-size:0.75rem;color:var(--text-muted)">Free · Unsubscribe anytime</span>
  </form>`
      : ''
  }
</section>`;
}

function buildFooterMarkup(options: TemplateExportOptions, multiFile = false): string {
  const privacyLink = multiFile
    ? `<a href="./privacy.html" style="text-decoration:underline;text-underline-offset:4px">Privacy &amp; Ad Disclosure</a> · `
    : '';
  return `<footer id="site-footer" class="site-footer">
  <div class="container footer-bottom">
    <span>© 2026 ${escapeHtml(options.ownerName)} · ${escapeHtml(options.blogTitle)}. Set in Newsreader &amp; Plus Jakarta Sans.</span>
    <span>${privacyLink}68ch Optimal Measure · Static HTML5 Theme</span>
  </div>
</footer>`;
}

function getEffectiveArticles(options: TemplateExportOptions, articles: Article[]): Article[] {
  return options.includeSampleArticles
    ? articles
    : [getStarterPlaceholderArticle(options.ownerName)];
}

export function generateSingleFileHtml(
  options: TemplateExportOptions,
  articles: Article[],
  tracking?: TrackingConfig
): string {
  const effectiveArticles = getEffectiveArticles(options, articles);
  const css = generateStylesCss(options);
  const js = generateThemeJs(options, effectiveArticles, 'single-file');
  const trackingHead = buildTrackingHeadSnippet(options, tracking);
  const cleanSiteUrl = (options.siteUrl || 'https://kallos.journal').replace(/\/$/, '');

  const schemaLd = safeJsonForScript({
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: options.blogTitle,
    description: options.tagline,
    url: cleanSiteUrl,
    author: {
      '@type': 'Person',
      name: options.ownerName,
    },
    publisher: {
      '@type': 'Person',
      name: options.ownerName,
    },
  });

  return `<!doctype html>
<html lang="en" data-theme="${escapeHtml(options.colorMode)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(options.blogTitle)} — ${escapeHtml(options.ownerName)}</title>
  <meta name="description" content="${escapeHtml(options.tagline)}" />
  <meta name="author" content="${escapeHtml(options.ownerName)}" />
  <meta property="og:title" content="${escapeHtml(options.blogTitle)} — ${escapeHtml(options.ownerName)}" />
  <meta property="og:description" content="${escapeHtml(options.tagline)}" />
  <meta property="og:type" content="website" />${trackingHead}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script type="application/ld+json">${schemaLd}</script>
  <style>
${css}
  </style>
</head>
<body>
${buildHeaderMarkup(options, false)}

<main class="container">
  <section id="view-feed">
    <div class="masthead">
      <div>
        <span class="kicker">${escapeHtml(options.editionLabel)} · Published by ${escapeHtml(options.ownerName)}</span>
        <h1 class="masthead-title">${escapeHtml(options.blogTitle)}</h1>
        <p class="masthead-deck">${escapeHtml(options.tagline)}</p>
      </div>
    </div>

    <div class="filter-bar">
      <div class="filter-tabs" role="tablist" aria-label="Topic filters">
        <button type="button" class="filter-tab active" data-category-filter="all">All Publications</button>
        <button type="button" class="filter-tab" data-category-filter="Essays">Essays</button>
        <button type="button" class="filter-tab" data-category-filter="Engineering">Engineering</button>
        <button type="button" class="filter-tab" data-category-filter="Design">Design</button>
        <button type="button" class="filter-tab" data-category-filter="Philosophy">Philosophy</button>
      </div>
    </div>

    <div id="feed-articles-root"></div>
    ${buildAdSlotMarkup(options, tracking)}
    ${buildDispatchSectionMarkup(options)}
  </section>

  <section id="view-article" class="hidden">
    <div id="article-reader-root"></div>
  </section>
</main>

${buildFooterMarkup(options, false)}

<script>
${js}
</script>
</body>
</html>
`;
}

export function generateMultiFilePackage(
  options: TemplateExportOptions,
  articles: Article[],
  tracking?: TrackingConfig
): Record<string, string> {
  const effectiveArticles = getEffectiveArticles(options, articles);
  const cleanSiteUrl = (options.siteUrl || 'https://kallos.journal').replace(/\/$/, '');
  const trackingHead = buildTrackingHeadSnippet(options, tracking);

  const headFonts = `  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(options.blogTitle)} RSS" href="./rss.xml" />
  <link rel="stylesheet" href="./styles.css" />`;

  const indexHtml = `<!doctype html>
<html lang="en" data-theme="${escapeHtml(options.colorMode)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(options.blogTitle)} — ${escapeHtml(options.ownerName)}</title>
  <meta name="description" content="${escapeHtml(options.tagline)}" />
  <meta name="author" content="${escapeHtml(options.ownerName)}" />
  <meta property="og:title" content="${escapeHtml(options.blogTitle)} — ${escapeHtml(options.ownerName)}" />
  <meta property="og:description" content="${escapeHtml(options.tagline)}" />
  <meta property="og:type" content="website" />${trackingHead}
${headFonts}
</head>
<body>
${buildHeaderMarkup(options, false)}

<main class="container">
  <section id="view-feed">
    <div class="masthead">
      <div>
        <span class="kicker">${escapeHtml(options.editionLabel)} · Published by ${escapeHtml(options.ownerName)}</span>
        <h1 class="masthead-title">${escapeHtml(options.blogTitle)}</h1>
        <p class="masthead-deck">${escapeHtml(options.tagline)}</p>
      </div>
    </div>

    <div class="filter-bar">
      <div class="filter-tabs" role="tablist" aria-label="Topic filters">
        <button type="button" class="filter-tab active" data-category-filter="all">All Publications</button>
        <button type="button" class="filter-tab" data-category-filter="Essays">Essays</button>
        <button type="button" class="filter-tab" data-category-filter="Engineering">Engineering</button>
        <button type="button" class="filter-tab" data-category-filter="Design">Design</button>
        <button type="button" class="filter-tab" data-category-filter="Philosophy">Philosophy</button>
      </div>
    </div>

    <div id="feed-articles-root"></div>
    ${buildAdSlotMarkup(options, tracking)}
    ${buildDispatchSectionMarkup(options)}
  </section>
</main>

${buildFooterMarkup(options, true)}
<script src="./theme.js" defer></script>
</body>
</html>
`;

  const articleHtml = `<!doctype html>
<html lang="en" data-theme="${escapeHtml(options.colorMode)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Essay — ${escapeHtml(options.blogTitle)}</title>
  <meta name="description" content="${escapeHtml(options.tagline)}" />
  <meta name="author" content="${escapeHtml(options.ownerName)}" />${trackingHead}
${headFonts}
</head>
<body>
${buildHeaderMarkup(options, true)}

<main class="container">
  <section id="view-article">
    <div id="article-reader-root"></div>
    ${buildAdSlotMarkup(options, tracking)}
  </section>
</main>

${buildFooterMarkup(options, true)}
<script src="./theme.js" defer></script>
</body>
</html>
`;

  const privacyHtml = `<!doctype html>
<html lang="en" data-theme="${escapeHtml(options.colorMode)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Privacy Policy &amp; Terms — ${escapeHtml(options.blogTitle)}</title>
  <meta name="description" content="Privacy Policy, Google AdSense cookie disclosure, Terms of Use, and Publisher Contact for ${escapeHtml(options.ownerName)}." />
${headFonts}
</head>
<body>
${buildHeaderMarkup(options, true)}

<main class="container">
  <article class="article-shell">
    <header class="article-header">
      <span class="meta-category">Legal &amp; AdSense Disclosure</span>
      <h1 class="article-title">Privacy Policy, Cookies &amp; Terms</h1>
      <p class="article-subtitle">Published by ${escapeHtml(options.ownerName)} · ${escapeHtml(options.blogTitle)}</p>
    </header>
    <div class="article-prose" style="margin:0 auto;">
      <h2>1. Advertising &amp; Google AdSense Cookies</h2>
      <p>Third-party vendors, including Google, use cookies to serve advertisements based on a reader's prior visits to this website or other websites. Google's use of advertising cookies enables it and its partners to serve ads based on your visit to this publication and/or other sites across the internet.</p>
      <p>You may opt out of personalized advertising by visiting Google Ads Settings (adssettings.google.com) or www.aboutads.info/choices.</p>
      <h2>2. Reader Preferences &amp; Newsletter</h2>
      <p>Theme preferences (Light, Sepia, Dark, OLED) are stored locally in your browser. Email addresses submitted to the newsletter are used exclusively to deliver new essays.</p>
      <h2>3. Publisher Contact &amp; Ownership</h2>
      <p>All content is owned and published by ${escapeHtml(options.ownerName)}. For questions regarding privacy, copyright, or advertising, contact <a href="mailto:johnsonglen482@gmail.com" style="text-decoration:underline">johnsonglen482@gmail.com</a>.</p>
    </div>
  </article>
</main>

${buildFooterMarkup(options, true)}
<script src="./theme.js" defer></script>
</body>
</html>
`;

  const stylesCss = generateStylesCss(options);
  const themeJs = generateThemeJs(options, effectiveArticles, 'multi-file');

  const sitemapUrls = effectiveArticles
    .map(
      (a) => `  <url>
    <loc>${escapeXml(cleanSiteUrl)}/article.html?slug=${encodeURIComponent(sanitizeSlug(a.slug))}</loc>
    <lastmod>2026-12-01</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${a.featuredTier === 'lead' ? '1.0' : '0.8'}</priority>
  </url>`
    )
    .join('\n');

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeXml(cleanSiteUrl)}/</loc>
    <lastmod>2026-12-01</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${escapeXml(cleanSiteUrl)}/privacy.html</loc>
    <lastmod>2026-12-01</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.5</priority>
  </url>
${sitemapUrls}
</urlset>
`;

  const robotsTxt = `User-agent: *\nAllow: /\n\nUser-agent: Mediapartners-Google\nAllow: /\n\nUser-agent: AdsBot-Google\nAllow: /\n\nSitemap: ${cleanSiteUrl}/sitemap.xml\n`;
  const adsTxt = buildAdsTxtContent(options.adsensePublisherId || tracking?.adsensePublisherId);

  const rssItems = effectiveArticles
    .map(
      (a) => `    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(cleanSiteUrl)}/article.html?slug=${encodeURIComponent(sanitizeSlug(a.slug))}</link>
      <guid>${escapeXml(cleanSiteUrl)}/article.html?slug=${encodeURIComponent(sanitizeSlug(a.slug))}</guid>
      <author>${escapeXml(options.ownerName)}</author>
      <category>${escapeXml(a.category)}</category>
      <description>${escapeXml(a.excerpt)}</description>
    </item>`
    )
    .join('\n');

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(options.blogTitle)} — ${escapeXml(options.ownerName)}</title>
    <link>${escapeXml(cleanSiteUrl)}/</link>
    <description>${escapeXml(options.tagline)}</description>
    <language>en-us</language>
    <copyright>Copyright 2026 ${escapeXml(options.ownerName)}</copyright>
${rssItems}
  </channel>
</rss>
`;

  const readmeMd = `# ${options.blogTitle} — AdSense-Ready HTML Blog Template

Owned & designed for **${options.ownerName}**.

## Included Files
- \`index.html\` — Editorial home feed with 3-tier story hierarchy, responsive AdSense slot, topic filters, and Sunday Dispatch newsletter block.
- \`article.html\` — Long-form article reader featuring 68ch optimal reading measure, table of contents, pull quotes, code blocks, Video Mode narration, and zero-CLS AdSense slot.
- \`privacy.html\` — Standalone Google AdSense-compliant Privacy Policy, DART cookie disclosure, Terms, and Publisher Contact page.
- \`ads.txt\` — IAB Authorized Digital Sellers file ready for your domain root.
- \`styles.css\` — Calibrated CSS variables for **Alabaster Light**, **Archival Sepia**, **Velvet Charcoal Dark**, and **True OLED Black**.
- \`theme.js\` — Zero-dependency vanilla JavaScript powering theme switching, mobile navigation drawer, reading progress bar, filtering, and article routing.
- \`sitemap.xml\`, \`robots.txt\`, \`rss.xml\` — Search Console, AdsBot-Google, and RSS syndication starter files.

## Quick Start & AdSense Setup
1. Upload all files to Netlify, Vercel, GitHub Pages, Cloudflare Pages, or any static web server.
2. Add your Google AdSense Publisher ID (\`ca-pub-...\`) in \`ads.txt\` and the \`<head>\` tags of \`index.html\` and \`article.html\`.
3. Edit articles in the \`ARTICLES\` array near the top of \`theme.js\` (or replace the inline SVG plates with \`<img>\` tags pointing to your own \`./assets/\` folder).
`;

  return {
    'index.html': indexHtml,
    'article.html': articleHtml,
    'privacy.html': privacyHtml,
    'styles.css': stylesCss,
    'theme.js': themeJs,
    'ads.txt': adsTxt,
    'sitemap.xml': sitemapXml,
    'robots.txt': robotsTxt,
    'rss.xml': rssXml,
    'README.md': readmeMd,
  };
}

export function generateDraftPostHtml(
  draft: {
    title: string;
    subtitle: string;
    category: string;
    content: string;
    ownerName?: string;
  },
  themeConfig: ThemeConfig
): string {
  const ownerName = draft.ownerName || 'Glen-Clayton Johnson';
  const title = draft.title.trim() || 'Untitled Essay';
  const subtitle = draft.subtitle.trim();
  const slug = sanitizeSlug(title);
  const words = (title + ' ' + subtitle + ' ' + draft.content)
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter(Boolean).length;
  const readTime = `${Math.max(1, Math.ceil(words / 200))} min read`;

  const options: TemplateExportOptions = {
    blogTitle: 'Kallos Journal',
    ownerName,
    tagline: subtitle || title,
    editionLabel: 'Standalone Post Edition',
    siteUrl: 'https://kallos.journal',
    includeSampleArticles: false,
    includeDarkModeToggle: true,
    includeNewsletterForm: false,
    includeSocialLinks: true,
    includeVideoMode: false,
    includeTrackingTags: false,
    includeAdSenseSlots: false,
    useDropCaps: themeConfig.dropCaps,
    colorMode: themeConfig.colorMode,
    bodyFont: themeConfig.bodyFont,
    fontSize: themeConfig.fontSize,
    columnWidth: themeConfig.columnWidth,
    lineHeight: themeConfig.lineHeight,
  };

  const blocks = draft.content.split('\n\n').map((b) => b.trim()).filter(Boolean);
  let bodyHtml = '';
  let paragraphCount = 0;

  blocks.forEach((block) => {
    if (block.startsWith('>')) {
      const q = block.replace(/^>\s*/, '').replace(/^"|"$/g, '');
      bodyHtml += `\n      <div class="pull-quote"><blockquote>“${escapeHtml(q)}”</blockquote></div>`;
    } else if (block.startsWith('```')) {
      const lines = block.split('\n');
      const lang = lines[0].replace(/^```/, '').trim() || 'text';
      const code = lines.slice(1, lines[lines.length - 1] === '```' ? -1 : undefined).join('\n');
      bodyHtml += `\n      <div class="code-block"><div class="code-header"><span>${escapeHtml(lang)}</span><span>snippet</span></div><pre><code>${escapeHtml(code)}</code></pre></div>`;
    } else if (block.startsWith('## ')) {
      bodyHtml += `\n      <h2>${escapeHtml(block.replace(/^##\s+/, ''))}</h2>`;
    } else {
      paragraphCount += 1;
      const cls = paragraphCount === 1 ? ' class="lead-paragraph"' : '';
      bodyHtml += `\n      <p${cls}>${escapeHtml(block)}</p>`;
    }
  });

  const css = generateStylesCss(options);

  return `<!doctype html>
<html lang="en" data-theme="${escapeHtml(themeConfig.colorMode)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — ${escapeHtml(ownerName)}</title>
  <meta name="description" content="${escapeHtml(subtitle || title)}" />
  <meta name="author" content="${escapeHtml(ownerName)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
${css}
  </style>
</head>
<body>
<div id="reading-progress-bar" class="reading-progress" aria-hidden="true"></div>
<header class="site-header">
  <div class="container header-inner">
    <span class="brand-wordmark">${escapeHtml(ownerName)}</span>
    <div class="header-actions">
      <button type="button" id="post-theme-btn" class="icon-btn">Switch Theme</button>
    </div>
  </div>
</header>

<main class="container">
  <article class="article-shell" data-slug="${escapeHtml(slug)}">
    <header class="article-header">
      <div class="meta-line">
        <span class="meta-category">${escapeHtml(draft.category || 'Essays')}</span>
        <span>·</span>
        <strong>${escapeHtml(readTime)}</strong>
        <span>·</span>
        <span>${words.toLocaleString()} words</span>
      </div>
      <h1 class="article-title">${escapeHtml(title)}</h1>
      ${subtitle ? `<p class="article-subtitle">${escapeHtml(subtitle)}</p>` : ''}
      <div class="meta-line">
        <span>By ${escapeHtml(ownerName)}</span>
      </div>
    </header>
    <div class="article-prose" style="margin: 0 auto;">${bodyHtml}
      <div class="author-bio-card">
        <span class="section-label">Published by</span>
        <strong style="font-family:var(--font-serif);font-size:1.15rem">${escapeHtml(ownerName)}</strong>
      </div>
    </div>
  </article>
</main>

${buildFooterMarkup(options)}

<script>
(function(){
  var themes=["light","sepia","dark","oled"];
  var btn=document.getElementById("post-theme-btn");
  if(btn){
    btn.addEventListener("click",function(){
      var cur=document.documentElement.getAttribute("data-theme")||"light";
      var next=themes[(themes.indexOf(cur)+1)%themes.length];
      document.documentElement.setAttribute("data-theme",next);
    });
  }
  window.addEventListener("scroll",function(){
    var bar=document.getElementById("reading-progress-bar");
    if(!bar)return;
    var h=document.documentElement.scrollHeight-window.innerHeight;
    bar.style.width=(h>0?Math.min(100,(window.scrollY/h)*100):0).toFixed(1)+"%";
  },{passive:true});
})();
</script>
</body>
</html>
`;
}

export function triggerTextDownload(filename: string, content: string, mimeType = 'text/html;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
