import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, X, Send, RotateCcw, Sparkles, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme, Theme } from '../context/ThemeContext';
import { useNotifications } from '../context/NotificationContext';
import { chatApi, extractErrorMessage, ChatMessagePayload, UiActionPayload } from '../api';

function isRouteAllowedForRole(route: string, role: string): boolean {
  if (route.startsWith('/verify/')) return true;
  if (role === 'CUSTOMER') {
    return route.startsWith('/customer') || route === '/notifications';
  }
  if (role === 'RETAILER') {
    return route.startsWith('/retailer') || route === '/notifications';
  }
  if (role === 'ADMIN') {
    return route.startsWith('/admin') || route === '/notifications';
  }
  return ['/', '/login', '/register', '/register/retailer'].includes(route);
}

interface UiMessage extends ChatMessagePayload {
  id: string;
  actionsExecuted?: string[];
  confirmSummary?: string;
  isError?: boolean;
}

const ROLE_SUGGESTIONS: Record<string, string[]> = {
  CUSTOMER: [
    'Show my active warranties',
    'Check my warranty claims',
    'Do I have any pending purchases?',
  ],
  RETAILER: [
    'Show my retailer analytics',
    'List submitted claims',
    'Show my product inventory',
  ],
  ADMIN: [
    'Show platform analytics',
    'List pending retailer applications',
    'Search customers',
  ],
  GUEST: [
    'How does WarranTrack work?',
    'How do I claim a warranty?',
  ],
};

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx} className="font-semibold">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1 py-0.5 rounded bg-[#17432A]/10 dark:bg-[#245D3B]/60 font-mono text-[11px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedMessage(content: string): React.ReactNode {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1" />;
        }
        const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className="text-[#17432A] dark:text-[#86E4AE] mt-0.5">•</span>
              <span className="flex-1">{renderInlineFormatting(bulletMatch[1])}</span>
            </div>
          );
        }
        const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className="font-semibold text-[#17432A] dark:text-[#86E4AE] shrink-0">{numMatch[1]}</span>
              <span className="flex-1">{renderInlineFormatting(numMatch[2])}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export const ChatbotWidget: React.FC = () => {
  const { user } = useAuth();
  const { setTheme, toggleTheme } = useTheme();
  const { fetchNotifications } = useNotifications();
  const navigate = useNavigate();
  const role = user?.role ?? 'GUEST';

  const executeUiActions = (actions?: UiActionPayload[]) => {
    if (!actions || actions.length === 0) return;
    for (const action of actions) {
      if (action.type === 'NAVIGATE' && action.target && isRouteAllowedForRole(action.target, role)) {
        navigate(action.target);
      } else if (action.type === 'THEME' && action.target) {
        if (action.target === 'toggle') {
          toggleTheme();
        } else if (['light', 'dark', 'system'].includes(action.target)) {
          setTheme(action.target as Theme);
        }
      } else if (action.type === 'REFRESH_NOTIFICATIONS') {
        fetchNotifications();
      } else if (action.type === 'REFRESH_VIEW') {
        window.dispatchEvent(new CustomEvent('warrantrack:refresh'));
      }
    }
  };

  const storageKey = `warrantrack_chat_${user?.id ?? 'guest'}`;

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<UiMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem(`warrantrack_chat_${user?.id ?? 'guest'}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      setMessages(saved ? JSON.parse(saved) : []);
    } catch {
      setMessages([]);
    }
  }, [storageKey]);

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-40)));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages, storageKey]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isLoading]);

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || isLoading) return;

    const userMsg: UiMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!overrideText) setInput('');
    setIsLoading(true);

    try {
      const payload: ChatMessagePayload[] = nextMessages
        .filter((m) => !m.isError)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await chatApi.sendMessage(payload);
      executeUiActions(res.uiActions);
      const confirmAction = res.uiActions?.find((a) => a.type === 'CONFIRM_PROMPT');

      const botMsg: UiMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        actionsExecuted: res.actionsExecuted,
        confirmSummary: confirmAction?.target || undefined,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const errMsg: UiMessage = {
        id: `e-${Date.now()}`,
        role: 'assistant',
        content: extractErrorMessage(err, 'Unable to reach WarranTrack AI right now.'),
        isError: true,
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([]);
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      // Ignore
    }
  };

  const suggestions = ROLE_SUGGESTIONS[role] ?? ROLE_SUGGESTIONS.GUEST;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {isOpen && (
        <div className="mb-3 w-[calc(100vw-2.5rem)] sm:w-[400px] h-[520px] max-h-[78vh] rounded-2xl shadow-2xl border border-[#17432A]/20 dark:border-[#245D3B] bg-white dark:bg-[#112A1B] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-[#17432A] text-[#F3F7F2] px-4 py-3 flex items-center justify-between border-b border-[#245D3B]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#245D3B] flex items-center justify-center text-[#86E4AE]">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm tracking-tight">WarranTrack AI</span>
                  <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#245D3B] text-[#86E4AE] font-medium">
                    {role}
                  </span>
                </div>
                <p className="text-[11px] text-[#C2D6C8]">Groq-powered automation assistant</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  onClick={handleClear}
                  title="Clear conversation"
                  className="p-1.5 rounded-lg hover:bg-[#245D3B] text-[#C2D6C8] hover:text-white transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                title="Close chat"
                className="p-1.5 rounded-lg hover:bg-[#245D3B] text-[#C2D6C8] hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F6F9F5] dark:bg-[#0D2115]">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col justify-center items-center text-center px-3">
                <div className="w-11 h-11 rounded-2xl bg-[#17432A]/10 dark:bg-[#245D3B]/40 flex items-center justify-center text-[#17432A] dark:text-[#86E4AE] mb-3">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-semibold text-[#0C2114] dark:text-[#F0F6F2] mb-1">
                  How can I help you today?
                </h3>
                <p className="text-xs text-[#4A6353] dark:text-[#9BB5A4] mb-4 max-w-[280px]">
                  I can answer questions and perform real actions in WarranTrack on your behalf.
                </p>
                <div className="flex flex-wrap gap-1.5 justify-center">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => handleSend(s)}
                      className="text-xs px-3 py-1.5 rounded-full border border-[#17432A]/20 dark:border-[#245D3B] bg-white dark:bg-[#153321] text-[#17432A] dark:text-[#C8E6D2] hover:bg-[#E8F0E6] dark:hover:bg-[#1E472E] transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  {msg.actionsExecuted && msg.actionsExecuted.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-1 max-w-[88%]">
                      {msg.actionsExecuted.map((action, idx) => (
                        <span
                          key={`${msg.id}-act-${idx}`}
                          className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#17432A]/10 dark:bg-[#245D3B]/60 text-[#17432A] dark:text-[#86E4AE]"
                        >
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          {action}
                        </span>
                      ))}
                    </div>
                  )}

                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed break-words ${
                      msg.role === 'user'
                        ? 'bg-[#17432A] text-white rounded-br-sm whitespace-pre-wrap'
                        : msg.isError
                        ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 rounded-bl-sm flex items-start gap-2 whitespace-pre-wrap'
                        : 'bg-white dark:bg-[#173624] text-[#0C2114] dark:text-[#F0F6F2] border border-[#17432A]/10 dark:border-[#245D3B] rounded-bl-sm shadow-2xs'
                    }`}
                  >
                    {msg.isError && <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                    {msg.role === 'assistant' && !msg.isError ? (
                      renderFormattedMessage(msg.content)
                    ) : (
                      <span>{msg.content}</span>
                    )}
                  </div>
                  {msg.confirmSummary && msg.id === messages[messages.length - 1]?.id && !isLoading && (
                    <div className="mt-1.5 flex items-center gap-2 max-w-[88%]">
                      <button
                        type="button"
                        onClick={() => handleSend('Yes, I confirm. Please proceed.')}
                        className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#17432A] hover:bg-[#1F5938] text-white transition cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSend('Cancel that action.')}
                        className="px-3 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-[#153321] border border-[#17432A]/25 dark:border-[#245D3B] text-[#0C2114] dark:text-[#C8E6D2] hover:bg-[#E8F0E6] dark:hover:bg-[#1E472E] transition cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}

            {isLoading && (
              <div className="flex items-start">
                <div className="bg-white dark:bg-[#173624] border border-[#17432A]/10 dark:border-[#245D3B] rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-[#4A6353] dark:text-[#9BB5A4] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#17432A] dark:text-[#86E4AE]" />
                  <span>Thinking &amp; running actions...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-2.5 bg-white dark:bg-[#112A1B] border-t border-[#17432A]/15 dark:border-[#245D3B] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything or give a command..."
              disabled={isLoading}
              className="flex-1 text-xs sm:text-sm px-3 py-2 rounded-xl bg-[#F3F7F2] dark:bg-[#0D2115] text-[#0C2114] dark:text-[#F0F6F2] placeholder-[#6E8677] border border-transparent focus:border-[#17432A] dark:focus:border-[#86E4AE] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="p-2.5 rounded-xl bg-[#17432A] hover:bg-[#1F5938] disabled:opacity-40 text-white transition-colors shrink-0"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-13 h-13 rounded-full bg-[#17432A] hover:bg-[#1F5938] text-[#86E4AE] shadow-lg hover:shadow-xl border border-[#245D3B] flex items-center justify-center transition-all duration-200 cursor-pointer"
        aria-label={isOpen ? 'Close WarranTrack AI' : 'Open WarranTrack AI'}
        title="WarranTrack AI Assistant"
      >
        {isOpen ? <X className="w-6 h-6" /> : <Bot className="w-6 h-6" />}
      </button>
    </div>
  );
};
