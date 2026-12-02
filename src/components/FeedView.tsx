import React, { useState } from 'react';
import { ArrowRight, Check, Mail, Sparkles, Film, Bell, Download } from 'lucide-react';
import { Article, NavTab, NewsletterCadence, NewsletterSubscription, TrackingConfig } from '../types';
import { ArticleCard } from './ArticleCard';
import { SocialLinks } from './SocialLinks';
import { AdSlot } from './AdSlot';

interface FeedViewProps {
  articles: Article[];
  onSelectArticle: (article: Article, mode?: 'read' | 'video') => void;
  onOpenThemeStudio: () => void;
  onOpenTemplateExport: () => void;
  onSelectTab: (tab: NavTab) => void;
  newsletterSub: NewsletterSubscription | null;
  onSubscribeNewsletter: (sub: NewsletterSubscription) => Promise<void> | void;
  onUnsubscribeNewsletter: () => void;
  onOpenNewsletter: () => void;
  trackingConfig?: TrackingConfig;
  onOpenAdSenseStudio?: () => void;
}

export const FeedView: React.FC<FeedViewProps> = ({
  articles,
  onSelectArticle,
  onOpenThemeStudio,
  onOpenTemplateExport,
  onSelectTab,
  newsletterSub,
  onSubscribeNewsletter,
  onUnsubscribeNewsletter,
  onOpenNewsletter,
  trackingConfig,
  onOpenAdSenseStudio,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [newsletterEmail, setNewsletterEmail] = useState(newsletterSub?.email || '');
  const [cadence, setCadence] = useState<NewsletterCadence>(newsletterSub?.cadence || 'weekly');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [subError, setSubError] = useState<string | null>(null);

  const categories = ['all', 'Essays', 'Engineering', 'Design', 'Philosophy'];

  const filteredArticles = articles.filter(
    (art) => selectedCategory === 'all' || art.category === selectedCategory
  );

  // Divide into 3 tiers of visual salience
  const leadArticle = filteredArticles[0] || articles[0];
  const secondaryArticles = filteredArticles.slice(1, 3);
  const streamArticles = filteredArticles.slice(3);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newsletterEmail.trim();
    if (!clean) return;
    setIsSubmitting(true);
    setSubError(null);
    try {
      await onSubscribeNewsletter({
        email: clean,
        cadence,
        topics: ['Essays', 'Typography & Design', 'Video Mode'],
        subscribedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      setSubError(err instanceof Error ? err.message : 'Unable to subscribe right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full py-6 sm:py-8 space-y-12 sm:space-y-16">
      {/* Editorial Masthead Banner */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="border-b border-stone-200 dark:border-stone-800 pb-6 sm:pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <span className="text-xs tracking-wide font-sans font-medium text-stone-500 dark:text-stone-400 block">
              Vol. IV · Issue 28 · Autumn 2026 · Published by Glen-Clayton Johnson
            </span>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-bold tracking-tight text-stone-900 dark:text-stone-50" style={{ textWrap: 'balance' }}>
              Quiet Craft & Enduring Prose
            </h1>
            <p className="text-base sm:text-lg text-stone-600 dark:text-stone-300 font-serif italic max-w-2xl leading-relaxed">
              Essays on software as literature, digital minimalism, architectural typography, and resisting algorithmic agitation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0 font-sans text-xs">
            <button
              onClick={() => onSelectTab('video')}
              className="flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 border border-stone-300 dark:border-stone-700 rounded hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors text-stone-800 dark:text-stone-200 whitespace-nowrap"
            >
              <Film className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300" />
              <span>Video Mode</span>
            </button>
            <button
              onClick={onOpenThemeStudio}
              className="flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 border border-stone-300 dark:border-stone-700 rounded hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors text-stone-800 dark:text-stone-200 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300" />
              <span>Theme Studio</span>
            </button>
            <button
              onClick={() => onSelectTab('playground')}
              className="min-h-[40px] px-3.5 py-2 border border-stone-300 dark:border-stone-700 rounded hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors text-stone-800 dark:text-stone-200 whitespace-nowrap"
            >
              Live Writer
            </button>
            <button
              onClick={onOpenTemplateExport}
              className="flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 border border-stone-300 dark:border-stone-700 rounded hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors text-stone-800 dark:text-stone-200 whitespace-nowrap"
              title="Download standalone HTML blog template (.html & .zip)"
            >
              <Download className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300" />
              <span>Download HTML</span>
            </button>
            <button
              onClick={onOpenNewsletter}
              className="flex items-center gap-1.5 min-h-[40px] px-4 py-2 bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 rounded font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{newsletterSub ? 'Subscribed' : 'Subscribe'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Category Filter Bar */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4 font-sans text-xs overflow-x-auto">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-stone-400 uppercase tracking-wider text-[11px] mr-1 hidden sm:inline">
              Filter by topic:
            </span>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[38px] px-3 py-1.5 rounded transition-colors whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 font-medium'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                {cat === 'all' ? 'All Publications' : cat}
              </button>
            ))}
          </div>

          <span className="text-stone-400 whitespace-nowrap text-xs hidden md:inline">
            Showing {filteredArticles.length} essays
          </span>
        </div>
      </section>

      {/* Tier 1: Lead Story */}
      {leadArticle && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6">
          <ArticleCard
            article={leadArticle}
            onSelect={onSelectArticle}
            variant="lead"
          />
        </section>
      )}

      {/* Tier 2: Secondary Features Grid */}
      {secondaryArticles.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-2">
              <span className="text-xs uppercase tracking-widest font-sans font-semibold text-stone-400 dark:text-stone-500">
                Featured Explorations
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
              {secondaryArticles.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  onSelect={onSelectArticle}
                  variant="secondary"
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Curated Minimalist Newsletter & Social Channels Card */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 my-10 sm:my-16">
        <div className="p-5 sm:p-8 lg:p-12 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100/60 dark:bg-stone-900/40 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-center transition-colors">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs uppercase tracking-widest font-sans font-semibold text-stone-500 dark:text-stone-400 flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>The Sunday Dispatch · By Glen-Clayton Johnson</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-stone-50" style={{ textWrap: 'balance' }}>
              One solitary letter. Sent once a week.
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 font-sans leading-relaxed">
              No sponsored shoutouts, no automated digests, and zero tracking pixels. Just one unhurried essay on typography, software craft, and Video Mode stories delivered straight to your inbox.
            </p>

            <div className="pt-2 space-y-2">
              <span className="text-[11px] font-sans font-medium text-stone-500 dark:text-stone-400 block">
                Follow Glen-Clayton Johnson
              </span>
              <SocialLinks size="sm" />
            </div>
          </div>

          <div className="lg:col-span-6">
            {newsletterSub ? (
              <div className="p-5 sm:p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950/70 space-y-4 font-sans">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>You are subscribed to The Sunday Dispatch</span>
                </div>
                <p className="text-sm font-serif text-stone-900 dark:text-stone-100 break-words">
                  Delivering to <span className="font-semibold">{newsletterSub.email}</span> ({newsletterSub.cadence === 'per-post' ? 'Every new essay' : newsletterSub.cadence === 'monthly' ? 'Monthly digest' : 'Weekly Sunday Dispatch'}).
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={onOpenNewsletter}
                    className="min-h-[40px] px-4 py-2 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                    Manage Preferences
                  </button>
                  <button
                    type="button"
                    onClick={onUnsubscribeNewsletter}
                    className="min-h-[40px] px-3 py-2 text-xs text-stone-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                  >
                    Unsubscribe
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubscribe}
                className="p-5 sm:p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950/70 space-y-4 font-sans"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                    Newsletter Subscription
                  </span>
                  <div className="flex items-center gap-1 p-0.5 bg-stone-100 dark:bg-stone-900 rounded text-[11px]">
                    <button
                      type="button"
                      onClick={() => setCadence('weekly')}
                      className={`min-h-[32px] px-2.5 py-1 rounded transition-colors ${
                        cadence === 'weekly'
                          ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 font-medium'
                          : 'text-stone-500'
                      }`}
                    >
                      Weekly
                    </button>
                    <button
                      type="button"
                      onClick={() => setCadence('per-post')}
                      className={`min-h-[32px] px-2.5 py-1 rounded transition-colors ${
                        cadence === 'per-post'
                          ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 font-medium'
                          : 'text-stone-500'
                      }`}
                    >
                      Every Essay
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
                  <input
                    type="email"
                    placeholder="reader@domain.com"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    required
                    aria-label="Email address for newsletter"
                    className="flex-1 text-base sm:text-xs px-4 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-500"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-stone-900 dark:bg-stone-100 dark:text-stone-900 rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap shrink-0"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>{isSubmitting ? 'Subscribing...' : 'Subscribe'}</span>
                  </button>
                </div>

                {subError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{subError}</p>
                )}

                <div className="flex items-center justify-between text-[11px] text-stone-400">
                  <span>Free · Unsubscribe anytime</span>
                  <button
                    type="button"
                    onClick={onOpenNewsletter}
                    className="min-h-[32px] text-stone-600 dark:text-stone-300 hover:underline"
                  >
                    Customize topics
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Non-Intrusive Google AdSense Feed Slot */}
      {trackingConfig && (
        <AdSlot
          trackingConfig={trackingConfig}
          placement="feed"
          onOpenAdSenseStudio={onOpenAdSenseStudio}
        />
      )}

      {/* Tier 3: Chronological Stream */}
      {streamArticles.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-2">
            <span className="text-xs uppercase tracking-widest font-sans font-semibold text-stone-400 dark:text-stone-500">
              Chronological Feed
            </span>
            <button
              onClick={() => onSelectTab('archive')}
              className="text-xs font-sans text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 flex items-center gap-1"
            >
              View full archive ({articles.length}) <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="divide-y divide-stone-200 dark:divide-stone-800">
            {streamArticles.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                onSelect={onSelectArticle}
                variant="compact"
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
