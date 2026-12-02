import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Globe,
  BarChart3,
  Settings,
  ExternalLink,
  Copy,
  Check,
  Upload,
  FileCode,
  Sparkles,
  AlertCircle,
  Loader2,
  Film,
  ArrowUpDown,
  DollarSign,
  ShieldCheck,
} from 'lucide-react';
import {
  Article,
  SearchConsoleRow,
  AnalyticsPageRow,
  TrackingConfig,
} from '../types';
import {
  auditArticleSeo,
  buildArticleJsonLd,
  parseSearchConsoleCsv,
  parseGa4Csv,
} from '../utils/seoAudit';
import {
  auditAdSenseReadiness,
  buildAdsTxtContent,
  isValidAdSensePublisherId,
  isValidAdSlotId,
} from '../utils/adsenseAudit';

export type AnalyticsSubTab = 'competitive' | 'audit' | 'imports' | 'setup' | 'adsense';

interface SearchAnalyticsViewProps {
  articles: Article[];
  trackingConfig: TrackingConfig;
  onUpdateTrackingConfig: (config: TrackingConfig) => void;
  onOpenArticle: (article: Article, mode?: 'read' | 'video') => void;
  onOpenPrivacy?: () => void;
  initialSubTab?: AnalyticsSubTab;
}

type SubTab = AnalyticsSubTab;

