import React, { useEffect, useState } from 'react';
import { X, Shield, FileText, Mail, ExternalLink } from 'lucide-react';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'privacy' | 'terms' | 'contact';
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'privacy',
}) => {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms' | 'contact'>(initialTab);

  useEffect(() => {
    if (isOpen) setActiveTab(initialTab);
  }, [isOpen, initialTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="privacy-modal-title"
              className="text-base sm:text-lg font-serif font-bold text-stone-900 dark:text-stone-100 truncate"
            >
              Privacy Policy, Advertising Disclosure &amp; Terms
            </h2>
            <p className="text-[11px] font-sans text-stone-500 dark:text-stone-400">
              Kallos Journal · Owned &amp; Published by Glen-Clayton Johnson
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal and privacy modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/50 flex items-center gap-1.5 font-sans text-xs overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`min-h-[34px] px-3 py-1.5 rounded-md flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'privacy'
                ? 'bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 font-medium'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Privacy &amp; AdSense Cookies</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('terms')}
            className={`min-h-[34px] px-3 py-1.5 rounded-md flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'terms'
                ? 'bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 font-medium'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Terms of Use</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('contact')}
            className={`min-h-[34px] px-3 py-1.5 rounded-md flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'contact'
                ? 'bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 font-medium'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Publisher Contact</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 font-sans text-xs sm:text-[13px] text-stone-700 dark:text-stone-300 leading-relaxed flex-1">
          {activeTab === 'privacy' && (
            <>
              <div className="space-y-1.5">
                <h3 className="text-sm font-serif font-bold text-stone-900 dark:text-stone-100">
                  1. Information &amp; Reader Preferences
                </h3>
                <p>
                  Kallos Journal, published by <strong>Glen-Clayton Johnson</strong>, stores display preferences (color scheme, font family, typography scale, and saved reading list bookmarks) locally inside your browser storage. When you subscribe to <em>The Sunday Dispatch</em> newsletter, your email address and cadence preference are used solely to deliver published essays.
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-sm font-serif font-bold text-stone-900 dark:text-stone-100">
                  2. Google AdSense &amp; Third-Party Advertising Cookies
                </h3>
                <p>
                  When Google AdSense is enabled on this publication, third-party vendors—including Google—use cookies to serve ads based on your prior visits to this website or other websites on the internet.
                </p>
                <p>
                  Google’s use of advertising cookies enables it and its partners to serve ads based on visits to this site and/or other sites across the web. You may opt out of personalized advertising at any time by visiting{' '}
                  <a
                    href="https://adssettings.google.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-stone-900 dark:text-stone-100 underline underline-offset-4 font-medium"
                  >
                    Google Ads Settings <ExternalLink className="w-3 h-3" />
                  </a>{' '}
                  or{' '}
                  <a
                    href="https://www.aboutads.info/choices/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-stone-900 dark:text-stone-100 underline underline-offset-4 font-medium"
                  >
                    aboutads.info <ExternalLink className="w-3 h-3" />
                  </a>
                  .
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-sm font-serif font-bold text-stone-900 dark:text-stone-100">
                  3. Analytics &amp; Consent Choices
                </h3>
                <p>
                  Where configured by the publisher, Google Analytics 4 runs with IP anonymization enabled (<code className="font-mono text-[11px]">anonymize_ip: true</code>) to measure aggregate readership and engagement time. You may clear cookies or disable JavaScript storage in your browser settings at any time.
                </p>
              </div>
            </>
          )}

          {activeTab === 'terms' && (
            <>
              <div className="space-y-1.5">
                <h3 className="text-sm font-serif font-bold text-stone-900 dark:text-stone-100">
                  Intellectual Property &amp; Authorship
                </h3>
                <p>
                  All original essays, editorial prose, Video Mode transcripts, and layout designs on Kallos Journal are © 2026 <strong>Glen-Clayton Johnson</strong>. Short excerpts may be quoted with explicit attribution and a canonical link back to the original essay.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-serif font-bold text-stone-900 dark:text-stone-100">
                  Advertising &amp; Editorial Independence
                </h3>
                <p>
                  Sponsored or display advertisements served via Google AdSense are visually separated and clearly labeled as <em>Advertisement</em>. Advertising partners do not influence the editorial views or conclusions expressed by Glen-Clayton Johnson.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-serif font-bold text-stone-900 dark:text-stone-100">
                  Downloadable HTML Theme Usage
                </h3>
                <p>
                  HTML blog template packages exported from this site may be customized and deployed on personal or commercial publications with ownership attribution configurable for your domain.
                </p>
              </div>
            </>
          )}

          {activeTab === 'contact' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 space-y-2">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 block">
                  Publisher &amp; Editorial Inquiries
                </span>
                <p className="text-sm font-serif font-semibold text-stone-900 dark:text-stone-100">
                  Glen-Clayton Johnson
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  For AdSense compliance verification, privacy requests, syndication rights, or reader correspondence:
                </p>
                <a
                  href="mailto:johnsonglen482@gmail.com?subject=Kallos%20Journal%20Inquiry"
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-stone-900 dark:text-stone-100 underline underline-offset-4 pt-1"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>johnsonglen482@gmail.com</span>
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/50 flex items-center justify-between text-[11px] text-stone-500 font-sans">
          <span>Effective Date: December 2026</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 py-1.5 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 rounded hover:opacity-90 transition-opacity"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
