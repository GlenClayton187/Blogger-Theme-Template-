import React, { useState } from 'react';
import { ArrowUp, RotateCcw, Mail, Check, Bell, Sparkles, Download } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { NavTab, NewsletterSubscription } from '../types';
import { SocialLinks } from './SocialLinks';

interface FooterProps {
  onSelectTab?: (tab: NavTab) => void;
  newsletterSub: NewsletterSubscription | null;
  onSubscribeNewsletter: (sub: NewsletterSubscription) => Promise<void> | void;
  onOpenNewsletter: () => void;
  onOpenAssistant: () => void;
  onOpenTemplateExport?: () => void;
  onOpenPrivacy?: (tab?: 'privacy' | 'terms' | 'contact') => void;
}

export const Footer: React.FC<FooterProps> = ({
  onSelectTab,
  newsletterSub,
  onSubscribeNewsletter,
  onOpenNewsletter,
  onOpenAssistant,
  onOpenTemplateExport,
  onOpenPrivacy,
}) => {
  const { resetTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim();
    if (!clean) return;
    setIsSubmitting(true);
    try {
      await onSubscribeNewsletter({
        email: clean,
        cadence: 'weekly',
        topics: ['Essays', 'Typography & Design', 'Video Mode'],
        subscribedAt: new Date().toISOString(),
      });
      setEmail('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <footer className="w-full border-t border-stone-200 dark:border-stone-800 mt-16 sm:mt-28 py-10 sm:py-14 pb-20 sm:pb-14 transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 pb-8 sm:pb-10 border-b border-stone-200 dark:border-stone-800">
          {/* Brand + Social Media Icons */}
          <div className="lg:col-span-6 space-y-4">
            <div>
              <span className="text-base font-serif font-semibold text-stone-900 dark:text-stone-100">
                Kallos · Glen-Clayton Johnson
              </span>
              <p className="mt-2 text-xs text-stone-500 dark:text-stone-400 leading-relaxed font-sans max-w-md">
                Owned and published by Glen-Clayton Johnson. A bespoke editorial theme prioritizing human reading cadence, typographic rigor, optical dark mode contrast, Video Mode essays, and Search Console readiness.
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-sans font-medium text-stone-500 dark:text-stone-400 block">
                Connect & Follow
              </span>
              <SocialLinks size="sm" />
            </div>
          </div>

          {/* Newsletter & Utility Links */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div className="p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100/50 dark:bg-stone-900/40 space-y-3 font-sans">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  <span>The Sunday Dispatch Newsletter</span>
                </span>
                <span className="text-[11px] text-stone-400">Weekly · No spam</span>
              </div>

              {newsletterSub ? (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-medium break-all">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>Subscribed as {newsletterSub.email}</span>
                  </span>
                  <button
                    type="button"
                    onClick={onOpenNewsletter}
                    className="min-h-[38px] px-3 py-1.5 text-xs font-medium border border-stone-300 dark:border-stone-700 rounded-lg text-stone-800 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
                  >
                    Manage
                  </button>
                </div>
              ) : (
                <form onSubmit={handleQuickSubscribe} className="flex flex-col sm:flex-row items-stretch gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email for weekly essays..."
                    aria-label="Footer newsletter email"
                    className="flex-1 text-base sm:text-xs px-3.5 py-2.5 sm:py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-500"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-stone-900 dark:bg-stone-100 dark:text-stone-900 rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap shrink-0"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>{isSubmitting ? 'Subscribing...' : 'Subscribe'}</span>
                  </button>
                </form>
              )}
            </div>

            <div className="flex flex-wrap items-center lg:justify-end gap-x-5 gap-y-2 text-xs text-stone-600 dark:text-stone-400 font-sans">
              {onOpenTemplateExport && (
                <button
                  onClick={onOpenTemplateExport}
                  className="min-h-[36px] flex items-center gap-1.5 font-medium text-stone-800 dark:text-stone-200 hover:text-stone-950 dark:hover:text-white transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download HTML Theme</span>
                </button>
              )}
              <button
                onClick={onOpenAssistant}
                className="min-h-[36px] flex items-center gap-1.5 hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ask Gemini</span>
              </button>
              {onSelectTab && (
                <>
                  <button
                    onClick={() => onSelectTab('video')}
                    className="min-h-[36px] hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
                  >
                    Video Mode
                  </button>
                  <button
                    onClick={() => onSelectTab('analytics')}
                    className="min-h-[36px] hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
                  >
                    SEO & GA4
                  </button>
                  <button
                    onClick={() => onSelectTab('about')}
                    className="min-h-[36px] hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
                  >
                    Colophon
                  </button>
                </>
              )}
              <button
                onClick={scrollToTop}
                className="min-h-[36px] flex items-center gap-1.5 hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                <span>Back to top</span>
              </button>
              <button
                onClick={resetTheme}
                className="min-h-[36px] flex items-center gap-1.5 hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
                title="Reset theme and font preferences to default"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset theme</span>
              </button>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-400 dark:text-stone-500 font-sans text-center sm:text-left">
          <p>© 2026 Glen-Clayton Johnson. All rights reserved. Set in Newsreader & Plus Jakarta Sans.</p>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-3 gap-y-1">
            {onOpenPrivacy && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenPrivacy('privacy')}
                  className="hover:text-stone-700 dark:hover:text-stone-300 transition-colors"
                >
                  Privacy Policy
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenPrivacy('terms')}
                  className="hover:text-stone-700 dark:hover:text-stone-300 transition-colors"
                >
                  Terms
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenPrivacy('contact')}
                  className="hover:text-stone-700 dark:hover:text-stone-300 transition-colors"
                >
                  Contact
                </button>
                <span aria-hidden="true">·</span>
              </>
            )}
            <a
              href="/ads.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-stone-700 dark:hover:text-stone-300 transition-colors"
            >
              ads.txt
            </a>
            <span aria-hidden="true">·</span>
            <span>68ch Optimal Measure</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

