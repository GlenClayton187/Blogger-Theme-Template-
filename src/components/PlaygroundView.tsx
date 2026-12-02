import React, { useMemo, useState } from 'react';
import { PenTool, Eye, Layout, Copy, Check, Film, Download } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { Article } from '../types';
import { VideoEssayPlayer } from './VideoEssayPlayer';
import { generateDraftPostHtml, triggerTextDownload } from '../utils/htmlTemplateGenerator';

const PRESETS = {
  essay: {
    title: 'The Solitude of the Craftsperson',
    subtitle: 'Why deep creative work demands long stretches of unbroken quietude.',
    category: 'Essays',
    readTime: '4 min read',
    content: `When we surrender our working hours to real-time notification streams, we sacrifice the cognitive depth required to produce enduring work.

The Roman architect Vitruvius noted that a structure requires three qualities: firmitas (strength), utilitas (utility), and venustas (beauty). Modern digital creation often obsesses over velocity while abandoning all three.

> "To sit quietly in a room and allow a single complex idea to develop over hours is becoming an act of counter-cultural resistance."

If we wish to build tools and literature that withstand the test of decades, we must rebuild the physical and mental sanctuaries where patience is cultivated.`,
  },
  technical: {
    title: 'Zero-Allocation State Machines in TypeScript',
    subtitle: 'Constructing predictable transition systems without runtime memory churn.',
    category: 'Engineering',
    readTime: '6 min read',
    content: `State management in high-throughput frontend applications frequently suffers from excessive object allocations during rapid user input cycles.

By structuring our transitions as deterministic lookup tables indexed by integer flags, we eliminate garbage collection pauses entirely:

\`\`\`typescript
type StateId = 0 | 1 | 2; // IDLE | STREAMING | PAUSED
type ActionId = 10 | 11;  // NEXT | HALT

const TRANSITIONS: Record<number, StateId> = {
  [0 | (10 << 2)]: 1, // IDLE + NEXT -> STREAMING
  [1 | (11 << 2)]: 2, // STREAMING + HALT -> PAUSED
};
\`\`\`

Notice that by packing state and action into a single 32-bit integer key, state transitions compile into a single lookup instruction with zero auxiliary allocations.`,
  },
};

