import React, { useState, useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { ThemeProvider } from './context/ThemeContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ReadingProgressBar } from './components/ReadingProgressBar';
import { FeedView } from './components/FeedView';
import { ArticleView } from './components/ArticleView';
import { ArchiveView } from './components/ArchiveView';
import { VideoModeView } from './components/VideoModeView';
import { SearchAnalyticsView, AnalyticsSubTab } from './components/SearchAnalyticsView';
import { PlaygroundView } from './components/PlaygroundView';
import { AboutView } from './components/AboutView';
import { CommandPalette } from './components/CommandPalette';
import { ThemeStudioModal } from './components/ThemeStudioModal';
import { BookmarksDrawer } from './components/BookmarksDrawer';
import { NewsletterModal } from './components/NewsletterModal';
import { GeminiAssistantDrawer } from './components/GeminiAssistantDrawer';
import { TemplateExportModal } from './components/TemplateExportModal';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { ARTICLES } from './data/articles';
import { Article, NavTab, TrackingConfig, NewsletterSubscription } from './types';
import { isValidAdSensePublisherId } from './utils/adsenseAudit';

const DEFAULT_TRACKING: TrackingConfig = {
  ga4MeasurementId: '',
  searchConsoleToken: '',
  siteUrl: typeof window !== 'undefined' ? window.location.origin : 'https://kallos.journal',
  enableVideoSchema: true,
  adsensePublisherId: '',
  adsenseSlotFeed: '',
  adsenseSlotArticle: '',
  adsenseAutoAds: true,
  adsenseShowSlotMarkers: false,
};

const AppContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('feed');
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [articleMode, setArticleMode] = useState<'read' | 'video'>('read');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isThemeStudioOpen, setIsThemeStudioOpen] = useState(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const [isNewsletterOpen, setIsNewsletterOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [isTemplateExportOpen, setIsTemplateExportOpen] = useState(false);
  const [privacyModalTab, setPrivacyModalTab] = useState<'privacy' | 'terms' | 'contact' | null>(null);
  const [analyticsSubTab, setAnalyticsSubTab] = useState<AnalyticsSubTab>('competitive');

  const [newsletterSub, setNewsletterSub] = useState<NewsletterSubscription | null>(() => {
    try {
      const raw = localStorage.getItem('kallos_newsletter_sub');
      if (raw) return JSON.parse(raw) as NewsletterSubscription;
    } catch {
      // ignore storage failure
    }
    return null;
  });

  const handleSubscribeNewsletter = async (sub: NewsletterSubscription) => {
    try {
      const resp = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sub),
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || 'Subscription failed.');
      }
      const data = await resp.json();
      const saved: NewsletterSubscription = data.subscription || sub;
      setNewsletterSub(saved);
      try {
        localStorage.setItem('kallos_newsletter_sub', JSON.stringify(saved));
      } catch {
        // ignore
      }
    } catch (err) {
      // Fallback to local persistence if offline, unless validation error
      if (err instanceof Error && err.message.includes('valid email')) {
        throw err;
      }
      setNewsletterSub(sub);
      try {
        localStorage.setItem('kallos_newsletter_sub', JSON.stringify(sub));
      } catch {
        // ignore
      }
    }
  };

  const handleUnsubscribeNewsletter = () => {
    setNewsletterSub(null);
    try {
      localStorage.removeItem('kallos_newsletter_sub');
    } catch {
      // ignore
    }
  };

  const [trackingConfig, setTrackingConfig] = useState<TrackingConfig>(() => {
    try {
      const raw = localStorage.getItem('kallos_tracking_config');
      if (raw) return { ...DEFAULT_TRACKING, ...JSON.parse(raw) };
    } catch {
      // ignore storage failure
    }
    return DEFAULT_TRACKING;
  });

  // Deep link support: ?article=slug&mode=video
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get('article');
    const mode = params.get('mode');
    if (slug) {
      const found = ARTICLES.find((a) => a.slug === slug);
      if (found) {
        setSelectedArticle(found);
        if (mode === 'video') {
          setArticleMode('video');
        }
      }
    }
  }, []);

  // Dynamically inject Google Search Console verification meta & GA4 gtag.js when configured
  useEffect(() => {
    try {
      localStorage.setItem('kallos_tracking_config', JSON.stringify(trackingConfig));
    } catch {
      // ignore
    }

    // Search Console verification tag
    const existingGsc = document.querySelector('meta[name="google-site-verification"]');
    if (trackingConfig.searchConsoleToken) {
      if (existingGsc) {
        existingGsc.setAttribute('content', trackingConfig.searchConsoleToken);
      } else {
        const meta = document.createElement('meta');
        meta.name = 'google-site-verification';
        meta.content = trackingConfig.searchConsoleToken;
        document.head.appendChild(meta);
      }
    } else if (existingGsc) {
      existingGsc.remove();
    }

    // GA4 gtag.js script
    const existingGaScript = document.getElementById('kallos-ga4-script');
    const existingGaConfig = document.getElementById('kallos-ga4-config');
    if (trackingConfig.ga4MeasurementId && /^G-[A-Z0-9]+$/i.test(trackingConfig.ga4MeasurementId)) {
      if (!existingGaScript) {
        const s = document.createElement('script');
        s.id = 'kallos-ga4-script';
        s.async = true;
        s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(trackingConfig.ga4MeasurementId)}`;
        document.head.appendChild(s);
      }
      if (!existingGaConfig) {
        const c = document.createElement('script');
        c.id = 'kallos-ga4-config';
        c.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${trackingConfig.ga4MeasurementId}',{anonymize_ip:true});`;
        document.head.appendChild(c);
      }
    } else {
      if (existingGaScript) existingGaScript.remove();
      if (existingGaConfig) existingGaConfig.remove();
    }

    // Google AdSense verification meta & Auto Ads script
    const pubId = trackingConfig.adsensePublisherId?.trim() || '';
    const validPub = isValidAdSensePublisherId(pubId);
    const existingAdMeta = document.querySelector('meta[name="google-adsense-account"]');
    const existingAdScript = document.getElementById('kallos-adsense-script');

    if (validPub) {
      if (existingAdMeta) {
        existingAdMeta.setAttribute('content', pubId);
      } else {
        const meta = document.createElement('meta');
        meta.name = 'google-adsense-account';
        meta.content = pubId;
        document.head.appendChild(meta);
      }

      if (trackingConfig.adsenseAutoAds !== false) {
        if (!existingAdScript) {
          const s = document.createElement('script');
          s.id = 'kallos-adsense-script';
          s.async = true;
          s.crossOrigin = 'anonymous';
          s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(pubId)}`;
          document.head.appendChild(s);
        }
      } else if (existingAdScript) {
        existingAdScript.remove();
      }

      fetch('/api/adsense/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publisherId: pubId }),
      }).catch(() => {});
    } else {
      if (existingAdMeta) existingAdMeta.remove();
      if (existingAdScript) existingAdScript.remove();
    }
  }, [trackingConfig]);

  // Scroll to top when changing views or articles
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [selectedArticle, activeTab]);

  // Global keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSelectArticle = (article: Article, mode: 'read' | 'video' = 'read') => {
    setArticleMode(mode);
    setSelectedArticle(article);
  };

  const handleBackToFeed = () => {
    setSelectedArticle(null);
  };

  const handleSelectTab = (tab: NavTab) => {
    setSelectedArticle(null);
    if (tab === 'analytics') {
      setAnalyticsSubTab('competitive');
    }
    setActiveTab(tab);
  };

  const handleOpenAdSenseStudio = () => {
    setSelectedArticle(null);
    setAnalyticsSubTab('adsense');
    setActiveTab('analytics');
  };

  return (
    <div className="min-h-dvh flex flex-col transition-colors duration-200">
      {/* Fixed top reading progress indicator */}
      <ReadingProgressBar />

      {/* Strict 3-zone Header with mobile drawer */}
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenThemeStudio={() => setIsThemeStudioOpen(true)}
        onOpenBookmarks={() => setIsBookmarksOpen(true)}
        onOpenNewsletter={() => setIsNewsletterOpen(true)}
        onOpenAssistant={() => setIsAssistantOpen(true)}
        onOpenTemplateExport={() => setIsTemplateExportOpen(true)}
        isSubscribed={Boolean(newsletterSub)}
      />

      {/* Main View Router */}
      <main className="flex-1">
        {selectedArticle ? (
          <ArticleView
            article={selectedArticle}
            onBack={handleBackToFeed}
            onSelectArticle={(art) => handleSelectArticle(art, 'read')}
            allArticles={ARTICLES}
            onOpenThemeStudio={() => setIsThemeStudioOpen(true)}
            initialMode={articleMode}
            isSubscribed={Boolean(newsletterSub)}
            onOpenNewsletter={() => setIsNewsletterOpen(true)}
            onOpenAssistant={() => setIsAssistantOpen(true)}
            trackingConfig={trackingConfig}
            onOpenAdSenseStudio={handleOpenAdSenseStudio}
          />
        ) : (
          <>
            {activeTab === 'feed' && (
              <FeedView
                articles={ARTICLES}
                onSelectArticle={handleSelectArticle}
                onOpenThemeStudio={() => setIsThemeStudioOpen(true)}
                onOpenTemplateExport={() => setIsTemplateExportOpen(true)}
                onSelectTab={handleSelectTab}
                newsletterSub={newsletterSub}
                onSubscribeNewsletter={handleSubscribeNewsletter}
                onUnsubscribeNewsletter={handleUnsubscribeNewsletter}
                onOpenNewsletter={() => setIsNewsletterOpen(true)}
                trackingConfig={trackingConfig}
                onOpenAdSenseStudio={handleOpenAdSenseStudio}
              />
            )}
            {activeTab === 'archive' && (
              <ArchiveView
                articles={ARTICLES}
                onSelectArticle={(art) => handleSelectArticle(art, 'read')}
              />
            )}
            {activeTab === 'video' && (
              <VideoModeView
                articles={ARTICLES}
                onOpenArticleInVideoMode={(art) => handleSelectArticle(art, 'video')}
                onOpenArticleInReadMode={(art) => handleSelectArticle(art, 'read')}
              />
            )}
            {activeTab === 'analytics' && (
              <SearchAnalyticsView
                articles={ARTICLES}
                trackingConfig={trackingConfig}
                onUpdateTrackingConfig={setTrackingConfig}
                onOpenArticle={handleSelectArticle}
                onOpenPrivacy={() => setPrivacyModalTab('privacy')}
                initialSubTab={analyticsSubTab}
              />
            )}
            {activeTab === 'playground' && <PlaygroundView />}
            {activeTab === 'about' && (
              <AboutView
                isSubscribed={Boolean(newsletterSub)}
                onOpenNewsletter={() => setIsNewsletterOpen(true)}
                onOpenPrivacy={(tab = 'privacy') => setPrivacyModalTab(tab)}
              />
            )}
          </>
        )}
      </main>

      {/* Minimalist Editorial Footer */}
      <Footer
        onSelectTab={handleSelectTab}
        newsletterSub={newsletterSub}
        onSubscribeNewsletter={handleSubscribeNewsletter}
        onOpenNewsletter={() => setIsNewsletterOpen(true)}
        onOpenAssistant={() => setIsAssistantOpen(true)}
        onOpenTemplateExport={() => setIsTemplateExportOpen(true)}
        onOpenPrivacy={(tab = 'privacy') => setPrivacyModalTab(tab)}
      />

      {/* Global Modals & Drawers */}
      <CommandPalette
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        articles={ARTICLES}
        onSelectArticle={(art) => handleSelectArticle(art, 'read')}
        onSelectTab={handleSelectTab}
        onOpenThemeStudio={() => setIsThemeStudioOpen(true)}
        onOpenNewsletter={() => setIsNewsletterOpen(true)}
        onOpenAssistant={() => setIsAssistantOpen(true)}
        onOpenTemplateExport={() => setIsTemplateExportOpen(true)}
      />

      <ThemeStudioModal
        isOpen={isThemeStudioOpen}
        onClose={() => setIsThemeStudioOpen(false)}
        onOpenTemplateExport={() => {
          setIsThemeStudioOpen(false);
          setIsTemplateExportOpen(true);
        }}
      />

      <TemplateExportModal
        isOpen={isTemplateExportOpen}
        onClose={() => setIsTemplateExportOpen(false)}
        articles={ARTICLES}
        trackingConfig={trackingConfig}
      />

      <PrivacyPolicyModal
        isOpen={privacyModalTab !== null}
        onClose={() => setPrivacyModalTab(null)}
        initialTab={privacyModalTab ?? 'privacy'}
      />

      <BookmarksDrawer
        isOpen={isBookmarksOpen}
        onClose={() => setIsBookmarksOpen(false)}
        articles={ARTICLES}
        onSelectArticle={(art) => handleSelectArticle(art, 'read')}
      />

      <NewsletterModal
        isOpen={isNewsletterOpen}
        onClose={() => setIsNewsletterOpen(false)}
        subscription={newsletterSub}
        onSubscribe={handleSubscribeNewsletter}
        onUnsubscribe={handleUnsubscribeNewsletter}
      />

      <GeminiAssistantDrawer
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        activeTab={activeTab}
        selectedArticle={selectedArticle}
        articleMode={articleMode}
        articles={ARTICLES}
        onSelectArticle={handleSelectArticle}
        onSelectTab={handleSelectTab}
      />

      {!isAssistantOpen && (
        <button
          type="button"
          onClick={() => setIsAssistantOpen(true)}
          className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 no-print flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-lg bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 shadow-lg border border-stone-800 dark:border-stone-200 text-xs font-sans font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
          title="Ask Gemini AI Assistant"
          aria-label="Open Gemini AI Assistant"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Ask Gemini</span>
        </button>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
