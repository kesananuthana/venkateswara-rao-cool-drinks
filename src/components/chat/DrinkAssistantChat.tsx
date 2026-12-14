import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MessageCircle, Send, X } from 'lucide-react';
import { BUSINESS_INFO } from '../../data/business';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_QUESTIONS = [
  'What drinks are on the menu?',
  'How is Red Sugandha prepared?',
  'Tell me about the ₹100 bottle',
  'How much is Orange Soda?',
];

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: `Welcome to ${BUSINESS_INFO.name}! Ask me about our Red Sugandha, Lemon Soda, Orange Soda, Buttermilk, ₹100 take-home bottles, or how each glass is mixed fresh.`,
};

function FormattedMessageText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={idx} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}

export function DrinkAssistantChat() {
  const prefersReducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const responseCacheRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      const timer = window.setTimeout(() => inputRef.current?.focus(), 120);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, messages.length, prefersReducedMotion]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const getCacheKey = (conversation: ChatMessage[], question: string) => {
    const normalized = question.trim().toLowerCase();
    if (QUICK_QUESTIONS.some((q) => q.toLowerCase() === normalized)) {
      return `quick::${normalized}`;
    }
    const prevAssistant = [...conversation]
      .reverse()
      .find((m) => m.role === 'assistant');
    return `${prevAssistant ? prevAssistant.id : 'root'}::${normalized}`;
  };

  const requestReply = async (conversation: ChatMessage[], cacheKey: string) => {
    const cached = responseCacheRef.current.get(cacheKey);
    if (cached) {
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: cached,
        },
      ]);
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: conversation.map(({ role, text }) => ({ role, text })),
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };

      if (!response.ok || !data.reply) {
        setErrorMsg(
          data.error ?? 'Something went wrong while answering your question. Please try again.'
        );
        return;
      }

      responseCacheRef.current.set(cacheKey, data.reply);
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: data.reply as string,
        },
      ]);
    } catch {
      setErrorMsg('Unable to reach the drink assistant right now. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMessage];
    const cacheKey = getCacheKey(messages, trimmed);
    setMessages(nextMessages);
    setInput('');
    await requestReply(nextMessages, cacheKey);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const retryLastMessage = async () => {
    if (isLoading) return;
    const lastUserIndex = [...messages].map((m) => m.role).lastIndexOf('user');
    if (lastUserIndex === -1) return;
    const lastUser = messages[lastUserIndex];
    const cacheKey = getCacheKey(messages.slice(0, lastUserIndex), lastUser.text);
    await requestReply(messages, cacheKey);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-label="Venkateswara Rao Cool Drinks Chat Assistant"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mb-3 flex h-[470px] max-h-[78vh] w-[calc(100vw-2rem)] max-w-[380px] flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_60px_rgba(48,39,39,0.22)] border border-[#302727]/12"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 bg-[#D2042D] px-4 py-3.5 text-white">
              <div className="min-w-0">
                <h2 className="font-display text-base font-semibold truncate">
                  Drink Menu Assistant
                </h2>
                <p className="text-xs text-white/85 truncate">
                  {BUSINESS_INFO.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat assistant"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition-colors hover:bg-white/25 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Messages Stream */}
            <div className="flex-1 overflow-y-auto bg-[#FFF9F0] px-4 py-4 space-y-3">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                        isUser
                          ? 'bg-[#D2042D] text-white rounded-br-sm'
                          : 'bg-white text-[#302727] border border-[#302727]/8 rounded-bl-sm shadow-[0_2px_8px_rgba(48,39,39,0.04)]'
                      }`}
                    >
                      <FormattedMessageText text={msg.text} />
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 text-sm text-[#302727]/70 border border-[#302727]/8">
                    Checking menu details...
                  </div>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start justify-between gap-2.5 rounded-2xl bg-[#FCE1E6] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#D2042D]"
                >
                  <span>{errorMsg}</span>
                  <button
                    type="button"
                    onClick={() => void retryLastMessage()}
                    className="mt-0.5 shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#D2042D] hover:bg-[#FFF9F0] cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Quick Question Controls */}
              {messages.length <= 2 && !isLoading && (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {QUICK_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="rounded-xl bg-[#FFF0A8]/85 px-3 py-1.5 text-xs font-medium text-[#302727] transition-colors hover:bg-[#FFF0A8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-[#302727]/10 bg-white p-3"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about drinks, prices, or bottles..."
                aria-label="Ask a question about Venkateswara Rao Cool Drinks"
                maxLength={500}
                disabled={isLoading}
                className="min-w-0 flex-1 rounded-xl bg-[#FFF9F0] px-3.5 py-2.5 text-sm text-[#302727] placeholder:text-[#302727]/50 border border-[#302727]/12 focus:border-[#D2042D] focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D2042D] text-white transition-colors hover:bg-[#A80324] disabled:opacity-45 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D]"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close drink assistant chat' : 'Open drink assistant chat'}
        className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[#D2042D] px-4 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(210,4,45,0.32)] transition-all duration-200 hover:bg-[#A80324] hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D] focus-visible:ring-offset-2"
      >
        {isOpen ? (
          <X className="h-4 w-4" aria-hidden="true" />
        ) : (
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
        )}
        <span className="whitespace-nowrap">Ask About Drinks</span>
      </button>
    </div>
  );
}
