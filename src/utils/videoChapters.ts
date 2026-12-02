import { Article, VideoChapter } from '../types';

/**
 * Generates deterministic video chapters and spoken timing from an article's
 * structured sections (~145 words per minute spoken narration pace).
 */
export function buildVideoChapters(article: Article): {
  chapters: VideoChapter[];
  totalDurationSec: number;
} {
  const chapters: VideoChapter[] = [];
  let cursorSec = 0;

  // Opening title & thesis chapter
  const introText = `${article.title}. ${article.subtitle}`;
  const introWords = introText.trim().split(/\s+/).filter(Boolean).length;
  const introDuration = Math.max(8, Math.round((introWords / 145) * 60));

  chapters.push({
    id: `${article.id}-intro`,
    title: '00. Prologue & Thesis',
    startSec: cursorSec,
    endSec: cursorSec + introDuration,
    summary: article.subtitle,
    narrationText: introText,
  });
  cursorSec += introDuration;

  article.content.forEach((sec, idx) => {
    const bodyText = sec.paragraphs.join(' ');
    const quoteText = sec.pullQuote ? ` ${sec.pullQuote.text}` : '';
    const fullText = `${bodyText}${quoteText}`.trim();
    const wordCount = fullText.split(/\s+/).filter(Boolean).length;
    const duration = Math.max(12, Math.round((wordCount / 145) * 60));

    const chapterTitle =
      sec.heading ||
      (idx === 0 ? '01. Opening Essay' : `0${idx + 1}. Section ${idx + 1}`);

    const firstSentence =
      sec.paragraphs[0]?.split(/(?<=[.!?])\s+/)[0] || article.excerpt;

    chapters.push({
      id: sec.id,
      title: chapterTitle,
      startSec: cursorSec,
      endSec: cursorSec + duration,
      summary: firstSentence,
      narrationText: fullText,
    });

    cursorSec += duration;
  });

  return {
    chapters,
    totalDurationSec: Math.max(15, cursorSec),
  };
}

export function formatVideoTime(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}
