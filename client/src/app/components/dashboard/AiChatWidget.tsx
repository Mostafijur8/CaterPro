'use client';

import { useEffect, useRef, useState } from 'react';
import { authorizedFetch } from '@/app/lib/authorized-fetch';
import DashboardIcon from './icons';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export default function AiChatWidget() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Hello! Tell me your event type, guest count, budget, or preferred menu.',
    },
  ]);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = messagesRef.current;
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, sending]);

  useEffect(() => {
    const openChat = () => setOpen(true);
    window.addEventListener('caterpro-open-ai-chat', openChat);
    return () => window.removeEventListener('caterpro-open-ai-chat', openChat);
  }, []);

  const sendMessage = async () => {
    const trimmed = question.trim();
    if (!trimmed || sending) return;

    setQuestion('');
    setSending(true);
    setMessages((current) => [...current, { role: 'user', text: trimmed }]);

    try {
      const response = await authorizedFetch('/api/chat/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Could not get a response');
      }

      setMessages((current) => [
        ...current,
        { role: 'assistant', text: result.data.reply || 'I could not generate a response.' },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          text: error instanceof Error ? error.message : 'Could not reach the AI assistant.',
        },
      ]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  return (
    <>
      {open && (
        <section className="fixed bottom-20 right-4 z-[70] flex h-[520px] max-h-[calc(100vh-7rem)] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-2xl sm:right-6">
          <header className="flex items-center justify-between bg-orange-600 px-4 py-3 text-white">
            <div>
              <h2 className="text-sm font-bold">CaterPro AI Assistant</h2>
              <p className="text-[11px] text-orange-100">Package recommendations</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1.5 transition hover:bg-orange-700"
              aria-label="Close AI chat"
            >
              <DashboardIcon name="close" className="h-5 w-5" />
            </button>
          </header>

          <div
            ref={messagesRef}
            className="flex-1 space-y-3 overflow-y-auto bg-[#fffbf7] p-3"
            aria-live="polite"
          >
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                  message.role === 'user'
                    ? 'ml-auto bg-orange-600 text-white'
                    : 'bg-white text-gray-700 shadow-sm ring-1 ring-gray-100'
                }`}
              >
                {message.text}
              </div>
            ))}
            {sending && (
              <div className="w-fit rounded-2xl bg-white px-3 py-2 text-sm text-gray-500 shadow-sm ring-1 ring-gray-100">
                Thinking...
              </div>
            )}
          </div>

          <form
            className="flex gap-2 border-t border-gray-100 p-3"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage();
            }}
          >
            <input
              ref={inputRef}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              maxLength={500}
              placeholder="Ask about catering packages..."
              className="min-w-0 flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
            />
            <button
              type="submit"
              disabled={sending || !question.trim()}
              className="rounded-xl bg-orange-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => {
          setOpen((current) => !current);
          window.setTimeout(() => inputRef.current?.focus(), 100);
        }}
        className="fixed bottom-4 right-4 z-[70] flex h-12 items-center gap-2 rounded-full bg-orange-600 px-4 text-sm font-bold text-white shadow-xl transition hover:scale-105 hover:bg-orange-700 sm:bottom-6 sm:right-6"
        aria-label={open ? 'Close AI assistant' : 'Open AI assistant'}
      >
        <DashboardIcon name={open ? 'close' : 'chat'} className="h-5 w-5" />
        <span>{open ? 'Close' : 'AI Chat'}</span>
      </button>
    </>
  );
}