export const SearchAnalyticsView: React.FC<SearchAnalyticsViewProps> = ({
  articles,
  trackingConfig,
  onUpdateTrackingConfig,
  onOpenArticle,
  onOpenPrivacy,
  initialSubTab = 'competitive',
}) => {
  const [subTab, setSubTab] = useState<SubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  // Competitive SERP Lab state
  const [selectedArticleId, setSelectedArticleId] = useState<string>(articles[0]?.id || '');
  const selectedArticle = useMemo(
    () => articles.find((a) => a.id === selectedArticleId) ?? articles[0],
    [articles, selectedArticleId]
  );
  const [targetQuery, setTargetQuery] = useState<string>(
    articles[0]?.focusKeyword || 'minimalist editorial web design typography'
  );
  const [competitorUrl, setCompetitorUrl] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<{
    analysis: string;
    sources: Array<{ uri: string; title: string }>;
    searchQueries: string[];
  } | null>(null);

  // On-Page SEO Audit & Schema state
  const audits = useMemo(() => articles.map(auditArticleSeo), [articles]);
  const [schemaArticleId, setSchemaArticleId] = useState<string>(articles[0]?.id || '');
  const [serpPreviewDevice, setSerpPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [copiedSchema, setCopiedSchema] = useState(false);

  // Real GSC & GA4 CSV Import state
  const [gscRows, setGscRows] = useState<SearchConsoleRow[]>([]);
  const [gaRows, setGaRows] = useState<AnalyticsPageRow[]>([]);
  const [csvFilter, setCsvFilter] = useState('');
  const [gscSortKey, setGscSortKey] = useState<'clicks' | 'impressions' | 'ctr' | 'position'>('impressions');
  const [gscSortDesc, setGscSortDesc] = useState(true);
  const [csvNotice, setCsvNotice] = useState<string | null>(null);

  // Setup draft form
  const [ga4Input, setGa4Input] = useState(trackingConfig.ga4MeasurementId);
  const [gscTokenInput, setGscTokenInput] = useState(trackingConfig.searchConsoleToken);
  const [siteUrlInput, setSiteUrlInput] = useState(trackingConfig.siteUrl);
  const [videoSchemaInput, setVideoSchemaInput] = useState(trackingConfig.enableVideoSchema);
  const [savedBanner, setSavedBanner] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  // AdSense state
  const [adsensePubInput, setAdsensePubInput] = useState(trackingConfig.adsensePublisherId || '');
  const [adsenseSlotFeedInput, setAdsenseSlotFeedInput] = useState(trackingConfig.adsenseSlotFeed || '');
  const [adsenseSlotArticleInput, setAdsenseSlotArticleInput] = useState(
    trackingConfig.adsenseSlotArticle || ''
  );
  const [adsenseAutoAdsInput, setAdsenseAutoAdsInput] = useState(
    trackingConfig.adsenseAutoAds ?? true
  );
  const [adsenseShowMarkersInput, setAdsenseShowMarkersInput] = useState(
    trackingConfig.adsenseShowSlotMarkers ?? false
  );
  const [adsenseSavedBanner, setAdsenseSavedBanner] = useState(false);
  const [adsenseError, setAdsenseError] = useState<string | null>(null);
  const [copiedAdsTxt, setCopiedAdsTxt] = useState(false);

  const handleSelectCompetitiveArticle = (id: string) => {
    setSelectedArticleId(id);
    const found = articles.find((a) => a.id === id);
    if (found) {
      setTargetQuery(found.focusKeyword || found.title);
    }
  };

  const handleRunCompetitiveAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetQuery.trim()) return;

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const auditInfo = selectedArticle ? auditArticleSeo(selectedArticle) : null;
      const response = await fetch('/api/seo/competitive-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetQuery: targetQuery.trim(),
          articleTitle: selectedArticle?.title,
          articleExcerpt: selectedArticle?.excerpt,
          articleWordCount: auditInfo?.wordCount ?? 0,
          competitorUrl: competitorUrl.trim() || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setAnalysisError(data.error || 'Unable to complete competitive analysis.');
      } else {
        setAnalysisResult(data);
      }
    } catch (err: unknown) {
      setAnalysisError(
        err instanceof Error ? err.message : 'Network error connecting to analysis endpoint.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGscFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const parsed = parseSearchConsoleCsv(text);
      if (parsed.length === 0) {
        setCsvNotice(
          'Could not detect Search Console columns. Ensure CSV includes Query/Page, Clicks, Impressions, CTR, and Position headers.'
        );
      } else {
        setGscRows(parsed);
        setCsvNotice(`Imported ${parsed.length} rows from ${file.name}.`);
      }
    };
    reader.readAsText(file);
  };

  const handleGa4FileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const parsed = parseGa4Csv(text);
      if (parsed.length === 0) {
        setCsvNotice(
          'Could not detect GA4 columns. Ensure CSV includes Page path and Views headers.'
        );
      } else {
        setGaRows(parsed);
        setCsvNotice(`Imported ${parsed.length} GA4 page rows from ${file.name}.`);
      }
    };
    reader.readAsText(file);
  };

  const downloadCsvTemplate = (kind: 'gsc' | 'ga4') => {
    const content =
      kind === 'gsc'
        ? 'Top queries,Clicks,Impressions,CTR,Position\n'
        : 'Page path and screen class,Views,Active users,Average engagement time per active user,Bounce rate\n';
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = kind === 'gsc' ? 'search-console-template.csv' : 'ga4-pages-template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const sortedGscRows = useMemo(() => {
    const filtered = gscRows.filter((row) =>
      row.item.toLowerCase().includes(csvFilter.toLowerCase())
    );
    return [...filtered].sort((a, b) => {
      const diff = a[gscSortKey] - b[gscSortKey];
      return gscSortDesc ? -diff : diff;
    });
  }, [gscRows, csvFilter, gscSortKey, gscSortDesc]);

  const gscSummary = useMemo(() => {
    if (gscRows.length === 0) return null;
    const totalClicks = gscRows.reduce((s, r) => s + r.clicks, 0);
    const totalImpressions = gscRows.reduce((s, r) => s + r.impressions, 0);
    const avgCtr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
    const avgPosition =
      gscRows.reduce((s, r) => s + r.position, 0) / gscRows.length;
    const strikingDistance = gscRows.filter(
      (r) => r.position >= 4 && r.position <= 15
    ).length;
    return { totalClicks, totalImpressions, avgCtr, avgPosition, strikingDistance };
  }, [gscRows]);

  const filteredGaRows = useMemo(
    () =>
      gaRows.filter((row) =>
        row.pagePath.toLowerCase().includes(csvFilter.toLowerCase())
      ),
    [gaRows, csvFilter]
  );

  const schemaArticle =
    articles.find((a) => a.id === schemaArticleId) ?? articles[0];
  const schemaAudit = useMemo(
    () => auditArticleSeo(schemaArticle),
    [schemaArticle]
  );
  const schemaJsonLd = useMemo(
    () => buildArticleJsonLd(schemaArticle, trackingConfig.siteUrl),
    [schemaArticle, trackingConfig.siteUrl]
  );

  const handleSaveTracking = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateTrackingConfig({
      ...trackingConfig,
      ga4MeasurementId: ga4Input.trim(),
      searchConsoleToken: gscTokenInput.trim(),
      siteUrl: siteUrlInput.trim() || window.location.origin,
      enableVideoSchema: videoSchemaInput,
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3500);
  };

  const adsenseReadiness = useMemo(
    () => auditAdSenseReadiness(articles, trackingConfig),
    [articles, trackingConfig]
  );

  const handleSaveAdSense = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPub = adsensePubInput.trim();
    const cleanFeedSlot = adsenseSlotFeedInput.trim();
    const cleanArticleSlot = adsenseSlotArticleInput.trim();
    setAdsenseError(null);

    if (cleanPub && !isValidAdSensePublisherId(cleanPub)) {
      setAdsenseError('Publisher ID must follow Google format: ca-pub-XXXXXXXXXXXXXXXX.');
      return;
    }
    if (cleanFeedSlot && !isValidAdSlotId(cleanFeedSlot)) {
      setAdsenseError('Feed Ad Slot ID should be a 6–20 digit number.');
      return;
    }
    if (cleanArticleSlot && !isValidAdSlotId(cleanArticleSlot)) {
      setAdsenseError('In-Article Ad Slot ID should be a 6–20 digit number.');
      return;
    }

    onUpdateTrackingConfig({
      ...trackingConfig,
      adsensePublisherId: cleanPub,
      adsenseSlotFeed: cleanFeedSlot,
      adsenseSlotArticle: cleanArticleSlot,
      adsenseAutoAds: adsenseAutoAdsInput,
      adsenseShowSlotMarkers: adsenseShowMarkersInput,
    });

    try {
      await fetch('/api/adsense/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publisherId: cleanPub }),
      });
    } catch {
      // ignore if offline
    }

    setAdsenseSavedBanner(true);
    setTimeout(() => setAdsenseSavedBanner(false), 3500);
  };

  const integrationSnippet = `<!-- Google Search Console Verification -->
${
  ga4Input || gscTokenInput
    ? `<meta name="google-site-verification" content="${gscTokenInput || 'YOUR_GSC_VERIFICATION_TOKEN'}" />`
    : '<!-- Add your verification token above to populate -->'
}

<!-- Google Analytics 4 (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=${ga4Input || 'G-XXXXXXXXXX'}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', '${ga4Input || 'G-XXXXXXXXXX'}', {
    send_page_view: true,
    anonymize_ip: true
  });
</script>`;

  return (
    <div className="w-full py-6 sm:py-10 space-y-8 sm:space-y-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6 sm:space-y-8">
        {/* Header */}
        <header className="border-b border-stone-200 dark:border-stone-800 pb-6 sm:pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2">
            <span className="text-xs uppercase tracking-widest font-sans font-semibold text-stone-500 dark:text-stone-400">
              Search Console · Google Analytics 4 · Competitive Intelligence
            </span>
            <h1
              className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold tracking-tight text-stone-900 dark:text-stone-50"
              style={{ textWrap: 'balance' }}
            >
              Search & Competitive Studio
            </h1>
            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 font-serif italic max-w-2xl leading-relaxed">
              Benchmark your essays against live Google Search results, validate VideoObject schema for Search Console, import GSC and GA4 exports, and wire property tracking.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-sans text-xs shrink-0">
            <a
              href="/ads.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 border border-stone-200 dark:border-stone-800 rounded hover:bg-stone-100 dark:hover:bg-stone-900 text-stone-700 dark:text-stone-300 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>ads.txt</span>
              <ExternalLink className="w-3 h-3 opacity-60" />
            </a>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 border border-stone-200 dark:border-stone-800 rounded hover:bg-stone-100 dark:hover:bg-stone-900 text-stone-700 dark:text-stone-300 transition-colors"
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>sitemap.xml</span>
              <ExternalLink className="w-3 h-3 opacity-60" />
            </a>
            <a
              href="/robots.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 border border-stone-200 dark:border-stone-800 rounded hover:bg-stone-100 dark:hover:bg-stone-900 text-stone-700 dark:text-stone-300 transition-colors"
            >
              <span>robots.txt</span>
              <ExternalLink className="w-3 h-3 opacity-60" />
            </a>
          </div>
        </header>

        {/* Segmented Sub-navigation */}
        <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg overflow-x-auto font-sans text-xs">
          <button
            onClick={() => setSubTab('competitive')}
            className={`flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-md font-medium whitespace-nowrap transition-colors ${
              subTab === 'competitive'
                ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Competitive SERP Lab</span>
          </button>

          <button
            onClick={() => setSubTab('audit')}
            className={`flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-md font-medium whitespace-nowrap transition-colors ${
              subTab === 'audit'
                ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search Console Audit & Schema</span>
          </button>

          <button
            onClick={() => setSubTab('imports')}
            className={`flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-md font-medium whitespace-nowrap transition-colors ${
              subTab === 'imports'
                ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>GSC & GA4 CSV Analyzer</span>
          </button>

          <button
            onClick={() => setSubTab('setup')}
            className={`flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-md font-medium whitespace-nowrap transition-colors ${
              subTab === 'setup'
                ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>GA4 &amp; GSC Setup</span>
          </button>

          <button
            onClick={() => setSubTab('adsense')}
            className={`flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-md font-medium whitespace-nowrap transition-colors ${
              subTab === 'adsense'
                ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>AdSense Readiness</span>
          </button>
        </div>

        {/* ============================================================
            TAB 1: LIVE COMPETITIVE SERP LAB
            ============================================================ */}
        {subTab === 'competitive' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 font-sans">
            {/* Query & Benchmark Form */}
            <div className="lg:col-span-5 space-y-5">
              <form
                onSubmit={handleRunCompetitiveAudit}
                className="p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/40 space-y-4"
              >
                <div className="space-y-1">
                  <h2 className="text-base font-serif font-bold text-stone-900 dark:text-stone-100">
                    Live Google Search Benchmarking
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                    Queries live Google Search results to identify competing pages, Search Console query gaps, Video Mode rich-result angles, and GA4 retention tactics.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400 block">
                    Your Essay to Benchmark
                  </label>
                  <select
                    value={selectedArticleId}
                    onChange={(e) => handleSelectCompetitiveArticle(e.target.value)}
                    className="w-full text-base sm:text-xs px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-500"
                  >
                    {articles.map((art) => (
                      <option key={art.id} value={art.id}>
                        {art.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400 block">
                    Target Search Console Query
                  </label>
                  <input
                    type="text"
                    value={targetQuery}
                    onChange={(e) => setTargetQuery(e.target.value)}
                    placeholder="e.g., minimalist blog typography dark mode"
                    required
                    className="w-full text-base sm:text-xs px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400 block">
                    Competitor URL to Compare (Optional)
                  </label>
                  <input
                    type="url"
                    value={competitorUrl}
                    onChange={(e) => setCompetitorUrl(e.target.value)}
                    placeholder="https://competitor.example/article"
                    className="w-full text-base sm:text-xs px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isAnalyzing}
                  className="w-full min-h-[42px] flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-stone-900 dark:bg-stone-100 dark:text-stone-900 rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Querying Live SERP...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Run Live SERP Competitive Audit</span>
                    </>
                  )}
                </button>
              </form>

              {/* Current Article Quick Stats */}
              {selectedArticle && (
                <div className="p-5 rounded-xl border border-stone-200 dark:border-stone-800 space-y-3 text-xs">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-stone-400 block">
                    Selected Essay Baseline
                  </span>
                  <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
                    <div>
                      <span className="text-stone-400 font-sans block text-[11px]">Word Count</span>
                      <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        {auditArticleSeo(selectedArticle).wordCount.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-400 font-sans block text-[11px]">Video Chapters</span>
                      <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        {auditArticleSeo(selectedArticle).videoChaptersCount} clips
                      </span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-stone-200 dark:border-stone-800 flex items-center gap-3">
                    <button
                      onClick={() => onOpenArticle(selectedArticle, 'read')}
                      className="text-stone-700 dark:text-stone-300 hover:underline font-medium"
                    >
                      Open essay
                    </button>
                    <button
                      onClick={() => onOpenArticle(selectedArticle, 'video')}
                      className="inline-flex items-center gap-1 text-stone-700 dark:text-stone-300 hover:underline font-medium"
                    >
                      <Film className="w-3 h-3" />
                      <span>Screen Video Mode</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Competitive Report Output */}
            <div className="lg:col-span-7">
              <div className="p-6 sm:p-8 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/30 min-h-[420px] flex flex-col justify-between space-y-6">
                {analysisError && (
                  <div className="p-4 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-semibold">Unable to run live SERP query</p>
                      <p className="leading-relaxed">{analysisError}</p>
                    </div>
                  </div>
                )}

                {analysisResult ? (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
                      <span className="text-xs uppercase tracking-widest font-semibold text-stone-500">
                        Grounded SERP Competitive Dossier
                      </span>
                      <span className="text-[11px] font-mono text-stone-400">
                        {analysisResult.sources.length} live sources cited
                      </span>
                    </div>

                    {/* Render structured markdown paragraphs cleanly */}
                    <div className="space-y-3 text-sm font-serif text-stone-800 dark:text-stone-200 leading-relaxed whitespace-pre-wrap">
                      {analysisResult.analysis}
                    </div>

                    {/* Grounded Search Sources */}
                    {analysisResult.sources.length > 0 && (
                      <div className="pt-5 border-t border-stone-200 dark:border-stone-800 space-y-2.5 font-sans">
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-stone-400 block">
                          Live Google Search Sources
                        </span>
                        <ul className="space-y-1.5 text-xs">
                          {analysisResult.sources.map((src) => (
                            <li key={src.uri}>
                              <a
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-stone-700 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white underline underline-offset-4"
                              >
                                <ExternalLink className="w-3 h-3 shrink-0" />
                                <span className="truncate max-w-lg">{src.title}</span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  !analysisError && (
                    <div className="my-auto py-16 text-center max-w-md mx-auto space-y-3">
                      <Globe className="w-8 h-8 mx-auto text-stone-300 dark:text-stone-700" />
                      <h3 className="text-base font-serif font-semibold text-stone-900 dark:text-stone-100">
                        Ready for Live Competitive Analysis
                      </h3>
                      <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                        Select one of your essays on the left and enter a target Google Search query. The lab inspects current page-1 competitors and builds a Search Console & GA4 action plan.
                      </p>
                    </div>
                  )
                )}
              </div>
            </div>
          </section>
        )}

        {/* ============================================================
            TAB 2: ON-PAGE SEARCH CONSOLE AUDIT & SCHEMA
            ============================================================ */}
        {subTab === 'audit' && (
          <section className="space-y-10 font-sans">
            {/* Articles Audit Table */}
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                <h2 className="text-sm font-serif font-bold text-stone-900 dark:text-stone-100">
                  Publication Indexing & Readability Audit ({audits.length} Essays)
                </h2>
                <span className="text-xs text-stone-400">
                  Computed directly from article prose & Video chapters
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500 dark:text-stone-400 bg-stone-50/40 dark:bg-stone-950/40">
                      <th className="py-3 px-4 font-semibold">Essay</th>
                      <th className="py-3 px-4 font-semibold text-right">Words</th>
                      <th className="py-3 px-4 font-semibold text-right">Title Chars</th>
                      <th className="py-3 px-4 font-semibold text-right">Meta Chars</th>
                      <th className="py-3 px-4 font-semibold text-right">Headings</th>
                      <th className="py-3 px-4 font-semibold text-right">Video Clips</th>
                      <th className="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                    {audits.map((row) => {
                      const isSelected = row.article.id === schemaArticleId;
                      return (
                        <tr
                          key={row.article.id}
                          onClick={() => setSchemaArticleId(row.article.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-stone-100/80 dark:bg-stone-900/70'
                              : 'hover:bg-stone-50 dark:hover:bg-stone-900/30'
                          }`}
                        >
                          <td className="py-3 px-4">
                            <span className="font-serif font-medium text-sm text-stone-900 dark:text-stone-100 block">
                              {row.article.title}
                            </span>
                            <span className="text-[11px] text-stone-400 font-mono">
                              /?article={row.article.slug}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-stone-700 dark:text-stone-300">
                            {row.wordCount.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            <span
                              className={
                                row.titleStatus === 'optimal'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }
                            >
                              {row.titleLength} ({row.titleStatus})
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            <span
                              className={
                                row.descriptionStatus === 'optimal'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }
                            >
                              {row.descriptionLength} ({row.descriptionStatus})
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-stone-700 dark:text-stone-300">
                            {row.headingCount}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-stone-700 dark:text-stone-300">
                            {row.videoChaptersCount}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenArticle(row.article, 'video');
                              }}
                              className="text-stone-700 dark:text-stone-300 hover:underline font-medium"
                            >
                              Video Mode
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* SERP Snippet Preview + JSON-LD Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-6 p-6 rounded-xl border border-stone-200 dark:border-stone-800 space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider font-semibold text-stone-500">
                    Google SERP Snippet Preview
                  </span>
                  <div className="flex items-center gap-1 p-0.5 bg-stone-100 dark:bg-stone-900 rounded text-[11px]">
                    <button
                      onClick={() => setSerpPreviewDevice('desktop')}
                      className={`px-2.5 py-1 rounded ${
                        serpPreviewDevice === 'desktop'
                          ? 'bg-white dark:bg-stone-800 font-medium text-stone-900 dark:text-stone-100'
                          : 'text-stone-500'
                      }`}
                    >
                      Desktop
                    </button>
                    <button
                      onClick={() => setSerpPreviewDevice('mobile')}
                      className={`px-2.5 py-1 rounded ${
                        serpPreviewDevice === 'mobile'
                          ? 'bg-white dark:bg-stone-800 font-medium text-stone-900 dark:text-stone-100'
                          : 'text-stone-500'
                      }`}
                    >
                      Mobile
                    </button>
                  </div>
                </div>

                {/* Simulated Google Result Card */}
                <div
                  className={`p-5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 space-y-1.5 ${
                    serpPreviewDevice === 'mobile' ? 'max-w-sm' : 'w-full'
                  }`}
                >
                  <div className="text-[12px] text-stone-600 dark:text-stone-400 truncate">
                    {trackingConfig.siteUrl.replace(/\/$/, '')} › {schemaArticle.category.toLowerCase()} › {schemaArticle.slug}
                  </div>
                  <h3 className="text-lg text-[#1a0dab] dark:text-[#8ab4f8] font-medium leading-snug hover:underline cursor-pointer">
                    {schemaArticle.title}
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                    <span className="text-stone-400">{schemaArticle.date} — </span>
                    {schemaArticle.excerpt}
                  </p>
                  {trackingConfig.enableVideoSchema && (
                    <div className="pt-2 flex items-center gap-3 text-[11px] text-stone-500 dark:text-stone-400 border-t border-stone-100 dark:border-stone-900 mt-2">
                      <span className="inline-flex items-center gap-1 font-medium text-stone-700 dark:text-stone-300">
                        <Film className="w-3 h-3" />
                        Video Key Moments ({schemaAudit.videoChaptersCount} chapters)
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{schemaAudit.readingTimeText}</span>
                    </div>
                  )}
                </div>

                <div className="text-xs text-stone-500 dark:text-stone-400 space-y-1">
                  <p>
                    Title recommendation: 30–60 characters (currently{' '}
                    <span className="font-mono text-stone-900 dark:text-stone-100">
                      {schemaAudit.titleLength}
                    </span>
                    ).
                  </p>
                  <p>
                    Meta description recommendation: 120–165 characters (currently{' '}
                    <span className="font-mono text-stone-900 dark:text-stone-100">
                      {schemaAudit.descriptionLength}
                    </span>
                    ).
                  </p>
                </div>
              </div>

              <div className="lg:col-span-6 p-6 rounded-xl border border-stone-200 dark:border-stone-800 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider font-semibold text-stone-500">
                    BlogPosting + VideoObject JSON-LD
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(schemaJsonLd);
                      setCopiedSchema(true);
                      setTimeout(() => setCopiedSchema(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs transition-colors"
                  >
                    {copiedSchema ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedSchema ? 'Copied JSON-LD' : 'Copy Schema'}</span>
                  </button>
                </div>

                <pre className="p-4 rounded-lg bg-stone-950 text-stone-200 font-mono text-[11px] overflow-x-auto max-h-72 leading-relaxed">
                  <code>{schemaJsonLd}</code>
                </pre>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================
            TAB 3: REAL GSC & GA4 CSV ANALYZER
            ============================================================ */}
        {subTab === 'imports' && (
          <section className="space-y-8 font-sans">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Upload Search Console CSV */}
              <div className="p-6 rounded-xl border border-stone-200 dark:border-stone-800 space-y-4">
                <div className="space-y-1">
                  <h2 className="text-base font-serif font-bold text-stone-900 dark:text-stone-100">
                    Import Google Search Console Export
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Upload <code className="font-mono">Queries.csv</code> or{' '}
                    <code className="font-mono">Pages.csv</code> exported from Google Search Console Performance to identify high-impression, striking-distance queries (positions 4–15).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-stone-900 dark:bg-stone-100 dark:text-stone-900 rounded-lg hover:opacity-90 transition-opacity">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload GSC CSV</span>
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleGscFileUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    onClick={() => downloadCsvTemplate('gsc')}
                    className="text-xs text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 underline"
                  >
                    Download header template
                  </button>
                </div>
              </div>

              {/* Upload GA4 CSV */}
              <div className="p-6 rounded-xl border border-stone-200 dark:border-stone-800 space-y-4">
                <div className="space-y-1">
                  <h2 className="text-base font-serif font-bold text-stone-900 dark:text-stone-100">
                    Import Google Analytics 4 Export
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Upload a GA4 <code className="font-mono">Pages and screens</code> CSV export to inspect active users, views, average engagement time, and bounce rate across your posts.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-stone-900 dark:bg-stone-100 dark:text-stone-900 rounded-lg hover:opacity-90 transition-opacity">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload GA4 CSV</span>
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleGa4FileUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    onClick={() => downloadCsvTemplate('ga4')}
                    className="text-xs text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 underline"
                  >
                    Download header template
                  </button>
                </div>
              </div>
            </div>

            {csvNotice && (
              <div className="px-4 py-2.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-100/70 dark:bg-stone-900/60 text-xs text-stone-700 dark:text-stone-300">
                {csvNotice}
              </div>
            )}

            {(gscRows.length > 0 || gaRows.length > 0) && (
              <div className="flex items-center justify-between gap-4">
                <input
                  type="text"
                  value={csvFilter}
                  onChange={(e) => setCsvFilter(e.target.value)}
                  placeholder="Filter imported queries or page paths..."
                  className="w-full max-w-sm text-base sm:text-xs px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100"
                />
              </div>
            )}

            {/* GSC Summary + Table */}
            {gscSummary && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                  <div className="p-4 rounded-lg border border-stone-200 dark:border-stone-800">
                    <span className="text-[11px] text-stone-400 block">Total Clicks</span>
                    <span className="text-xl font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                      {gscSummary.totalClicks.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-4 rounded-lg border border-stone-200 dark:border-stone-800">
                    <span className="text-[11px] text-stone-400 block">Impressions</span>
                    <span className="text-xl font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                      {gscSummary.totalImpressions.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-4 rounded-lg border border-stone-200 dark:border-stone-800">
                    <span className="text-[11px] text-stone-400 block">Weighted CTR</span>
                    <span className="text-xl font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                      {gscSummary.avgCtr.toFixed(2)}%
                    </span>
                  </div>
                  <div className="p-4 rounded-lg border border-stone-200 dark:border-stone-800">
                    <span className="text-[11px] text-stone-400 block">Avg Position</span>
                    <span className="text-xl font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                      {gscSummary.avgPosition.toFixed(1)}
                    </span>
                  </div>
                  <div className="col-span-2 sm:col-span-1 p-4 rounded-lg border border-stone-200 dark:border-stone-800">
                    <span className="text-[11px] text-stone-400 block">Pos 4–15 Opportunities</span>
                    <span className="text-xl font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                      {gscSummary.strikingDistance}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                        <th className="py-3 px-4 font-semibold">Query / Page</th>
                        {(['clicks', 'impressions', 'ctr', 'position'] as const).map((col) => (
                          <th key={col} className="py-3 px-4 font-semibold text-right">
                            <button
                              onClick={() => {
                                if (gscSortKey === col) {
                                  setGscSortDesc((d) => !d);
                                } else {
                                  setGscSortKey(col);
                                  setGscSortDesc(col !== 'position');
                                }
                              }}
                              className="inline-flex items-center gap-1 hover:text-stone-900 dark:hover:text-stone-100 capitalize"
                            >
                              <span>{col === 'ctr' ? 'CTR %' : col}</span>
                              <ArrowUpDown className="w-3 h-3" />
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200 dark:divide-stone-800 font-mono tabular-nums">
                      {sortedGscRows.map((row, i) => (
                        <tr key={`${row.item}-${i}`} className="hover:bg-stone-50 dark:hover:bg-stone-900/40">
                          <td className="py-2.5 px-4 font-sans text-stone-900 dark:text-stone-100">
                            {row.item}
                            {row.position >= 4 && row.position <= 15 && (
                              <span className="ml-2 text-[10px] font-mono text-amber-700 dark:text-amber-400">
                                Quick-win rank
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-right">{row.clicks.toLocaleString()}</td>
                          <td className="py-2.5 px-4 text-right">{row.impressions.toLocaleString()}</td>
                          <td className="py-2.5 px-4 text-right">{row.ctr.toFixed(2)}%</td>
                          <td className="py-2.5 px-4 text-right">{row.position.toFixed(1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* GA4 Imported Table */}
            {filteredGaRows.length > 0 && (
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
                <table className="w-full min-w-[600px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                      <th className="py-3 px-4 font-semibold">GA4 Page Path</th>
                      <th className="py-3 px-4 font-semibold text-right">Views</th>
                      <th className="py-3 px-4 font-semibold text-right">Active Users</th>
                      <th className="py-3 px-4 font-semibold text-right">Avg Engagement (s)</th>
                      <th className="py-3 px-4 font-semibold text-right">Bounce Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-stone-800 font-mono tabular-nums">
                    {filteredGaRows.map((row, i) => (
                      <tr key={`${row.pagePath}-${i}`} className="hover:bg-stone-50 dark:hover:bg-stone-900/40">
                        <td className="py-2.5 px-4 font-sans text-stone-900 dark:text-stone-100">
                          {row.pagePath}
                        </td>
                        <td className="py-2.5 px-4 text-right">{row.views.toLocaleString()}</td>
                        <td className="py-2.5 px-4 text-right">{row.activeUsers.toLocaleString()}</td>
                        <td className="py-2.5 px-4 text-right">{row.avgEngagementSec.toFixed(0)}s</td>
                        <td className="py-2.5 px-4 text-right">{row.bounceRate.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {gscRows.length === 0 && gaRows.length === 0 && (
              <div className="p-8 sm:p-12 rounded-xl border border-dashed border-stone-300 dark:border-stone-800 text-center space-y-2">
                <BarChart3 className="w-7 h-7 mx-auto text-stone-300 dark:text-stone-700" />
                <p className="text-sm font-serif font-medium text-stone-900 dark:text-stone-100">
                  No CSV exports loaded yet
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 max-w-md mx-auto leading-relaxed">
                  Upload your real Google Search Console or GA4 CSV export above to surface striking-distance ranking opportunities and engagement comparisons without leaving your blog.
                </p>
              </div>
            )}
          </section>
        )}

        {/* ============================================================
            TAB 4: GA4 & SEARCH CONSOLE PROPERTY SETUP
            ============================================================ */}
        {subTab === 'setup' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 font-sans">
            <form
              onSubmit={handleSaveTracking}
              className="lg:col-span-6 p-5 sm:p-6 rounded-xl border border-stone-200 dark:border-stone-800 space-y-5"
            >
              <div className="space-y-1">
                <h2 className="text-base font-serif font-bold text-stone-900 dark:text-stone-100">
                  Property Verification & GA4 Instrumentation
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                  Saved credentials automatically inject the Google Search Console verification tag and GA4 <code className="font-mono">gtag.js</code> script into this site’s document head.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 block">
                  GA4 Measurement ID
                </label>
                <input
                  type="text"
                  value={ga4Input}
                  onChange={(e) => setGa4Input(e.target.value)}
                  placeholder="G-XXXXXXXXXX"
                  className="w-full text-base sm:text-xs font-mono px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 block">
                  Search Console Verification Token
                </label>
                <input
                  type="text"
                  value={gscTokenInput}
                  onChange={(e) => setGscTokenInput(e.target.value)}
                  placeholder="google-site-verification content string"
                  className="w-full text-base sm:text-xs font-mono px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 block">
                  Canonical Publication URL
                </label>
                <input
                  type="url"
                  value={siteUrlInput}
                  onChange={(e) => setSiteUrlInput(e.target.value)}
                  placeholder="https://yourdomain.com"
                  className="w-full text-base sm:text-xs font-mono px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100"
                />
              </div>

              <label className="flex items-center justify-between gap-4 p-3 rounded-lg border border-stone-200 dark:border-stone-800 cursor-pointer">
                <div>
                  <span className="text-xs font-medium text-stone-900 dark:text-stone-100 block">
                    Emit VideoObject JSON-LD for Video Mode
                  </span>
                  <span className="text-[11px] text-stone-500">
                    Enables Google Search Video Key Moments indexing on essays
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={videoSchemaInput}
                  onChange={(e) => setVideoSchemaInput(e.target.checked)}
                  className="w-5 h-5 accent-stone-900 shrink-0"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-stone-900 dark:bg-stone-100 dark:text-stone-900 rounded-lg hover:opacity-90 transition-opacity"
                >
                  Save & Apply Tags
                </button>
                {savedBanner && (
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    Document head updated
                  </span>
                )}
              </div>
            </form>

            <div className="lg:col-span-6 p-6 rounded-xl border border-stone-200 dark:border-stone-800 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider font-semibold text-stone-500">
                  Production &lt;head&gt; Integration Snippet
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(integrationSnippet);
                    setCopiedSnippet(true);
                    setTimeout(() => setCopiedSnippet(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs transition-colors"
                >
                  {copiedSnippet ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedSnippet ? 'Copied' : 'Copy snippet'}</span>
                </button>
              </div>

              <pre className="p-4 rounded-lg bg-stone-950 text-stone-200 font-mono text-[11px] overflow-x-auto leading-relaxed">
                <code>{integrationSnippet}</code>
              </pre>
            </div>
          </section>
        )}

        {/* ============================================================
            TAB 5: GOOGLE ADSENSE READINESS & MONETIZATION
            ============================================================ */}
        {subTab === 'adsense' && (
          <section className="space-y-8 font-sans">
            {/* Readiness Scorecard Banner */}
            <div className="p-5 sm:p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400 block">
                  Google AdSense Publisher Audit · {trackingConfig.siteUrl}
                </span>
                <h2 className="text-xl font-serif font-bold text-stone-900 dark:text-stone-100">
                  {adsenseReadiness.publisherConfigured
                    ? 'Verified & Live for AdSense Monetization'
                    : 'Policy Architecture Ready — Add Publisher ID'}
                </h2>
                <p className="text-xs text-stone-600 dark:text-stone-300 max-w-2xl leading-relaxed">
                  Includes IAB <code className="font-mono">/ads.txt</code> serving, AdsBot crawler permissions, AdSense/DART cookie Privacy Policy, zero-CLS responsive slots, and Auto Ads <code className="font-mono">adsbygoogle.js</code> head injection.
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <span className="text-2xl font-mono tabular-nums font-bold text-stone-900 dark:text-stone-100 block">
                    {adsenseReadiness.score}%
                  </span>
                  <span className="text-[11px] text-stone-500">Readiness Score</span>
                </div>
                {onOpenPrivacy && (
                  <button
                    type="button"
                    onClick={onOpenPrivacy}
                    className="min-h-[40px] px-3.5 py-2 text-xs font-medium border border-stone-300 dark:border-stone-700 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200 whitespace-nowrap"
                  >
                    Inspect Privacy Policy
                  </button>
                )}
              </div>
            </div>

            {/* Automated Compliance Checklist */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {adsenseReadiness.checks.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/30 flex items-start gap-3"
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      item.status === 'pass'
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                        : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {item.status === 'pass' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-stone-900 dark:text-stone-100 block">
                      {item.label}
                    </span>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Publisher Configuration & ads.txt Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form
                onSubmit={handleSaveAdSense}
                className="lg:col-span-6 p-5 sm:p-6 rounded-xl border border-stone-200 dark:border-stone-800 space-y-4"
              >
                <div className="space-y-1">
                  <h3 className="text-base font-serif font-bold text-stone-900 dark:text-stone-100">
                    Connect Google AdSense Account
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Saving your Publisher ID injects Google AdSense verification into <code className="font-mono">&lt;head&gt;</code> and updates <code className="font-mono">/ads.txt</code> automatically.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 block">
                    AdSense Publisher ID
                  </label>
                  <input
                    type="text"
                    value={adsensePubInput}
                    onChange={(e) => setAdsensePubInput(e.target.value)}
                    placeholder="ca-pub-0000000000000000"
                    className="w-full text-base sm:text-xs font-mono px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 block">
                      Feed Display Slot ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={adsenseSlotFeedInput}
                      onChange={(e) => setAdsenseSlotFeedInput(e.target.value)}
                      placeholder="1234567890"
                      className="w-full text-base sm:text-xs font-mono px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 block">
                      In-Article Slot ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={adsenseSlotArticleInput}
                      onChange={(e) => setAdsenseSlotArticleInput(e.target.value)}
                      placeholder="0987654321"
                      className="w-full text-base sm:text-xs font-mono px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100"
                    />
                  </div>
                </div>

                <label className="flex items-center justify-between gap-4 p-3 rounded-lg border border-stone-200 dark:border-stone-800 cursor-pointer">
                  <div>
                    <span className="text-xs font-medium text-stone-900 dark:text-stone-100 block">
                      Enable Google Auto Ads &amp; Verification Script
                    </span>
                    <span className="text-[11px] text-stone-500">
                      Loads async adsbygoogle.js + google-adsense-account meta tag
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={adsenseAutoAdsInput}
                    onChange={(e) => setAdsenseAutoAdsInput(e.target.checked)}
                    className="w-5 h-5 accent-stone-900 shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 p-3 rounded-lg border border-stone-200 dark:border-stone-800 cursor-pointer">
                  <div>
                    <span className="text-xs font-medium text-stone-900 dark:text-stone-100 block">
                      Preview Reserved Ad Placement Zones
                    </span>
                    <span className="text-[11px] text-stone-500">
                      Displays clean zero-CLS editorial slot zones across Feed &amp; Articles
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={adsenseShowMarkersInput}
                    onChange={(e) => setAdsenseShowMarkersInput(e.target.checked)}
                    className="w-5 h-5 accent-stone-900 shrink-0"
                  />
                </label>

                {adsenseError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{adsenseError}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-stone-900 dark:bg-stone-100 dark:text-stone-900 rounded-lg hover:opacity-90 transition-opacity"
                  >
                    Save AdSense Settings
                  </button>
                  {adsenseSavedBanner && (
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      Saved &amp; synced to /ads.txt
                    </span>
                  )}
                </div>
              </form>

              <div className="lg:col-span-6 p-5 sm:p-6 rounded-xl border border-stone-200 dark:border-stone-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs uppercase tracking-wider font-semibold text-stone-500">
                    Authorized Digital Sellers (/ads.txt)
                  </span>
                  <div className="flex items-center gap-2">
                    <a
                      href={
                        isValidAdSensePublisherId(adsensePubInput)
                          ? `/ads.txt?pub=${encodeURIComponent(adsensePubInput.trim())}`
                          : '/ads.txt'
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-stone-200 dark:border-stone-800 text-xs hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                      <span>Open /ads.txt</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(buildAdsTxtContent(adsensePubInput));
                        setCopiedAdsTxt(true);
                        setTimeout(() => setCopiedAdsTxt(false), 1800);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs"
                    >
                      {copiedAdsTxt ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedAdsTxt ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                <pre className="p-4 rounded-lg bg-stone-950 text-stone-200 font-mono text-[11px] overflow-x-auto leading-relaxed">
                  <code>{buildAdsTxtContent(adsensePubInput)}</code>
                </pre>

                <div className="p-4 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/50 space-y-2 text-xs text-stone-600 dark:text-stone-300">
                  <span className="font-semibold text-stone-900 dark:text-stone-100 block">
                    How AdSense Review &amp; Approval Works
                  </span>
                  <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed">
                    <li>Publish the site on your custom domain (or export the HTML kit with AdSense enabled).</li>
                    <li>Paste your <code className="font-mono">ca-pub-*</code> ID above to update <code className="font-mono">&lt;head&gt;</code> and <code className="font-mono">/ads.txt</code>.</li>
                    <li>Submit your domain inside Google AdSense; AdsBot verifies your original essays, Privacy Policy, and Contact attribution automatically.</li>
                  </ol>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

