import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { ARTICLES } from './src/data/articles';
import { generateSingleFileHtml } from './src/utils/htmlTemplateGenerator';
import { buildAdsTxtContent, isValidAdSensePublisherId } from './src/utils/adsenseAudit';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  // Dynamic XML Sitemap for Google Search Console (including Video sitemap tags)
  app.get('/sitemap.xml', (req, res) => {
    const baseUrl =
      process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
        ? process.env.APP_URL.replace(/\/$/, '')
        : `${req.protocol}://${req.get('host')}`;

    const urls = ARTICLES.map((article) => {
      const safeTitle = article.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const safeDesc = article.excerpt.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const thumbUrl = article.coverImage ? `${baseUrl}${article.coverImage}` : '';

      return `  <url>
    <loc>${baseUrl}/?article=${encodeURIComponent(article.slug)}</loc>
    <lastmod>2026-12-01</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${article.featuredTier === 'lead' ? '1.0' : '0.8'}</priority>${
      thumbUrl
        ? `
    <video:video>
      <video:thumbnail_loc>${thumbUrl}</video:thumbnail_loc>
      <video:title>${safeTitle} (Video Mode)</video:title>
      <video:description>${safeDesc}</video:description>
      <video:player_loc>${baseUrl}/?article=${encodeURIComponent(article.slug)}&amp;mode=video</video:player_loc>
    </video:video>`
        : ''
    }
  </url>`;
    }).join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>2026-12-01</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
${urls}
</urlset>`;

    res.type('application/xml').send(xml);
  });

  let configuredAdSensePublisherId = process.env.ADSENSE_PUBLISHER_ID || '';

  // Dynamic robots.txt for Search Console & AdSense crawlers
  app.get('/robots.txt', (req, res) => {
    const baseUrl =
      process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
        ? process.env.APP_URL.replace(/\/$/, '')
        : `${req.protocol}://${req.get('host')}`;

    res
      .type('text/plain')
      .send(
        `User-agent: *\nAllow: /\n\nUser-agent: Mediapartners-Google\nAllow: /\n\nUser-agent: AdsBot-Google\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml\n`
      );
  });

  // Google AdSense Authorized Digital Sellers (/ads.txt)
  app.get('/ads.txt', (req, res) => {
    const queryPub = typeof req.query.pub === 'string' ? req.query.pub.trim() : '';
    const activePub = isValidAdSensePublisherId(queryPub)
      ? queryPub
      : configuredAdSensePublisherId;
    res.type('text/plain').send(buildAdsTxtContent(activePub));
  });

  // Persist AdSense publisher ID in server runtime for /ads.txt
  app.post('/api/adsense/config', (req, res) => {
    const { publisherId } = req.body ?? {};
    const clean = typeof publisherId === 'string' ? publisherId.trim() : '';
    if (clean && !isValidAdSensePublisherId(clean)) {
      return res.status(400).json({
        error: 'Publisher ID must match ca-pub-XXXXXXXXXXXXXXXX (10–20 digits).',
      });
    }
    configuredAdSensePublisherId = clean;
    res.json({
      ok: true,
      publisherId: configuredAdSensePublisherId,
      adsTxt: buildAdsTxtContent(configuredAdSensePublisherId),
    });
  });

  // Dynamic RSS 2.0 feed for Glen-Clayton Johnson's essays
  app.get('/rss.xml', (req, res) => {
    const baseUrl =
      process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
        ? process.env.APP_URL.replace(/\/$/, '')
        : `${req.protocol}://${req.get('host')}`;

    const escapeXml = (str: string) =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

    const items = ARTICLES.map((article) => {
      const link = `${baseUrl}/?article=${encodeURIComponent(article.slug)}`;
      return `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <author>Glen-Clayton Johnson</author>
      <category>${escapeXml(article.category)}</category>
      <description>${escapeXml(article.excerpt)}</description>
      <pubDate>${new Date(article.date).toUTCString()}</pubDate>
    </item>`;
    }).join('\n');

    const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Glen-Clayton Johnson — Kallos Journal</title>
    <link>${baseUrl}/</link>
    <description>Minimalist editorial essays on typography, software craft, digital minimalism, and Video Mode stories by Glen-Clayton Johnson.</description>
    <language>en-us</language>
    <copyright>Copyright 2026 Glen-Clayton Johnson</copyright>
    <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

    res.type('application/rss+xml').send(rss);
  });

  // Direct standalone HTML blog template download endpoint
  app.get('/api/template/download.html', (req, res) => {
    const baseUrl =
      process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
        ? process.env.APP_URL.replace(/\/$/, '')
        : `${req.protocol}://${req.get('host')}`;

    const html = generateSingleFileHtml(
      {
        blogTitle: 'Kallos Journal',
        ownerName: 'Glen-Clayton Johnson',
        tagline:
          'Essays on software as literature, digital minimalism, architectural typography, and resisting algorithmic agitation.',
        editionLabel: 'Vol. IV · Issue 28 · Autumn 2026',
        siteUrl: baseUrl,
        includeSampleArticles: true,
        includeDarkModeToggle: true,
        includeNewsletterForm: true,
        includeSocialLinks: true,
        includeVideoMode: true,
        includeTrackingTags: false,
        includeAdSenseSlots: true,
        adsensePublisherId: configuredAdSensePublisherId,
        useDropCaps: true,
        colorMode: 'light',
        bodyFont: 'serif',
        fontSize: 'base',
        columnWidth: 'default',
        lineHeight: 'relaxed',
      },
      ARTICLES
    );

    res.setHeader('Content-Disposition', 'attachment; filename="kallos-blog-template.html"');
    res.type('text/html').send(html);
  });

  // Newsletter subscription persistence endpoint
  const newsletterSubscribers = new Map<
    string,
    { email: string; cadence: string; topics: string[]; subscribedAt: string }
  >();

  app.post('/api/newsletter/subscribe', (req, res) => {
    const { email, cadence, topics } = req.body ?? {};
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const record = {
      email: cleanEmail,
      cadence: cadence === 'per-post' || cadence === 'monthly' ? cadence : 'weekly',
      topics: Array.isArray(topics) && topics.length > 0 ? topics.slice(0, 6).map(String) : ['All Essays'],
      subscribedAt: new Date().toISOString(),
    };

    newsletterSubscribers.set(cleanEmail, record);
    res.json({ ok: true, subscription: record });
  });

  // Streaming Gemini AI Assistant endpoint for reader & editorial assistance
  app.post('/api/gemini/assistant', async (req, res) => {
    const { messages, context, useWebSearch } = req.body ?? {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Please enter a message for the Gemini assistant.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Please check or add your API key in Settings > Secrets to use the Gemini assistant.',
      });
    }

    // Set up Server-Sent Events stream
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const catalogSummary = ARTICLES.map((a) => {
        const headings = a.content
          .map((s) => s.heading)
          .filter(Boolean)
          .join('; ');
        const bodyPreview = a.content
          .flatMap((s) => s.paragraphs)
          .slice(0, 3)
          .join(' ')
          .slice(0, 500);
        return `- Title: "${a.title}" (slug: ${a.slug}, category: ${a.category}, date: ${a.date})\n  Subtitle: ${a.subtitle}\n  Excerpt: ${a.excerpt}\n  Sections: ${headings || 'Single essay'}\n  Preview: ${bodyPreview}`;
      }).join('\n');

      const activeArticleInfo = context?.activeArticleSlug
        ? ARTICLES.find((a) => a.slug === context.activeArticleSlug)
        : null;

      const activeArticleFullText = activeArticleInfo
        ? `\n\nCURRENTLY OPEN ESSAY FULL TEXT:\nTitle: ${activeArticleInfo.title}\nSubtitle: ${activeArticleInfo.subtitle}\n${activeArticleInfo.content
            .map((s) => `${s.heading ? `## ${s.heading}\n` : ''}${s.paragraphs.join('\n\n')}`)
            .join('\n\n')}`
        : '';

      const systemInstruction = `You are the Gemini AI Editorial & Reading Assistant for Glen-Clayton Johnson's personal blog and publication, Kallos Journal.
Owner & Author: Glen-Clayton Johnson.
Platform capabilities:
- Essays & Archive: Minimalist high-readability reading experience with Light, Sepia Paper, Velvet Charcoal Dark, and OLED Black themes.
- Video Mode: Converts any written essay into a paced documentary video player with synchronized chapters, spoken narration, and closed captions.
- Search & Competitive Studio: Search Console audit, VideoObject JSON-LD schema generator, GSC/GA4 CSV analyzer, and live Google Search SERP benchmarking.
- Live Writer: Markdown writing & preview environment supporting instant Video Mode preview.
- Newsletter: The Sunday Dispatch (weekly, per-post, or monthly) plus RSS feed (/rss.xml).

Published Essays by Glen-Clayton Johnson:
${catalogSummary}

Current Visitor Context:
- Active view: ${context?.activeTab || 'feed'}
- Reading mode: ${context?.articleMode || 'read'}
- Active essay: ${context?.activeArticleTitle || 'None (browsing site)'}${activeArticleFullText}

Guidelines:
- Be concise, warm, articulate, and genuinely helpful to both readers and Glen-Clayton Johnson when drafting, editing, summarizing, researching, or navigating the blog.
- When recommending an essay from the blog, mention its exact title so the reader can open it directly.
- Keep responses focused and scannable with short paragraphs or clean lists.`;

      const contents = messages
        .filter(
          (m: unknown): m is { role: string; text: string } =>
            Boolean(m && typeof m === 'object' && 'text' in m && typeof (m as { text: unknown }).text === 'string')
        )
        .slice(-16)
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.text }],
        }));

      const executeStream = async () =>
        ai.models.generateContentStream({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            ...(useWebSearch ? { tools: [{ googleSearch: {} }] } : {}),
          },
        });

      let stream;
      const maxAttempts = 3;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          stream = await executeStream();
          break;
        } catch (attemptErr: unknown) {
          const msg = attemptErr instanceof Error ? attemptErr.message : String(attemptErr);
          const isTransient = /503|UNAVAILABLE|high demand|ECONNRESET|ETIMEDOUT/i.test(msg);
          if (!isTransient || attempt === maxAttempts) {
            throw attemptErr;
          }
          await new Promise((r) => setTimeout(r, attempt * 750));
        }
      }

      if (!stream) {
        throw new Error('Unable to establish Gemini response stream.');
      }

      const collectedSources: Array<{ uri: string; title: string }> = [];

      for await (const chunk of stream) {
        if (chunk.text) {
          sendEvent({ type: 'delta', text: chunk.text });
        }
        const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (chunks) {
          for (const gc of chunks) {
            if (gc.web?.uri) {
              collectedSources.push({
                uri: gc.web.uri,
                title: gc.web.title || gc.web.uri,
              });
            }
          }
        }
      }

      const uniqueSources = Array.from(
        new Map(collectedSources.map((s) => [s.uri, s])).values()
      );

      sendEvent({ type: 'done', sources: uniqueSources });
      res.end();
    } catch (err: unknown) {
      const rawMessage = err instanceof Error ? err.message : 'Unable to reach Gemini assistant.';
      let friendly = rawMessage;
      if (/403|PERMISSION_DENIED|API_KEY_INVALID|400/i.test(rawMessage)) {
        friendly =
          'Your Gemini API key could not be verified. Please check or select a valid key in the Settings > Secrets panel.';
      } else if (/429|RESOURCE_EXHAUSTED/i.test(rawMessage)) {
        friendly =
          'Rate limit reached on the Gemini API key. Please wait a moment or check your quota in Settings > Secrets.';
      } else if (/503|UNAVAILABLE|high demand/i.test(rawMessage)) {
        friendly =
          'The Gemini model is experiencing temporary high demand right now. Please try sending your message again in a few seconds.';
      } else if (rawMessage.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(rawMessage);
          friendly = parsed?.error?.message || friendly;
        } catch {
          // keep rawMessage
        }
      }
      sendEvent({ type: 'error', error: friendly });
      res.end();
    }
  });

  // Live Google Search Grounded Competitive Analysis for Search Console & GA4
  app.post('/api/seo/competitive-audit', async (req, res) => {
    const { targetQuery, articleTitle, articleExcerpt, articleWordCount, competitorUrl } = req.body ?? {};

    if (!targetQuery || typeof targetQuery !== 'string') {
      return res.status(400).json({ error: 'Please provide a target search query or topic.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Open Settings > Secrets in AI Studio to attach your Gemini API key for live Google Search competitive analysis.',
      });
    }

    try {
      const prompt = `You are a senior Search Console, Google Analytics 4 (GA4), and Editorial SEO strategist.
Perform a real competitive SERP analysis using Google Search for the target query: "${targetQuery}".
${competitorUrl ? `Also inspect and benchmark against this competitor URL if accessible: ${competitorUrl}` : ''}

Here is our current blog post being benchmarked:
- Title: ${articleTitle || 'Untitled Essay'}
- Meta Description / Excerpt: ${articleExcerpt || 'None provided'}
- Current Word Count: ${articleWordCount || 0} words
- Format Support: Long-form Editorial Essay + Video Essay Mode (synchronized chapters, transcript, VideoObject schema)

Provide a crisp, structured, actionable competitive report with these exact sections:
1. **Live SERP Landscape**: Who is ranking right now for "${targetQuery}" and what editorial angles or formats (text, video, guides) dominate page 1.
2. **Search Console Keyword & Query Gaps**: 5 high-intent long-tail queries or People-Also-Ask questions competitors capture that this essay should address for higher impressions and CTR.
3. **Title & Meta CTR Optimization**: 2 concrete title tag rewrites (30–60 chars) and 1 meta description (120–155 chars) engineered to win clicks against current SERP competitors.
4. **Video Mode & Rich Snippet Advantage**: How leveraging our blog's Video Mode (VideoObject JSON-LD, chapter timestamps, video sitemap) creates SERP differentiation against text-only competitors.
5. **GA4 Engagement & Retention Benchmarks**: Concrete structural changes (scroll hooks, chapter pacing, internal links) to raise GA4 average engagement time and lower bounce rate relative to top-ranking pages.

Keep the prose concise, factual, and grounded strictly in the search results you retrieve.`;

      const tools: Array<Record<string, unknown>> = [{ googleSearch: {} }];
      if (competitorUrl && typeof competitorUrl === 'string' && competitorUrl.trim().startsWith('http')) {
        tools.push({ urlContext: {} });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const sources = groundingChunks
        .map((chunk) => chunk.web)
        .filter((web): web is { uri: string; title?: string } => Boolean(web?.uri))
        .map((web) => ({
          uri: web.uri,
          title: web.title || web.uri,
        }));

      // Deduplicate sources by URI
      const uniqueSources = Array.from(new Map(sources.map((s) => [s.uri, s])).values());

      res.json({
        analysis: response.text || 'No analysis generated.',
        sources: uniqueSources,
        searchQueries: response.candidates?.[0]?.groundingMetadata?.webSearchQueries ?? [],
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to run Google Search competitive audit.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kallos server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
