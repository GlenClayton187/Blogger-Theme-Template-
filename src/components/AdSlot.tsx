import React, { useEffect, useRef } from 'react';
import { TrackingConfig } from '../types';
import { isValidAdSensePublisherId, isValidAdSlotId } from '../utils/adsenseAudit';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface AdSlotProps {
  trackingConfig: TrackingConfig;
  placement: 'feed' | 'article';
  onOpenAdSenseStudio?: () => void;
}

export const AdSlot: React.FC<AdSlotProps> = ({
  trackingConfig,
  placement,
  onOpenAdSenseStudio,
}) => {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedKeyRef = useRef<string>('');

  const publisherId = trackingConfig.adsensePublisherId?.trim() || '';
  const hasValidPub = isValidAdSensePublisherId(publisherId);

  const rawSlot =
    placement === 'feed'
      ? trackingConfig.adsenseSlotFeed?.trim()
      : trackingConfig.adsenseSlotArticle?.trim();
  const hasValidSlot = isValidAdSlotId(rawSlot);
  const showPreview = Boolean(trackingConfig.adsenseShowSlotMarkers);

  useEffect(() => {
    if (!hasValidPub || !hasValidSlot || !insRef.current) return;
    const key = `${publisherId}:${rawSlot}:${placement}`;
    if (pushedKeyRef.current === key) return;
    try {
      pushedKeyRef.current = key;
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore AdSense push failures when blocked by content blockers or in preview
    }
  }, [hasValidPub, hasValidSlot, publisherId, rawSlot, placement]);

  // Render only when live AdSense unit is configured or placement preview markers are enabled
  if (!(hasValidPub && hasValidSlot) && !showPreview) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      className={`w-full ${
        placement === 'feed' ? 'max-w-6xl mx-auto px-4 sm:px-6 my-8 sm:my-12' : 'my-10'
      }`}
    >
      <div
        className={`rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100/40 dark:bg-stone-900/30 p-3 sm:p-4 flex flex-col items-center justify-center transition-colors ${
          placement === 'feed' ? 'min-h-[112px]' : 'min-h-[250px]'
        }`}
      >
        <div className="w-full flex items-center justify-between mb-2 font-sans">
          <span className="text-[10px] uppercase tracking-widest font-semibold text-stone-400 dark:text-stone-500">
            Advertisement
          </span>
          {!hasValidPub && onOpenAdSenseStudio && (
            <button
              type="button"
              onClick={onOpenAdSenseStudio}
              className="text-[11px] text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 underline underline-offset-4"
            >
              Configure AdSense Slot
            </button>
          )}
        </div>

        {hasValidPub && hasValidSlot ? (
          <div className="w-full flex justify-center overflow-hidden">
            <ins
              ref={insRef}
              className="adsbygoogle"
              style={{
                display: 'block',
                width: '100%',
                textAlign: placement === 'article' ? 'center' : undefined,
              }}
              data-ad-client={publisherId}
              data-ad-slot={rawSlot}
              data-ad-format={placement === 'article' ? 'fluid' : 'auto'}
              data-ad-layout={placement === 'article' ? 'in-article' : undefined}
              data-full-width-responsive="true"
            />
          </div>
        ) : (
          <div className="text-center py-4 px-2 space-y-1 font-sans">
            <p className="text-xs font-medium text-stone-700 dark:text-stone-300">
              {placement === 'feed'
                ? 'Reserved Responsive Display Unit (Zero-CLS Editorial Slot)'
                : 'Reserved In-Article Native Unit (68ch Column Matched)'}
            </p>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              {hasValidPub
                ? `Publisher ${publisherId} active — add a numeric ${placement} Slot ID in SEO & AdSense Studio to display manual units, or rely on Auto Ads.`
                : 'Preview marker active. Save your Google AdSense ca-pub ID and Slot ID in SEO & AdSense Studio.'}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
