import React, { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import {
  Check,
  Code,
  Copy,
  Download,
  Eye,
  FileCode,
  FolderArchive,
  Monitor,
  Smartphone,
  X,
} from 'lucide-react';
import { Article, ColorMode, TemplateExportOptions, TrackingConfig } from '../types';
import { useTheme } from '../context/ThemeContext';
import {
  generateMultiFilePackage,
  generateSingleFileHtml,
  triggerTextDownload,
} from '../utils/htmlTemplateGenerator';

interface TemplateExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  articles: Article[];
  trackingConfig: TrackingConfig;
}

export const TemplateExportModal: React.FC<TemplateExportModalProps> = ({
  isOpen,
  onClose,
  articles,
  trackingConfig,
}) => {
  const { config } = useTheme();

  const [options, setOptions] = useState<TemplateExportOptions>({
    blogTitle: 'Kallos Journal',
    ownerName: 'Glen-Clayton Johnson',
    tagline:
      'Essays on software as literature, digital minimalism, architectural typography, and resisting algorithmic agitation.',
    editionLabel: 'Vol. IV · Issue 28 · Autumn 2026',
    siteUrl: trackingConfig.siteUrl || 'https://kallos.journal',
    includeSampleArticles: true,
    includeDarkModeToggle: true,
    includeNewsletterForm: true,
    includeSocialLinks: true,
    includeVideoMode: true,
    includeTrackingTags: Boolean(trackingConfig.ga4MeasurementId || trackingConfig.searchConsoleToken),
    includeAdSenseSlots: true,
    adsensePublisherId: trackingConfig.adsensePublisherId || '',
    useDropCaps: config.dropCaps,
    colorMode: config.colorMode,
    bodyFont: config.bodyFont,
    fontSize: config.fontSize,
    columnWidth: config.columnWidth,
    lineHeight: config.lineHeight,
  });

  // Sync active theme ergonomics when modal opens
  useEffect(() => {
    if (isOpen) {
      setOptions((prev) => ({
        ...prev,
        colorMode: config.colorMode,
        bodyFont: config.bodyFont,
        fontSize: config.fontSize,
        columnWidth: config.columnWidth,
        lineHeight: config.lineHeight,
        useDropCaps: config.dropCaps,
        siteUrl: trackingConfig.siteUrl || prev.siteUrl,
        adsensePublisherId: trackingConfig.adsensePublisherId || prev.adsensePublisherId,
      }));
    }
  }, [isOpen, config, trackingConfig.siteUrl, trackingConfig.adsensePublisherId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const [viewTab, setViewTab] = useState<'preview' | 'files'>('preview');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [selectedFile, setSelectedFile] = useState<string>('kallos-blog-template.html');
  const [copiedFile, setCopiedFile] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<'idle' | 'html' | 'zip'>('idle');
  const [isZipping, setIsZipping] = useState(false);

  const singleFileHtml = useMemo(
    () => generateSingleFileHtml(options, articles, trackingConfig),
    [options, articles, trackingConfig]
  );

  const packageFiles = useMemo(
    () => generateMultiFilePackage(options, articles, trackingConfig),
    [options, articles, trackingConfig]
  );

  const allInspectableFiles = useMemo(
    () => ({
      'kallos-blog-template.html': singleFileHtml,
      ...packageFiles,
    }),
    [singleFileHtml, packageFiles]
  );

  if (!isOpen) return null;

  const fileNames = Object.keys(allInspectableFiles);
  const activeCode =
    allInspectableFiles[selectedFile as keyof typeof allInspectableFiles] ?? singleFileHtml;

  const handleDownloadSingleHtml = () => {
    const slugTitle = options.blogTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    triggerTextDownload(`${slugTitle || 'kallos-blog'}-template.html`, singleFileHtml);
    setDownloadStatus('html');
    setTimeout(() => setDownloadStatus('idle'), 2400);
  };

  const handleDownloadZipKit = async () => {
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const folderName =
        options.blogTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'kallos-blog-template';

      const root = zip.folder(folderName);
      if (root) {
        Object.entries(packageFiles).forEach(([filename, content]) => {
          root.file(filename, content);
        });
        root.file('standalone-single-file.html', singleFileHtml);
      }

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${folderName}-html-kit.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setDownloadStatus('zip');
      setTimeout(() => setDownloadStatus('idle'), 2400);
    } finally {
      setIsZipping(false);
    }
  };

  const handleCopyActiveFile = () => {
    navigator.clipboard.writeText(activeCode);
    setCopiedFile(true);
    setTimeout(() => setCopiedFile(false), 1800);
  };

  const handleDownloadActiveFile = () => {
    const mime = selectedFile.endsWith('.css')
      ? 'text/css;charset=utf-8'
      : selectedFile.endsWith('.js')
      ? 'application/javascript;charset=utf-8'
      : selectedFile.endsWith('.xml')
      ? 'application/xml;charset=utf-8'
      : selectedFile.endsWith('.md') || selectedFile.endsWith('.txt')
      ? 'text/plain;charset=utf-8'
      : 'text/html;charset=utf-8';
    triggerTextDownload(selectedFile, activeCode, mime);
  };

  const colorModes: Array<{ id: ColorMode; label: string }> = [
    { id: 'light', label: 'Light' },
    { id: 'sepia', label: 'Sepia' },
    { id: 'dark', label: 'Dark' },
    { id: 'oled', label: 'OLED' },
  ];

  const toggleItems: Array<{
    key: keyof Pick<
      TemplateExportOptions,
      | 'includeDarkModeToggle'
      | 'includeSampleArticles'
      | 'includeNewsletterForm'
      | 'includeSocialLinks'
      | 'includeVideoMode'
      | 'useDropCaps'
      | 'includeTrackingTags'
      | 'includeAdSenseSlots'
    >;
    label: string;
    hint: string;
  }> = [
    {
      key: 'includeDarkModeToggle',
      label: '4-Mode Theme Switcher',
      hint: 'Light, Sepia, Dark & OLED button in header',
    },
    {
      key: 'includeSampleArticles',
      label: 'Include Sample Essays',
      hint: 'Preload 6 essays vs 1 clean starter post',
    },
    {
      key: 'includeNewsletterForm',
      label: 'Newsletter Subscribe Card',
      hint: 'Sunday Dispatch signup form & CTA',
    },
    {
      key: 'includeSocialLinks',
      label: 'Social Channels & RSS',
      hint: 'X, GitHub, YouTube, LinkedIn & rss.xml',
    },
    {
      key: 'includeVideoMode',
      label: 'Video Mode Narration',
      hint: 'Built-in Web Speech & chapter captions',
    },
    {
      key: 'useDropCaps',
      label: 'Initial Drop-Cap Letters',
      hint: 'Editorial opening initials on articles',
    },
    {
      key: 'includeAdSenseSlots',
      label: 'Google AdSense Ready Slots',
      hint: 'ads.txt, privacy.html & zero-CLS ad slots',
    },
    {
      key: 'includeTrackingTags',
      label: 'GA4 & Search Console Tags',
      hint:
        trackingConfig.ga4MeasurementId || trackingConfig.searchConsoleToken
          ? 'Includes your configured IDs'
          : 'No GA4/GSC IDs configured yet',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="template-export-title"
    >
      <div className="w-full max-w-6xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden flex flex-col h-[92dvh]">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2
              id="template-export-title"
              className="text-base sm:text-lg font-serif font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2 truncate"
            >
              <FileCode className="w-4 h-4 text-stone-700 dark:text-stone-300 shrink-0" />
              <span className="truncate">HTML Blog Theme Package</span>
            </h2>
            <p className="text-[11px] sm:text-xs font-sans text-stone-500 dark:text-stone-400 truncate">
              Download as a standalone HTML5 file or a multi-file static website kit · No build tools required
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close HTML template download dialog"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Split Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
          {/* Left Configuration Column */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-stone-200 dark:border-stone-800 p-4 sm:p-5 lg:overflow-y-auto space-y-5 font-sans text-xs">
            {/* Publication Details */}
            <div className="space-y-3">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400 block">
                Publication Identity
              </span>

              <div className="space-y-1">
                <label className="text-[11px] text-stone-600 dark:text-stone-300 font-medium block">
                  Blog / Masthead Title
                </label>
                <input
                  type="text"
                  value={options.blogTitle}
                  onChange={(e) => setOptions((prev) => ({ ...prev, blogTitle: e.target.value }))}
                  className="w-full text-base sm:text-xs px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-stone-600 dark:text-stone-300 font-medium block">
                  Owner &amp; Author Attribution
                </label>
                <input
                  type="text"
                  value={options.ownerName}
                  onChange={(e) => setOptions((prev) => ({ ...prev, ownerName: e.target.value }))}
                  className="w-full text-base sm:text-xs px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-stone-600 dark:text-stone-300 font-medium block">
                  Tagline / Description
                </label>
                <textarea
                  rows={2}
                  value={options.tagline}
                  onChange={(e) => setOptions((prev) => ({ ...prev, tagline: e.target.value }))}
                  className="w-full text-base sm:text-xs px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-500"
                />
              </div>
            </div>

            {/* Default Theme Palette */}
            <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-stone-800">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400 block">
                Default Color Palette
              </span>
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-stone-100 dark:bg-stone-800 rounded-lg">
                {colorModes.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, colorMode: mode.id }))}
                    className={`min-h-[36px] rounded text-xs font-medium transition-colors ${
                      options.colorMode === mode.id
                        ? 'bg-white dark:bg-stone-700 text-stone-950 dark:text-stone-50 shadow-xs'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Template Modules */}
            <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-stone-800">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400 block">
                Included Features
              </span>
              <div className="space-y-1.5">
                {toggleItems.map((item) => {
                  const enabled = options[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        setOptions((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                      }
                      aria-pressed={enabled}
                      className={`w-full min-h-[44px] px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-3 transition-colors ${
                        enabled
                          ? 'border-stone-900 dark:border-stone-100 bg-stone-100/80 dark:bg-stone-800/80'
                          : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-stone-900 dark:text-stone-100 block truncate">
                          {item.label}
                        </span>
                        <span className="text-[11px] text-stone-500 dark:text-stone-400 block truncate">
                          {item.hint}
                        </span>
                      </div>
                      <span
                        className={`w-5 h-5 rounded flex items-center justify-center shrink-0 border ${
                          enabled
                            ? 'bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 border-stone-900 dark:border-stone-100'
                            : 'border-stone-300 dark:border-stone-700'
                        }`}
                      >
                        {enabled && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Download Buttons */}
            <div className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-2.5">
              <button
                type="button"
                onClick={handleDownloadSingleHtml}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
              >
                {downloadStatus === 'html' ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>Downloaded Standalone HTML</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Download Single HTML (.html)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadZipKit}
                disabled={isZipping}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 font-semibold flex items-center justify-center gap-2 hover:bg-stone-50 dark:hover:bg-stone-800 disabled:opacity-50 transition-colors"
              >
                {downloadStatus === 'zip' ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Downloaded Full ZIP Kit</span>
                  </>
                ) : (
                  <>
                    <FolderArchive className="w-4 h-4" />
                    <span>{isZipping ? 'Packaging ZIP...' : 'Download Full Static Kit (.zip)'}</span>
                  </>
                )}
              </button>

              <p className="text-[11px] text-stone-500 dark:text-stone-400 text-center leading-relaxed">
                Includes index.html, article.html, privacy.html, styles.css, theme.js, ads.txt, sitemap.xml, robots.txt, rss.xml &amp; README.md.
              </p>
            </div>
          </div>

          {/* Right Live Preview & Code Inspector Column */}
          <div className="lg:col-span-8 flex flex-col min-h-[440px] lg:min-h-0 bg-stone-100/70 dark:bg-stone-950/70">
            {/* Inspector Toolbar */}
            <div className="px-4 py-2.5 border-b border-stone-200 dark:border-stone-800 bg-white/90 dark:bg-stone-900/90 flex flex-wrap items-center justify-between gap-2 font-sans text-xs shrink-0">
              <div className="flex items-center gap-1 p-0.5 bg-stone-100 dark:bg-stone-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setViewTab('preview')}
                  className={`min-h-[34px] px-3 py-1 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    viewTab === 'preview'
                      ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 font-medium shadow-xs'
                      : 'text-stone-500 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Live Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewTab('files')}
                  className={`min-h-[34px] px-3 py-1 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    viewTab === 'files'
                      ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 font-medium shadow-xs'
                      : 'text-stone-500 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  <Code className="w-3.5 h-3.5" />
                  <span>Inspect Files ({fileNames.length})</span>
                </button>
              </div>

              {viewTab === 'preview' ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('desktop')}
                    className={`min-h-[34px] px-2.5 py-1 rounded border flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      previewViewport === 'desktop'
                        ? 'border-stone-900 dark:border-stone-100 bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 font-medium'
                        : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('mobile')}
                    className={`min-h-[34px] px-2.5 py-1 rounded border flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      previewViewport === 'mobile'
                        ? 'border-stone-900 dark:border-stone-100 bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 font-medium'
                        : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Mobile (390px)</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyActiveFile}
                    className="min-h-[34px] px-2.5 py-1 rounded border border-stone-200 dark:border-stone-700 flex items-center gap-1.5 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
                  >
                    {copiedFile ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedFile ? 'Copied' : 'Copy File'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadActiveFile}
                    className="min-h-[34px] px-2.5 py-1 rounded bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 font-medium flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save {selectedFile}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Preview / Code Canvas */}
            {viewTab === 'preview' ? (
              <div className="flex-1 min-h-0 p-3 sm:p-4 flex items-center justify-center overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    previewViewport === 'mobile'
                      ? 'w-[390px] max-w-full rounded-2xl border-4 border-stone-800 dark:border-stone-700 shadow-2xl overflow-hidden'
                      : 'w-full rounded-lg border border-stone-200 dark:border-stone-800 shadow-sm overflow-hidden'
                  }`}
                >
                  <iframe
                    title="HTML Blog Template Live Preview"
                    srcDoc={singleFileHtml}
                    sandbox="allow-scripts"
                    className="w-full h-full bg-white"
                  />
                </div>
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col">
                <div className="px-4 py-2 border-b border-stone-200 dark:border-stone-800 flex items-center gap-1.5 overflow-x-auto bg-stone-50 dark:bg-stone-900 font-mono text-[11px] shrink-0">
                  {fileNames.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setSelectedFile(name)}
                      className={`min-h-[32px] px-2.5 py-1 rounded whitespace-nowrap transition-colors ${
                        selectedFile === name
                          ? 'bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 font-semibold'
                          : 'text-stone-600 dark:text-stone-400 hover:bg-stone-200/70 dark:hover:bg-stone-800'
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <div className="flex-1 min-h-0 overflow-auto bg-stone-950 text-stone-100 p-4 font-mono text-xs leading-relaxed">
                  <pre>
                    <code>{activeCode}</code>
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
