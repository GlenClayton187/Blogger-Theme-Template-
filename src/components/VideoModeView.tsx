import React, { useState } from 'react';
import { Film, Play, BookOpen, Clock, Layers } from 'lucide-react';
import { Article } from '../types';
import { buildVideoChapters, formatVideoTime } from '../utils/videoChapters';
import { VideoEssayPlayer } from './VideoEssayPlayer';

interface VideoModeViewProps {
  articles: Article[];
  onOpenArticleInVideoMode: (article: Article) => void;
  onOpenArticleInReadMode: (article: Article) => void;
}

export const VideoModeView: React.FC<VideoModeViewProps> = ({
  articles,
  onOpenArticleInVideoMode,
  onOpenArticleInReadMode,
}) => {
  const [activeScreening, setActiveScreening] = useState<Article>(articles[0]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = ['all', 'Essays', 'Engineering', 'Design', 'Philosophy'];
  const filtered = articles.filter(
    (a) => selectedCategory === 'all' || a.category === selectedCategory
  );

  return (
    <div className="w-full py-6 sm:py-10 space-y-10 sm:space-y-14">
      {/* Header */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="border-b border-stone-200 dark:border-stone-800 pb-6 sm:pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <span className="text-xs uppercase tracking-widest font-sans font-semibold text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5" />
              Editorial Screening Room
            </span>
            <h1
              className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold tracking-tight text-stone-900 dark:text-stone-50"
              style={{ textWrap: 'balance' }}
            >
              Video Mode Essays
            </h1>
            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 font-serif italic max-w-2xl leading-relaxed">
              Written and owned by Glen-Clayton Johnson. Experience every essay as a paced documentary film with synchronized chapter markers, closed captions, spoken narration, and VideoObject schema indexing.
            </p>
          </div>

          <div className="flex items-center gap-2 font-sans text-xs shrink-0">
            <button
              onClick={() => onOpenArticleInReadMode(activeScreening)}
              className="flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 border border-stone-300 dark:border-stone-700 rounded hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors text-stone-800 dark:text-stone-200 whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Read Full Essay</span>
            </button>
          </div>
        </div>
      </section>

      {/* Featured Screening Theater */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4">
        <VideoEssayPlayer
          article={activeScreening}
          onSwitchToReadMode={() => onOpenArticleInReadMode(activeScreening)}
        />
      </section>

      {/* Video Essay Catalog Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4 font-sans text-xs">
          <span className="uppercase tracking-widest font-semibold text-stone-400 dark:text-stone-500">
            Video Essay Library ({filtered.length})
          </span>

          <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg overflow-x-auto">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[36px] px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                }`}
              >
                {cat === 'all' ? 'All Films' : cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filtered.map((art) => {
            const { chapters, totalDurationSec } = buildVideoChapters(art);
            const isSelected = activeScreening.id === art.id;

            return (
              <article
                key={art.id}
                className={`group flex flex-col justify-between rounded-lg border p-4 transition-colors ${
                  isSelected
                    ? 'border-stone-900 dark:border-stone-100 bg-stone-100/70 dark:bg-stone-900/60'
                    : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                }`}
              >
                <div className="space-y-3">
                  {/* Thumbnail with duration scrim */}
                  <div
                    onClick={() => setActiveScreening(art)}
                    className="relative aspect-16/9 rounded overflow-hidden bg-stone-900 cursor-pointer"
                  >
                    {art.coverImage ? (
                      <img
                        src={art.coverImage}
                        alt={art.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-85 group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-4 bg-stone-900 text-stone-300 font-serif italic text-center text-sm">
                        {art.title}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end justify-between p-3 text-xs font-mono text-stone-100">
                      <span className="inline-flex items-center gap-1">
                        <Play className="w-3 h-3 fill-current" />
                        {isSelected ? 'Now Screening' : 'Screen'}
                      </span>
                      <span className="tabular-nums">
                        {formatVideoTime(totalDurationSec)}
                      </span>
                    </div>
                  </div>

                  {/* Unboxed Metadata */}
                  <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 font-sans">
                    <span className="uppercase tracking-wider font-medium text-stone-900 dark:text-stone-200">
                      {art.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Layers className="w-3 h-3" />
                      {chapters.length} chapters
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="w-3 h-3" />
                      {formatVideoTime(totalDurationSec)}
                    </span>
                  </div>

                  <h3
                    onClick={() => setActiveScreening(art)}
                    className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100 cursor-pointer hover:text-stone-600 dark:hover:text-stone-300 transition-colors"
                    style={{ textWrap: 'balance' }}
                  >
                    {art.title}
                  </h3>
                </div>

                <div className="pt-4 mt-4 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between text-xs font-sans">
                  <button
                    onClick={() => setActiveScreening(art)}
                    className="font-medium text-stone-900 dark:text-stone-100 hover:underline"
                  >
                    Load in theater
                  </button>
                  <button
                    onClick={() => onOpenArticleInVideoMode(art)}
                    className="text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
                  >
                    Open full essay →
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
