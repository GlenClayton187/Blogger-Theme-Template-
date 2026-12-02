import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Send,
  Sparkles,
  Globe,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  Square,
  BookOpen,
  AlertCircle,
} from 'lucide-react';
import { Article, AssistantMessage, AssistantSource, NavTab } from '../types';

interface GeminiAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: NavTab;
  selectedArticle: Article | null;
  articleMode: 'read' | 'video';
  articles: Article[];
  onSelectArticle: (article: Article, mode?: 'read' | 'video') => void;
  onSelectTab: (tab: NavTab) => void;
}

export const GeminiAssistantDrawer: React.FC<GeminiAssistantDrawerProps> = ({
  isOpen,
  onClose,
  activeTab,
  selectedArticle,
  articleMode,
  articles,
  onSelectArticle,
  onSelectTab,
}) => {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const quickPrompts = selectedArticle
    ? [
        `Summarize the key ideas of "${selectedArticle.title}" in 3 points.`,
        `Explain the main argument of "${selectedArticle.title}" simply.`,
        `Which other essays on Glen-Clayton Johnson’s blog pair well with this one?`,
      ]
    : [
        'Recommend an essay by Glen-Clayton Johnson based on digital minimalism.',
        'Help me outline a new essay draft on slow software and typography.',
        'How do Video Mode and Search Console schema work on this blog?',
      ];

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const handleClear = () => {
    handleStop();
    setMessages([]);
  };

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isStreaming) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const assistantId = `a-${Date.now() + 1}`;
    const placeholderAssistant: AssistantMessage = {
      id: assistantId,
      role: 'assistant',
      text: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const historyForApi = [...messages, userMsg]
      .filter((m) => !m.isError && m.text.trim().length > 0)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg, placeholderAssistant]);
    setInput('');
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/gemini/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForApi,
          useWebSearch,
          context: {
            activeTab,
            articleMode,
            activeArticleSlug: selectedArticle?.slug || null,
            activeArticleTitle: selectedArticle?.title || null,
          },
        }),
      });

      if (!response.ok || !response.body) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || `Request failed with status ${response.status}.`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const cleanLine = line.trim();
          if (!cleanLine.startsWith('data:')) continue;
          const jsonStr = cleanLine.slice(5).trim();
          if (!jsonStr) continue;

          try {
            const event = JSON.parse(jsonStr) as {
              type: 'delta' | 'done' | 'error';
              text?: string;
              sources?: AssistantSource[];
              error?: string;
            };

            if (event.type === 'delta' && event.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, text: m.text + event.text } : m
                )
              );
            } else if (event.type === 'done') {
              if (event.sources && event.sources.length > 0) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, sources: event.sources } : m
                  )
                );
              }
            } else if (event.type === 'error') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        text: event.error || 'Gemini assistant encountered an error.',
                        isError: true,
                      }
                    : m
                )
              );
            }
          } catch {
            // ignore partial JSON event frames
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId && !m.text
              ? { ...m, text: 'Response stopped.' }
              : m
          )
        );
      } else {
        const msg =
          err instanceof Error ? err.message : 'Unable to connect to the Gemini assistant.';
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, text: msg, isError: true } : m
          )
        );
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Detect any essay titles mentioned in a response so users can jump straight to them
  const findMentionedArticles = (text: string) => {
    const lower = text.toLowerCase();
    return articles.filter((a) => lower.includes(a.title.toLowerCase()));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Gemini AI Assistant"
        className="w-full max-w-lg h-dvh bg-white dark:bg-stone-900 border-l border-stone-200 dark:border-stone-800 shadow-2xl flex flex-col font-sans"
      >
        {/* Top Bar */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-serif font-bold text-stone-900 dark:text-stone-100 truncate">
                Gemini Editorial Assistant
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                {selectedArticle
                  ? `Reading: ${selectedArticle.title}`
                  : `Glen-Clayton Johnson · ${activeTab === 'feed' ? 'Home Feed' : activeTab}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setUseWebSearch((v) => !v)}
              className={`flex items-center gap-1 min-h-[38px] px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap ${
                useWebSearch
                  ? 'border-stone-900 dark:border-stone-100 bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900'
                  : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
              title="Toggle live Google Search grounding"
            >
              <Globe className="w-3 h-3" />
              <span className="hidden xs:inline sm:inline">Web Search</span>
            </button>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center p-1.5 text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 border border-stone-200 dark:border-stone-800 rounded-lg transition-colors"
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center p-1.5 text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 rounded-lg transition-colors"
              aria-label="Close Gemini Assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Conversation Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {messages.length === 0 ? (
            <div className="space-y-6 pt-4">
              <div className="space-y-2">
                <h3 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100">
                  How can I help?
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                  Ask me to summarize Glen-Clayton Johnson’s essays, explain typographic or engineering ideas, brainstorm drafts for the Live Writer, or answer questions with optional Google Search grounding.
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-stone-400 dark:text-stone-500 block">
                  Suggested Prompts
                </span>
                <div className="space-y-2">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="w-full text-left p-3 rounded-lg border border-stone-200 dark:border-stone-800 hover:border-stone-400 dark:hover:border-stone-600 hover:bg-stone-50 dark:hover:bg-stone-800/40 text-xs text-stone-700 dark:text-stone-200 transition-colors leading-relaxed"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('playground');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
                >
                  Open Live Writer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('video');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
                >
                  Open Video Mode
                </button>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const mentioned =
                msg.role === 'assistant' && !msg.isError
                  ? findMentionedArticles(msg.text)
                  : [];

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col space-y-1.5 ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div className="flex items-center gap-2 text-[11px] text-stone-400 dark:text-stone-500">
                    <span className="font-medium text-stone-600 dark:text-stone-300">
                      {msg.role === 'user' ? 'You' : 'Gemini'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{msg.timestamp}</span>
                  </div>

                  <div
                    className={`max-w-[92%] rounded-xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900'
                        : msg.isError
                        ? 'border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                        : 'border border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-950/60 text-stone-800 dark:text-stone-200'
                    }`}
                  >
                    {msg.isError && (
                      <div className="flex items-center gap-1.5 font-semibold mb-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Assistant Notice</span>
                      </div>
                    )}
                    {msg.text || (isStreaming ? 'Thinking...' : '')}
                  </div>

                  {/* Quick Essay Links + Copy Utility for Assistant Replies */}
                  {msg.role === 'assistant' && msg.text && !msg.isError && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.text)}
                        className="inline-flex items-center gap-1 text-[11px] text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 transition-colors"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      {mentioned.map((art) => (
                        <button
                          key={art.id}
                          type="button"
                          onClick={() => {
                            onSelectArticle(art, 'read');
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 text-[11px] text-stone-600 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white underline underline-offset-2"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>Open “{art.title}”</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Grounded Search Sources */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="pt-1 space-y-1 text-[11px] text-stone-500 dark:text-stone-400 max-w-[92%]">
                      <span className="font-semibold text-stone-600 dark:text-stone-300 block">
                        Sources:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {msg.sources.slice(0, 4).map((src) => (
                          <a
                            key={src.uri}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-stone-900 dark:hover:text-stone-100"
                          >
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                            <span className="truncate max-w-[180px]">{src.title}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-3.5 sm:p-4 border-t border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/60 space-y-2"
        >
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              placeholder="Ask Gemini about any essay, writing idea, or SEO question..."
              className="flex-1 resize-none text-base sm:text-xs px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-500 leading-relaxed"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={handleStop}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2.5 rounded-lg bg-stone-800 dark:bg-stone-200 text-white dark:text-stone-900 hover:opacity-90 transition-opacity shrink-0"
                title="Stop generating"
                aria-label="Stop generating"
              >
                <Square className="w-4 h-4 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2.5 rounded-lg bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 hover:opacity-90 disabled:opacity-40 transition-opacity shrink-0"
                title="Send message"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex items-center justify-between text-[11px] text-stone-400">
            <span className="hidden sm:inline">Enter to send · Shift+Enter for new line</span>
            <span className="sm:hidden">Tap send to ask Gemini</span>
            <span>Powered by Gemini</span>
          </div>
        </form>
      </aside>
    </div>
  );
};
