import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Subtitles,
  Maximize2,
  Minimize2,
  SkipBack,
  SkipForward,
  BookOpen,
} from 'lucide-react';
import { Article } from '../types';
import { buildVideoChapters, formatVideoTime } from '../utils/videoChapters';

interface VideoEssayPlayerProps {
  article: Article;
  onSwitchToReadMode?: () => void;
  externalVideoUrl?: string;
}

export const VideoEssayPlayer: React.FC<VideoEssayPlayerProps> = ({
  article,
  onSwitchToReadMode,
  externalVideoUrl,
}) => {
  const { chapters, totalDurationSec } = useMemo(
    () => buildVideoChapters(article),
    [article]
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [showCaptions, setShowCaptions] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isTheaterExpanded, setIsTheaterExpanded] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [imageReady, setImageReady] = useState(false);
  const lastSpokenChapterRef = useRef<string | null>(null);

  const resolvedVideoUrl = externalVideoUrl || article.videoUrl;
  const isDirectVideoFile = Boolean(
    resolvedVideoUrl && /\.(mp4|webm|ogg)(\?|$)/i.test(resolvedVideoUrl)
  );

  // Determine active chapter from currentTime
  const activeChapterIndex = useMemo(() => {
    const found = chapters.findIndex(
      (c) => currentTime >= c.startSec && currentTime < c.endSec
    );
    return found === -1 ? chapters.length - 1 : found;
  }, [chapters, currentTime]);

  const activeChapter = chapters[activeChapterIndex] ?? chapters[0];

  // Current caption sentence inside the active chapter
  const activeCaption = useMemo(() => {
    if (!activeChapter) return '';
    const sentences = activeChapter.narrationText
      .split(/(?<=[.!?])\s+/)
      .filter(Boolean);
    if (sentences.length === 0) return activeChapter.summary;
    const chapterDuration = Math.max(1, activeChapter.endSec - activeChapter.startSec);
    const elapsedInChapter = Math.max(0, currentTime - activeChapter.startSec);
    const ratio = Math.min(0.999, elapsedInChapter / chapterDuration);
    const sentenceIdx = Math.floor(ratio * sentences.length);
    return sentences[sentenceIdx] ?? sentences[0];
  }, [activeChapter, currentTime]);

  // Preload cover image for canvas Ken Burns rendering
  useEffect(() => {
    setImageReady(false);
    if (!article.coverImage) {
      imageRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = article.coverImage;
    img.onload = () => {
      imageRef.current = img;
      setImageReady(true);
    };
    img.onerror = () => {
      imageRef.current = null;
      setImageReady(false);
    };
  }, [article.coverImage]);

  // Reset playback when switching article
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    lastSpokenChapterRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [article.id]);

  // Playback timer loop
  useEffect(() => {
    if (!isPlaying || isDirectVideoFile) return;

    const interval = setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.25 * playbackSpeed;
        if (next >= totalDurationSec) {
          setIsPlaying(false);
          return totalDurationSec;
        }
        return next;
      });
    }, 250);

    return () => clearInterval(interval);
  }, [isPlaying, playbackSpeed, totalDurationSec, isDirectVideoFile]);

  // Synchronized Web Speech Narration when voiceEnabled is true
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (!isPlaying || !voiceEnabled || isDirectVideoFile) {
      window.speechSynthesis.cancel();
      if (!isPlaying) {
        lastSpokenChapterRef.current = null;
      }
      return;
    }

    if (activeChapter && lastSpokenChapterRef.current !== activeChapter.id) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(activeChapter.narrationText);
      utterance.rate = playbackSpeed;
      utterance.pitch = 1.0;
      utterance.volume = 0.9;
      lastSpokenChapterRef.current = activeChapter.id;
      window.speechSynthesis.speak(utterance);
    }
  }, [isPlaying, voiceEnabled, activeChapter, playbackSpeed, isDirectVideoFile]);

  // Cleanup speechSynthesis on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Draw documentary Canvas frame
  useEffect(() => {
    if (isDirectVideoFile) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Background base
    ctx.fillStyle = '#0c0a09';
    ctx.fillRect(0, 0, w, h);

    const progress = totalDurationSec > 0 ? currentTime / totalDurationSec : 0;

    // Render cover photo with subtle Ken Burns pan & zoom
    if (imageReady && imageRef.current) {
      const img = imageRef.current;
      const scale = 1.04 + Math.sin(progress * Math.PI) * 0.08;
      const panX = (progress - 0.5) * 32;
      const panY = Math.cos(progress * Math.PI * 2) * 10;

      const imgRatio = img.width / img.height;
      const canvasRatio = w / h;
      let drawW = w * scale;
      let drawH = h * scale;
      if (imgRatio > canvasRatio) {
        drawW = drawH * imgRatio;
      } else {
        drawH = drawW / imgRatio;
      }
      const dx = (w - drawW) / 2 - panX;
      const dy = (h - drawH) / 2 - panY;

      ctx.save();
      ctx.globalAlpha = 0.56;
      ctx.drawImage(img, dx, dy, drawW, drawH);
      ctx.restore();
    } else {
      // Minimalist architectural light gradient for essays without cover photos
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#1c1917');
      grad.addColorStop(0.5, '#292524');
      grad.addColorStop(1, '#0c0a09');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Editorial cinema scrim
    const scrim = ctx.createLinearGradient(0, 0, 0, h);
    scrim.addColorStop(0, 'rgba(12, 10, 9, 0.55)');
    scrim.addColorStop(0.5, 'rgba(12, 10, 9, 0.25)');
    scrim.addColorStop(1, 'rgba(12, 10, 9, 0.88)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h);

    // Top-left chapter badge text (unboxed editorial typography)
    ctx.fillStyle = 'rgba(245, 245, 244, 0.72)';
    ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `${article.category.toUpperCase()}  ·  ${activeChapter?.title || ''}`,
      48,
      54
    );

    // Center title card during Prologue
    if (activeChapterIndex === 0) {
      ctx.fillStyle = '#fafaf9';
      ctx.font = '600 42px "Newsreader", Georgia, serif';
      wrapCanvasText(ctx, article.title, 48, h * 0.4, w - 96, 52);

      ctx.fillStyle = 'rgba(231, 229, 228, 0.85)';
      ctx.font = 'italic 20px "Newsreader", Georgia, serif';
      wrapCanvasText(ctx, article.subtitle, 48, h * 0.58, w - 140, 28);

      ctx.fillStyle = 'rgba(214, 211, 209, 0.9)';
      ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`By ${article.author.name}`, 48, h * 0.72);
    } else {
      // Subtle section headline on upper middle
      ctx.fillStyle = 'rgba(250, 250, 249, 0.92)';
      ctx.font = '600 28px "Newsreader", Georgia, serif';
      wrapCanvasText(
        ctx,
        activeChapter?.title || article.title,
        48,
        h * 0.38,
        w - 140,
        36
      );
    }

    // Synchronized Closed Captions overlay at bottom
    if (showCaptions && activeCaption) {
      ctx.fillStyle = 'rgba(12, 10, 9, 0.72)';
      const boxY = h - 118;
      ctx.fillRect(48, boxY, w - 96, 82);

      ctx.fillStyle = '#fafaf9';
      ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
      wrapCanvasText(ctx, activeCaption, 68, boxY + 32, w - 136, 26);
    }
  }, [
    currentTime,
    totalDurationSec,
    imageReady,
    activeChapter,
    activeChapterIndex,
    activeCaption,
    showCaptions,
    article.category,
    article.title,
    article.subtitle,
    isDirectVideoFile,
  ]);

  // Keyboard shortcuts when player is mounted
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 'c') {
        setShowCaptions((c) => !c);
      } else if (e.key.toLowerCase() === 'm') {
        setVoiceEnabled((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const jumpToChapter = (idx: number) => {
    const target = chapters[idx];
    if (!target) return;
    lastSpokenChapterRef.current = null;
    setCurrentTime(target.startSec);
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    lastSpokenChapterRef.current = null;
    setCurrentTime(Number(e.target.value));
  };

  return (
    <div
      className={`rounded-xl border border-stone-200 dark:border-stone-800 overflow-hidden bg-stone-950 text-stone-100 transition-all ${
        isTheaterExpanded ? 'shadow-2xl' : ''
      }`}
    >
      {/* Top Theater Bar */}
      <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 border-b border-stone-800 flex items-center justify-between gap-3 bg-stone-950 text-xs font-sans">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <span className="text-stone-400 uppercase tracking-widest text-[10px] sm:text-[11px] font-medium shrink-0">
            Video Mode
          </span>
          <span className="text-stone-600 shrink-0" aria-hidden="true">
            ·
          </span>
          <span className="text-stone-200 truncate">{article.title}</span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onSwitchToReadMode && (
            <button
              onClick={onSwitchToReadMode}
              className="flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded border border-stone-700 hover:bg-stone-800 text-stone-300 hover:text-white transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Read Mode</span>
            </button>
          )}

          <button
            onClick={() => setIsTheaterExpanded((prev) => !prev)}
            className="hidden lg:inline-flex items-center justify-center min-h-[36px] min-w-[36px] p-1.5 rounded border border-stone-800 hover:bg-stone-800 text-stone-400 hover:text-white transition-colors"
            title={isTheaterExpanded ? 'Compact theater' : 'Expand theater view'}
            aria-label="Toggle theater width"
          >
            {isTheaterExpanded ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Main Split: Video Viewport + Synchronized Chapter Rail */}
      <div className={`grid grid-cols-1 ${isTheaterExpanded ? '' : 'lg:grid-cols-12'}`}>
        {/* 16:9 Video Canvas */}
        <div className={`${isTheaterExpanded ? '' : 'lg:col-span-8'} bg-black flex flex-col`}>
          <div className="relative aspect-16/9 w-full bg-black overflow-hidden">
            {isDirectVideoFile ? (
              <video
                src={resolvedVideoUrl}
                controls
                className="w-full h-full object-contain"
              />
            ) : (
              <>
                <canvas
                  ref={canvasRef}
                  width={1280}
                  height={720}
                  onClick={() => setIsPlaying((p) => !p)}
                  className="w-full h-full object-cover cursor-pointer"
                />

                {!isPlaying && (
                  <button
                    onClick={() => setIsPlaying(true)}
                    className="absolute inset-0 m-auto w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-stone-100/95 text-stone-950 flex items-center justify-center hover:scale-105 transition-transform shadow-xl"
                    aria-label="Play video essay"
                  >
                    <Play className="w-6 h-6 fill-current ml-0.5" />
                  </button>
                )}
              </>
            )}
          </div>

          {/* Transport & Scrubber Controls (for synthesized canvas mode) */}
          {!isDirectVideoFile && (
            <div className="px-3.5 sm:px-4 py-3 bg-stone-950 border-t border-stone-800 space-y-2.5">
              {/* Scrubber with comfortable touch hit area */}
              <div className="relative flex items-center py-1.5">
                <input
                  type="range"
                  min={0}
                  max={totalDurationSec}
                  step={0.25}
                  value={currentTime}
                  onChange={handleScrub}
                  className="w-full h-2 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-stone-100"
                  aria-label="Seek video timeline"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 text-xs font-sans">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    onClick={() =>
                      jumpToChapter(Math.max(0, activeChapterIndex - 1))
                    }
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center p-1.5 text-stone-400 hover:text-white transition-colors"
                    title="Previous chapter"
                    aria-label="Previous chapter"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => setIsPlaying((p) => !p)}
                    className="w-9 h-9 rounded-full bg-stone-100 text-stone-950 flex items-center justify-center hover:bg-white transition-colors shrink-0"
                    title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                  >
                    {isPlaying ? (
                      <Pause className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    )}
                  </button>

                  <button
                    onClick={() =>
                      jumpToChapter(
                        Math.min(chapters.length - 1, activeChapterIndex + 1)
                      )
                    }
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center p-1.5 text-stone-400 hover:text-white transition-colors"
                    title="Next chapter"
                    aria-label="Next chapter"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>

                  <span className="ml-1 sm:ml-2 font-mono tabular-nums text-[11px] text-stone-300">
                    {formatVideoTime(currentTime)} / {formatVideoTime(totalDurationSec)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  {/* Voice narration mute/unmute */}
                  <button
                    onClick={() => setVoiceEnabled((v) => !v)}
                    className={`flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded border text-[11px] transition-colors ${
                      voiceEnabled
                        ? 'border-stone-700 text-stone-100 bg-stone-900'
                        : 'border-stone-800 text-stone-500 hover:text-stone-300'
                    }`}
                    title="Toggle spoken narration (M)"
                    aria-label="Toggle spoken narration"
                  >
                    {voiceEnabled ? (
                      <Volume2 className="w-3.5 h-3.5" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {voiceEnabled ? 'Voice On' : 'Muted'}
                    </span>
                  </button>

                  {/* Captions toggle */}
                  <button
                    onClick={() => setShowCaptions((c) => !c)}
                    className={`flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded border text-[11px] transition-colors ${
                      showCaptions
                        ? 'border-stone-700 text-stone-100 bg-stone-900'
                        : 'border-stone-800 text-stone-500 hover:text-stone-300'
                    }`}
                    title="Toggle closed captions (C)"
                    aria-label="Toggle closed captions"
                  >
                    <Subtitles className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">CC</span>
                  </button>

                  {/* Playback Speed */}
                  <div className="flex items-center border border-stone-800 rounded p-0.5">
                    {[0.75, 1.0, 1.25, 1.5].map((spd) => (
                      <button
                        key={spd}
                        onClick={() => setPlaybackSpeed(spd)}
                        className={`min-h-[28px] px-2 py-0.5 font-mono text-[10px] rounded transition-colors ${
                          playbackSpeed === spd
                            ? 'bg-stone-200 text-stone-950 font-semibold'
                            : 'text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Synchronized Chapter & Transcript Rail */}
        <div
          className={`${
            isTheaterExpanded ? 'border-t border-stone-800' : 'lg:col-span-4 border-t lg:border-t-0 lg:border-l border-stone-800'
          } bg-stone-950/90 flex flex-col max-h-[320px] lg:max-h-[460px]`}
        >
          <div className="px-4 py-3 border-b border-stone-800 flex items-center justify-between text-xs font-sans">
            <span className="uppercase tracking-widest text-[11px] font-semibold text-stone-400">
              Chapters & Transcript ({chapters.length})
            </span>
            <span className="font-mono text-[11px] text-stone-500 tabular-nums">
              {formatVideoTime(totalDurationSec)}
            </span>
          </div>

          <div className="overflow-y-auto divide-y divide-stone-800/70 flex-1">
            {chapters.map((chap, idx) => {
              const isActive = idx === activeChapterIndex;
              return (
                <button
                  key={chap.id}
                  onClick={() => jumpToChapter(idx)}
                  className={`w-full text-left px-4 py-3 transition-colors space-y-1 ${
                    isActive
                      ? 'bg-stone-900 text-stone-50'
                      : 'text-stone-400 hover:bg-stone-900/50 hover:text-stone-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-sans">
                    <span className={`font-medium truncate ${isActive ? 'text-white' : ''}`}>
                      {chap.title}
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-stone-500 shrink-0">
                      {formatVideoTime(chap.startSec)}
                    </span>
                  </div>
                  <p className="text-[11px] font-serif text-stone-400 line-clamp-2 leading-relaxed">
                    {chap.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;
  let lineCount = 0;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[n] + ' ';
      currentY += lineHeight;
      lineCount++;
      if (lineCount >= 3) break;
    } else {
      line = testLine;
    }
  }
  if (lineCount < 3 && line.trim()) {
    ctx.fillText(line.trim(), x, currentY);
  }
}
