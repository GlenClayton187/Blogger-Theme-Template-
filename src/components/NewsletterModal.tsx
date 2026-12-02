import React, { useState, useEffect } from 'react';
import { X, Mail, Check, Bell, ArrowRight } from 'lucide-react';
import { NewsletterCadence, NewsletterSubscription } from '../types';
import { SocialLinks } from './SocialLinks';

interface NewsletterModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: NewsletterSubscription | null;
  onSubscribe: (sub: NewsletterSubscription) => Promise<void> | void;
  onUnsubscribe: () => void;
}

const TOPIC_OPTIONS = [
  'Essays',
  'Typography & Design',
  'Software Craft',
  'Philosophy',
  'Video Mode',
];

const CADENCE_OPTIONS: Array<{ id: NewsletterCadence; label: string; desc: string }> = [
  { id: 'weekly', label: 'Sunday Dispatch', desc: 'One curated letter every Sunday' },
  { id: 'per-post', label: 'Every New Essay', desc: 'Delivered when published' },
  { id: 'monthly', label: 'Monthly Digest', desc: 'Archive summary once a month' },
];

export const NewsletterModal: React.FC<NewsletterModalProps> = ({
  isOpen,
  onClose,
  subscription,
  onSubscribe,
  onUnsubscribe,
}) => {
  const [email, setEmail] = useState(subscription?.email || '');
  const [cadence, setCadence] = useState<NewsletterCadence>(subscription?.cadence || 'weekly');
  const [topics, setTopics] = useState<string[]>(
    subscription?.topics?.length ? subscription.topics : ['Essays', 'Typography & Design', 'Video Mode']
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(!subscription);

  useEffect(() => {
    if (isOpen) {
      setEmail(subscription?.email || '');
      setCadence(subscription?.cadence || 'weekly');
      setTopics(
        subscription?.topics?.length
          ? subscription.topics
          : ['Essays', 'Typography & Design', 'Video Mode']
      );
      setIsEditing(!subscription);
      setErrorMsg(null);
    }
  }, [isOpen, subscription]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleTopic = (topic: string) => {
    setTopics((prev) =>
      prev.includes(topic)
        ? prev.length > 1
          ? prev.filter((t) => t !== topic)
          : prev
        : [...prev, topic]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubscribe({
        email: cleanEmail,
        cadence,
        topics,
        subscribedAt: new Date().toISOString(),
      });
      setIsEditing(false);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save subscription right now.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="newsletter-modal-title"
        className="w-full max-w-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden flex flex-col font-sans max-h-[92dvh]"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Mail className="w-4 h-4 text-stone-700 dark:text-stone-300 shrink-0" />
            <span className="text-xs font-medium text-stone-500 dark:text-stone-400 truncate">
              The Sunday Dispatch · Glen-Clayton Johnson
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close newsletter dialog"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center p-1.5 text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 rounded transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          {subscription && !isEditing ? (
            <div className="space-y-5">
              <div className="p-5 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 space-y-3">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
                  <Check className="w-4 h-4" />
                  <span>Subscribed to Glen-Clayton Johnson’s Newsletter</span>
                </div>
                <p className="text-sm font-serif text-stone-900 dark:text-stone-100">
                  Dispatches will be sent to <span className="font-semibold">{subscription.email}</span>.
                </p>
                <div className="text-xs text-stone-500 dark:text-stone-400 space-y-1">
                  <p>
                    Cadence:{' '}
                    <span className="text-stone-800 dark:text-stone-200 font-medium">
                      {CADENCE_OPTIONS.find((c) => c.id === subscription.cadence)?.label || 'Sunday Dispatch'}
                    </span>
                  </p>
                  <p>
                    Topics:{' '}
                    <span className="text-stone-800 dark:text-stone-200 font-medium">
                      {subscription.topics.join(' · ')}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="px-4 py-2 text-xs font-medium border border-stone-300 dark:border-stone-700 rounded-lg text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                >
                  Update preferences
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUnsubscribe();
                    setIsEditing(true);
                  }}
                  className="px-3 py-2 text-xs text-stone-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                >
                  Unsubscribe
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <h2
                  id="newsletter-modal-title"
                  className="text-2xl font-serif font-bold text-stone-900 dark:text-stone-50 tracking-tight"
                  style={{ textWrap: 'balance' }}
                >
                  Quiet prose, straight to your inbox.
                </h2>
                <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                  Join readers of <span className="font-medium text-stone-900 dark:text-stone-100">Glen-Clayton Johnson</span> for unhurried essays on software craft, typographic design, and Video Mode films. Zero ad trackers, unsubscribe anytime.
                </p>
              </div>

              {/* Email Field */}
              <div className="space-y-1.5">
                <label
                  htmlFor="newsletter-modal-email"
                  className="text-xs font-medium text-stone-700 dark:text-stone-300 block"
                >
                  Email address
                </label>
                <input
                  id="newsletter-modal-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="reader@domain.com"
                  className="w-full text-base sm:text-sm px-3.5 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-500"
                />
              </div>

              {/* Cadence Segmented Selector */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-stone-700 dark:text-stone-300 block">
                  Delivery frequency
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {CADENCE_OPTIONS.map((opt) => {
                    const active = cadence === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCadence(opt.id)}
                        className={`p-2.5 text-left rounded-lg border transition-colors ${
                          active
                            ? 'border-stone-900 dark:border-stone-100 bg-stone-100 dark:bg-stone-800 text-stone-950 dark:text-stone-50'
                            : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:border-stone-300 dark:hover:border-stone-700'
                        }`}
                      >
                        <span className="text-xs font-semibold block">{opt.label}</span>
                        <span className="text-[11px] opacity-80 block mt-0.5">{opt.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Topic Selection */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-stone-700 dark:text-stone-300 block">
                  Topics to include
                </span>
                <div className="flex flex-wrap gap-2">
                  {TOPIC_OPTIONS.map((topic) => {
                    const selected = topics.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => toggleTopic(topic)}
                        className={`min-h-[36px] px-3 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                          selected
                            ? 'border-stone-900 dark:border-stone-100 bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 font-medium'
                            : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:border-stone-400 dark:hover:border-stone-600'
                        }`}
                      >
                        {topic}
                      </button>
                    );
                  })}
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[44px] w-full flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-stone-900 dark:bg-stone-100 dark:text-stone-900 rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Subscribing...' : subscription ? 'Save Preferences' : 'Subscribe to Newsletter'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          )}

          {/* Social Channels inside Modal */}
          <div className="pt-5 border-t border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-stone-500 dark:text-stone-400">
              Follow Glen-Clayton Johnson
            </span>
            <SocialLinks size="sm" />
          </div>
        </div>
      </div>
    </div>
  );
};