export const PlaygroundView: React.FC = () => {
  const {
    config,
    getFontFamilyClass,
    getColumnWidthClass,
    getFontSizeClass,
    getLineHeightClass,
  } = useTheme();

  const [title, setTitle] = useState(PRESETS.essay.title);
  const [subtitle, setSubtitle] = useState(PRESETS.essay.subtitle);
  const [category, setCategory] = useState(PRESETS.essay.category);
  const [readTime, setReadTime] = useState(PRESETS.essay.readTime);
  const [content, setContent] = useState(PRESETS.essay.content);
  const [videoUrl, setVideoUrl] = useState('');
  const [viewMode, setViewMode] = useState<'split' | 'preview' | 'video'>('split');
  const [copied, setCopied] = useState(false);
  const [exportedHtml, setExportedHtml] = useState(false);

  const draftArticle: Article = useMemo(() => {
    const paragraphs = content
      .split('\n\n')
      .map((b) => b.trim())
      .filter((b) => b && !b.startsWith('>') && !b.startsWith('```'));

    return {
      id: 'live-draft',
      slug: 'live-draft',
      title: title || 'Untitled Draft',
      subtitle: subtitle || 'Live draft preview',
      excerpt: paragraphs[0] || subtitle || title,
      date: 'Draft',
      readTime,
      category: 'Essays',
      coverImage: '/src/assets/images/hero_editorial_minimal_1794254123000.jpg',
      videoUrl: videoUrl.trim() || undefined,
      author: {
        name: 'Glen-Clayton Johnson',
        role: 'Owner & Author',
        avatar: '',
        bio: 'Creator, owner, and principal author of Kallos.',
      },
      featuredTier: 'standard',
      content: [
        {
          id: 'draft-sec-1',
          heading: '01. Draft Screening',
          paragraphs: paragraphs.length > 0 ? paragraphs : ['Begin writing to generate live Video Mode chapters.'],
        },
      ],
      tags: [category],
    };
  }, [title, subtitle, category, readTime, content, videoUrl]);

  const loadPreset = (key: 'essay' | 'technical') => {
    const p = PRESETS[key];
    setTitle(p.title);
    setSubtitle(p.subtitle);
    setCategory(p.category);
    setReadTime(p.readTime);
    setContent(p.content);
  };

  const copyMarkdown = () => {
    const fullDoc = `# ${title}\n## ${subtitle}\n\n*${category} · ${readTime}*\n\n${content}`;
    navigator.clipboard.writeText(fullDoc);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const exportDraftHtml = () => {
    const html = generateDraftPostHtml(
      {
        title,
        subtitle,
        category,
        content,
        ownerName: 'Glen-Clayton Johnson',
      },
      config
    );
    const slug =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'essay-draft';
    triggerTextDownload(`${slug}.html`, html);
    setExportedHtml(true);
    setTimeout(() => setExportedHtml(false), 2000);
  };

  // Simple parser to render markdown preview
  const renderFormattedPreview = () => {
    const blocks = content.split('\n\n');
    const words = (title + ' ' + subtitle + ' ' + content).trim().replace(/\s+/g, ' ').split(' ').filter(Boolean);
    const liveWordCount = words.length;
    const liveReadingTime = `${Math.max(1, Math.ceil(liveWordCount / 200))} min read`;

    return (
      <article
        className={`w-full mx-auto ${getColumnWidthClass()} ${getFontFamilyClass()} ${getFontSizeClass()} ${getLineHeightClass()} text-stone-800 dark:text-stone-200 transition-all`}
      >
        <header className="mb-10 space-y-4">
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 font-sans tracking-wide">
            <span className="uppercase tracking-widest font-semibold text-stone-900 dark:text-stone-100">
              {category}
            </span>
            <span>·</span>
            <span>Today</span>
            <span>·</span>
            <span className="font-medium text-stone-800 dark:text-stone-200">
              {liveReadingTime}
            </span>
            <span>·</span>
            <span>{liveWordCount.toLocaleString()} words</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl font-serif font-bold text-stone-900 dark:text-stone-50 leading-tight"
            style={{ textWrap: 'balance' }}
          >
            {title || 'Untitled Draft'}
          </h1>

          {subtitle && (
            <p className="text-base sm:text-lg text-stone-600 dark:text-stone-300 font-serif italic">
              {subtitle}
            </p>
          )}

          <div className="pt-2 border-t border-stone-200 dark:border-stone-800 flex items-center gap-3 text-xs font-sans text-stone-500">
            <span>By Glen-Clayton Johnson</span>
            <span>·</span>
            <span>Published in Kallos Theme</span>
          </div>
        </header>

        <div className="space-y-6">
          {blocks.map((block, idx) => {
            const isFirst = idx === 0;

            // Blockquote
            if (block.startsWith('>')) {
              const quoteText = block.replace(/^>\s*/, '').replace(/"/g, '');
              return (
                <div key={idx} className="my-8 py-5 border-t border-b border-stone-200 dark:border-stone-800">
                  <blockquote className="text-lg sm:text-xl font-serif italic text-stone-900 dark:text-stone-100 leading-relaxed">
                    “{quoteText}”
                  </blockquote>
                </div>
              );
            }

            // Code block
            if (block.startsWith('```')) {
              const lines = block.split('\n');
              const codeLines = lines.slice(1, lines.length - 1).join('\n');
              return (
                <div
                  key={idx}
                  className="my-6 rounded-lg overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-950 text-stone-100 font-mono text-xs p-4 leading-relaxed"
                >
                  <pre>
                    <code>{codeLines}</code>
                  </pre>
                </div>
              );
            }

            // Standard Paragraph
            return (
              <p
                key={idx}
                className={isFirst && config.dropCaps ? 'drop-cap' : ''}
              >
                {block}
              </p>
            );
          })}
        </div>
      </article>
    );
  };

  return (
    <div className="w-full py-6 sm:py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Playground Toolbar */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
          <div>
            <h1 className="text-2xl font-serif font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <PenTool className="w-5 h-5 text-stone-700 dark:text-stone-300 shrink-0" />
              <span>Live Theme Writer & Tester</span>
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400 font-sans mt-1">
              Type or paste your own article markdown to test how your blog content looks inside this theme.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-sans text-xs w-full lg:w-auto">
            {/* Presets */}
            <span className="text-stone-400 hidden md:inline">Presets:</span>
            <button
              onClick={() => loadPreset('essay')}
              className="min-h-[36px] px-2.5 py-1.5 border border-stone-200 dark:border-stone-800 rounded hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
            >
              Essay
            </button>
            <button
              onClick={() => loadPreset('technical')}
              className="min-h-[36px] px-2.5 py-1.5 border border-stone-200 dark:border-stone-800 rounded hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
            >
              Technical Code
            </button>

            {/* View Mode Toggle */}
            <div className="flex items-center border border-stone-200 dark:border-stone-800 rounded p-0.5">
              <button
                onClick={() => setViewMode('split')}
                className={`min-h-[34px] px-2.5 py-1 rounded transition-colors flex items-center gap-1 whitespace-nowrap ${
                  viewMode === 'split'
                    ? 'bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 font-medium'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
                title="Side by side editor and preview"
              >
                <Layout className="w-3 h-3" />
                <span>Split</span>
              </button>
              <button
                onClick={() => setViewMode('preview')}
                className={`min-h-[34px] px-2.5 py-1 rounded transition-colors flex items-center gap-1 whitespace-nowrap ${
                  viewMode === 'preview'
                    ? 'bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 font-medium'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
                title="Full reading presentation"
              >
                <Eye className="w-3 h-3" />
                <span>Preview</span>
              </button>
              <button
                onClick={() => setViewMode('video')}
                className={`min-h-[34px] px-2.5 py-1 rounded transition-colors flex items-center gap-1 whitespace-nowrap ${
                  viewMode === 'video'
                    ? 'bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 font-medium'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
                title="Preview draft in Video Mode"
              >
                <Film className="w-3 h-3" />
                <span>Video</span>
              </button>
            </div>

            {/* Copy Markdown */}
            <button
              onClick={copyMarkdown}
              className="flex items-center gap-1 min-h-[36px] px-3 py-1.5 border border-stone-200 dark:border-stone-800 rounded hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
              title="Copy markdown text"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            {/* Export Standalone HTML Post */}
            <button
              onClick={exportDraftHtml}
              className="flex items-center gap-1 min-h-[36px] px-3 py-1.5 bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 rounded font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
              title="Download this draft as a standalone HTML post"
            >
              {exportedHtml ? <Check className="w-3 h-3 text-emerald-500" /> : <Download className="w-3 h-3" />}
              <span>{exportedHtml ? 'Exported' : 'Export HTML'}</span>
            </button>
          </div>
        </div>

        {/* Playground Content Area */}
        {viewMode === 'split' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 sm:pt-8">
            {/* Editor Left Column */}
            <div className="lg:col-span-5 space-y-4 font-sans">
              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500">
                  Article Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-base sm:text-sm px-3 py-2 border border-stone-200 dark:border-stone-800 rounded bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-500 font-serif"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500">
                  Subtitle / Deck
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full text-base sm:text-xs px-3 py-2 border border-stone-200 dark:border-stone-800 rounded bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-500 font-serif italic"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500">
                    Category
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full text-base sm:text-xs px-3 py-2 border border-stone-200 dark:border-stone-800 rounded bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500">
                    Estimated Time
                  </label>
                  <input
                    type="text"
                    value={readTime}
                    onChange={(e) => setReadTime(e.target.value)}
                    className="w-full text-base sm:text-xs px-3 py-2 border border-stone-200 dark:border-stone-800 rounded bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500">
                  Optional Direct MP4/WebM URL (for Video Mode)
                </label>
                <input
                  type="url"
                  placeholder="Leave blank to auto-synthesize documentary Video Mode"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full text-base sm:text-xs px-3 py-2 border border-stone-200 dark:border-stone-800 rounded bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] uppercase tracking-wider font-semibold text-stone-500">
                    Prose Content (Markdown supported)
                  </label>
                  <span className="text-[10px] text-stone-400">Quotes: &gt; | Code: ```</span>
                </div>
                <textarea
                  rows={12}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full text-base sm:text-xs p-3 font-mono leading-relaxed border border-stone-200 dark:border-stone-800 rounded bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-500"
                />
              </div>
            </div>

            {/* Live Formatted Theme Preview Right Column */}
            <div className="lg:col-span-7 bg-stone-100/50 dark:bg-stone-900/30 border border-stone-200 dark:border-stone-800 rounded-xl p-5 sm:p-10 lg:overflow-y-auto lg:max-h-[750px]">
              {renderFormattedPreview()}
            </div>
          </div>
        ) : viewMode === 'video' ? (
          <div className="pt-6 sm:pt-8">
            <VideoEssayPlayer
              article={draftArticle}
              externalVideoUrl={videoUrl.trim() || undefined}
              onSwitchToReadMode={() => setViewMode('split')}
            />
          </div>
        ) : (
          <div className="pt-8 sm:pt-12 max-w-3xl mx-auto">
            {renderFormattedPreview()}
          </div>
        )}
      </div>
    </div>
  );
};
