import React, { useEffect, useState } from 'react';
import {
  Search,
  Sliders,
  Moon,
  Sun,
  BookOpen,
  Bookmark,
  Mail,
  Check,
  Menu,
  X,
  Sparkles,
  Download,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { ColorMode, NavTab } from '../types';
import { SocialLinks } from './SocialLinks';

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenSearch: () => void;
  onOpenThemeStudio: () => void;
  onOpenBookmarks: () => void;
  onOpenNewsletter: () => void;
  onOpenAssistant: () => void;
  onOpenTemplateExport: () => void;
  isSubscribed: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  onOpenSearch,
  onOpenThemeStudio,
  onOpenBookmarks,
  onOpenNewsletter,
  onOpenAssistant,
  onOpenTemplateExport,
  isSubscribed,
}) => {
  const { config, setColorMode, bookmarks } = useTheme();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobileMenuOpen]);

  const cycleTheme = () => {
    if (config.colorMode === 'light') {
      setColorMode('sepia');
    } else if (config.colorMode === 'sepia') {
      setColorMode('dark');
    } else if (config.colorMode === 'dark') {
      setColorMode('oled');
    } else {
      setColorMode('light');
    }
  };

  const getThemeIcon = () => {
    switch (config.colorMode) {
      case 'light':
        return <Sun className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      case 'sepia':
        return <BookOpen className="w-4 h-4 text-amber-700 dark:text-amber-300" />;
      case 'dark':
        return <Moon className="w-4 h-4 text-stone-300" />;
      case 'oled':
        return <Moon className="w-4 h-4 text-white fill-white" />;
    }
  };

  const getThemeName = () => {
    switch (config.colorMode) {
      case 'light':
        return 'Light';
      case 'sepia':
        return 'Sepia Paper';
      case 'dark':
        return 'Dark';
      case 'oled':
        return 'OLED';
    }
  };

  const navItems: Array<{ id: NavTab; label: string }> = [
    { id: 'feed', label: 'Essays' },
    { id: 'archive', label: 'Archive' },
    { id: 'video', label: 'Video Mode' },
    { id: 'analytics', label: 'SEO & GA4' },
    { id: 'playground', label: 'Live Writer' },
  ];

  const mobileNavItems: Array<{ id: NavTab; label: string; desc: string }> = [
    { id: 'feed', label: 'Essays', desc: 'Featured editorial feed' },
    { id: 'archive', label: 'Archive', desc: 'Complete chronological index' },
    { id: 'video', label: 'Video Mode', desc: 'Narrated screening room' },
    { id: 'analytics', label: 'SEO & GA4', desc: 'Search Console & competitive lab' },
    { id: 'playground', label: 'Live Writer', desc: 'Draft & preview markdown essays' },
    { id: 'about', label: 'Colophon', desc: 'Design constitution & ownership' },
  ];

  const colorModes: Array<{ id: ColorMode; label: string }> = [
    { id: 'light', label: 'Light' },
    { id: 'sepia', label: 'Sepia' },
    { id: 'dark', label: 'Dark' },
    { id: 'oled', label: 'OLED' },
  ];

  const handleMobileNav = (tab: NavTab) => {
    onSelectTab(tab);
    setIsMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-stone-50/90 dark:bg-stone-950/90 border-b border-stone-200 dark:border-stone-800 transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 md:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          onClick={() => handleMobileNav('feed')}
          className="text-base sm:text-lg font-serif font-bold tracking-tight text-stone-900 dark:text-stone-100 hover:opacity-80 transition-opacity truncate min-w-0 text-left focus:outline-none py-2"
        >
          Glen-Clayton Johnson
        </button>

        {/* Zone 2: 5 concise single-line text navigation links (Desktop & Tablet >= md) */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600 dark:text-stone-300">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`transition-colors whitespace-nowrap shrink-0 hover:text-stone-950 dark:hover:text-white ${
                activeTab === item.id
                  ? 'text-stone-950 dark:text-white font-semibold underline underline-offset-8 decoration-1 decoration-stone-900 dark:decoration-stone-100'
                  : ''
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Compact utility tools + Primary Subscribe CTA + Mobile Menu trigger */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Quick Search */}
          <button
            onClick={onOpenSearch}
            className="flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] md:min-h-0 md:min-w-0 p-2 md:px-2.5 md:py-1.5 text-xs text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 border border-stone-200 dark:border-stone-800 rounded hover:bg-stone-100 dark:hover:bg-stone-900 transition-colors whitespace-nowrap shrink-0"
            title="Search articles (Press ⌘K)"
            aria-label="Search articles"
          >
            <Search className="w-4 h-4 md:w-3.5 md:h-3.5" />
            <kbd className="hidden lg:inline text-[10px] font-mono text-stone-400 dark:text-stone-500 bg-stone-100 dark:bg-stone-800 px-1 py-0.5 rounded">
              ⌘K
            </kbd>
          </button>

          {/* Bookmarks (desktop bar; moved to mobile drawer on < md) */}
          <button
            onClick={onOpenBookmarks}
            className="hidden md:inline-flex relative p-2 text-stone-600 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white border border-stone-200 dark:border-stone-800 rounded hover:bg-stone-100 dark:hover:bg-stone-900 transition-colors shrink-0"
            title={`Saved Reading List${bookmarks.length > 0 ? ` (${bookmarks.length})` : ''}`}
            aria-label="View Saved Reading List"
          >
            <Bookmark className={`w-3.5 h-3.5 ${bookmarks.length > 0 ? 'fill-current' : ''}`} />
          </button>

          {/* Theme Quick Toggle (desktop bar; moved to mobile drawer on < md) */}
          <button
            onClick={cycleTheme}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-stone-700 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white border border-stone-200 dark:border-stone-800 rounded hover:bg-stone-100 dark:hover:bg-stone-900 transition-colors whitespace-nowrap shrink-0"
            title={`Current: ${getThemeName()} mode. Click to cycle`}
            aria-label={`Toggle theme: current ${getThemeName()}`}
          >
            {getThemeIcon()}
            <span className="hidden xl:inline text-xs">{getThemeName()}</span>
          </button>

          {/* Reader & Typography Settings Studio (desktop bar; moved to mobile drawer on < md) */}
          <button
            onClick={onOpenThemeStudio}
            className="hidden md:inline-flex p-2 text-stone-600 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white border border-stone-200 dark:border-stone-800 rounded hover:bg-stone-100 dark:hover:bg-stone-900 transition-colors shrink-0"
            title="Open Typography & Theme Customizer"
            aria-label="Customize theme and typography"
          >
            <Sliders className="w-3.5 h-3.5" />
          </button>

          {/* Primary Subscribe CTA */}
          <button
            onClick={onOpenNewsletter}
            className={`flex items-center gap-1.5 min-h-[40px] md:min-h-0 px-3 sm:px-3.5 py-1.5 text-xs font-medium rounded transition-opacity whitespace-nowrap shrink-0 ${
              isSubscribed
                ? 'border border-stone-300 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 text-stone-900 dark:text-stone-100 hover:opacity-85'
                : 'bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 hover:opacity-90'
            }`}
            title={isSubscribed ? 'Manage newsletter subscription' : 'Subscribe to Glen-Clayton Johnson newsletter'}
          >
            {isSubscribed ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="hidden sm:inline">Subscribed</span>
              </>
            ) : (
              <>
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span>Subscribe</span>
              </>
            )}
          </button>

          {/* Mobile Menu Toggle (< md) */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] -mr-1.5 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-900 rounded-lg transition-colors shrink-0"
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer (< md) */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-stone-200 dark:border-stone-800 bg-stone-50/98 dark:bg-stone-950/98 backdrop-blur-md max-h-[calc(100dvh-4rem)] overflow-y-auto">
          <div className="max-w-6xl mx-auto px-4 py-5 space-y-6 font-sans">
            {/* Primary Navigation Links */}
            <nav aria-label="Mobile navigation" className="grid grid-cols-1 gap-1.5">
              {mobileNavItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleMobileNav(item.id)}
                    className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-lg text-left flex items-center justify-between gap-3 transition-colors ${
                      isActive
                        ? 'bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900'
                        : 'text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-900'
                    }`}
                  >
                    <div>
                      <span className="text-sm font-serif font-semibold block">{item.label}</span>
                      <span
                        className={`text-[11px] block ${
                          isActive ? 'text-stone-300 dark:text-stone-600' : 'text-stone-500 dark:text-stone-400'
                        }`}
                      >
                        {item.desc}
                      </span>
                    </div>
                    {isActive && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </nav>

            {/* Theme Color Mode Switcher */}
            <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-2.5">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400 block">
                Reading Theme
              </span>
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg">
                {colorModes.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setColorMode(mode.id)}
                    className={`min-h-[40px] rounded-md text-xs font-medium transition-colors ${
                      config.colorMode === mode.id
                        ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                        : 'text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mobile Utilities: Reading List, Typography Studio, Download HTML, Ask Gemini */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenBookmarks();
                }}
                className="min-h-[44px] px-3.5 py-2.5 rounded-lg border border-stone-200 dark:border-stone-800 flex items-center justify-between text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-900 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Bookmark className={`w-4 h-4 ${bookmarks.length > 0 ? 'fill-current' : ''}`} />
                  Saved List
                </span>
                <span className="font-mono text-[11px] text-stone-500">({bookmarks.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenThemeStudio();
                }}
                className="min-h-[44px] px-3.5 py-2.5 rounded-lg border border-stone-200 dark:border-stone-800 flex items-center gap-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-900 transition-colors"
              >
                <Sliders className="w-4 h-4" />
                <span>Typography Studio</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenTemplateExport();
                }}
                className="min-h-[44px] px-3.5 py-2.5 rounded-lg border border-stone-200 dark:border-stone-800 flex items-center gap-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-900 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download HTML Theme</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenAssistant();
                }}
                className="min-h-[44px] px-3.5 py-2.5 rounded-lg bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 flex items-center justify-center gap-2 text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                <Sparkles className="w-4 h-4" />
                <span>Ask Gemini</span>
              </button>
            </div>

            {/* Social Links inside Mobile Drawer */}
            <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-col gap-2.5">
              <span className="text-[11px] text-stone-500 dark:text-stone-400">
                Follow Glen-Clayton Johnson
              </span>
              <SocialLinks size="sm" />
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
