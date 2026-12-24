'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { authorizedFetch } from '@/app/lib/authorized-fetch';
import type { DashboardRole } from '@/app/lib/dashboard-nav';
import DashboardIcon from './icons';

type ActionStatus = 'Pending' | 'Submitting' | 'Confirmed' | 'Cancelled' | 'Failed' | 'Expired';

interface PendingAction {
  id: string;
  toolName: string;
  summary: string;
  expiresAt: string;
  status: ActionStatus;
  error?: string;
}

interface ChatPackage {
  id: string;
  name: string;
  category: string;
  pricePerPerson?: number;
  minGuests?: number;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  actions?: PendingAction[];
  packages?: ChatPackage[];
}

interface ChatActionResponse {
  success?: boolean;
  message?: string;
  data?: {
    reply?: string;
    conversationId?: string;
    pendingActions?: unknown[];
    packages?: unknown[];
  };
}

const CHAT_COPY: Record<DashboardRole, { welcome: string; subtitle: string; placeholder: string }> = {
  CUSTOMER: {
    welcome:
      "Hello! Ask me to recommend packages, book an event, or check or cancel your bookings. I'll ask you to confirm before any booking changes.",
    subtitle: 'Package recommendations & booking help',
    placeholder: 'Ask about packages or bookings...',
  },
  MANAGER: {
    welcome:
      "Hello! Ask me about your packages or assigned bookings, or tell me what to update. I'll ask you to confirm before making changes.",
    subtitle: 'Your packages & bookings',
    placeholder: 'Ask about your packages or bookings...',
  },
  ADMIN: {
    welcome:
      "Hello! Ask me about CaterPro users, packages, bookings, payments, or statistics, or tell me what to manage. I'll ask you to confirm before changes.",
    subtitle: 'Platform insights & management',
    placeholder: 'Ask about users, bookings, or statistics...',
  },
};

function normalizePendingActions(value: unknown): PendingAction[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((raw) => {
    if (!raw || typeof raw !== 'object') return [];

    const item = raw as Record<string, unknown>;
    const id = typeof item.id === 'string' ? item.id : '';
    const summary = typeof item.summary === 'string' ? item.summary : '';

    if (!id || !summary) return [];

    return [
      {
        id,
        toolName: typeof item.toolName === 'string' ? item.toolName : 'action',
        summary,
        expiresAt: typeof item.expiresAt === 'string' ? item.expiresAt : '',
        status: 'Pending' as const,
      },
    ];
  });
}

function normalizePackages(value: unknown): ChatPackage[] {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  const packages: ChatPackage[] = [];

  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;

    const item = raw as Record<string, unknown>;
    const id = typeof item.id === 'string' ? item.id : '';
    const name = typeof item.name === 'string' ? item.name.trim() : '';

    if (!id || !name || seen.has(id)) continue;
    seen.add(id);

    packages.push({
      id,
      name,
      category: typeof item.category === 'string' ? item.category : '',
      pricePerPerson:
        typeof item.pricePerPerson === 'number' ? item.pricePerPerson : undefined,
      minGuests: typeof item.minGuests === 'number' ? item.minGuests : undefined,
    });
  }

  return packages.slice(0, 6);
}

function formatToolName(value: string) {
  return value
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function formatExpiry(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function AiChatWidget({ role = 'CUSTOMER' }: { role?: DashboardRole }) {
  const copy = CHAT_COPY[role];
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: copy.welcome,
    },
  ]);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const busyActionsRef = useRef<Set<string>>(new Set());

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

  const updateAction = (
    messageIndex: number,
    actionId: string,
    patch: Partial<PendingAction>,
  ) => {
    setMessages((current) =>
      current.map((message, index) =>
        index === messageIndex
          ? {
              ...message,
              actions: message.actions?.map((action) =>
                action.id === actionId ? { ...action, ...patch } : action,
              ),
            }
          : message,
      ),
    );
  };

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
        body: JSON.stringify({
          question: trimmed,
          ...(conversationId ? { conversationId } : {}),
        }),
      });
      const result = (await response.json()) as ChatActionResponse;

      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.message || 'Could not get a response');
      }

      if (result.data.conversationId) {
        setConversationId(result.data.conversationId);
      }

      const actions = normalizePendingActions(result.data.pendingActions);
      const packages = normalizePackages(result.data.packages);

      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          text: result.data?.reply || 'I could not generate a response.',
          ...(actions.length ? { actions } : {}),
          ...(packages.length ? { packages } : {}),
        },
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

  const resolveAction = async (
    messageIndex: number,
    action: PendingAction,
    mode: 'confirm' | 'cancel',
  ) => {
    if (action.status !== 'Pending' || busyActionsRef.current.has(action.id)) return;

    busyActionsRef.current.add(action.id);
    updateAction(messageIndex, action.id, { status: 'Submitting', error: undefined });

    try {
      const response = await authorizedFetch(
        `/api/chat/actions/${encodeURIComponent(action.id)}/${mode}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
      );

      let result: ChatActionResponse | null = null;
      try {
        result = (await response.json()) as ChatActionResponse;
      } catch {
        result = null;
      }

      if (!response.ok || !result?.success) {
        const errorMessage = result?.message || `Could not ${mode} this action.`;
        updateAction(messageIndex, action.id, {
          status: response.status === 410 ? 'Expired' : 'Failed',
          error: errorMessage,
        });
        setMessages((current) => [...current, { role: 'assistant', text: errorMessage }]);
        return;
      }

      if (mode === 'confirm') {
        const reply = result.data?.reply || result.message || 'Action completed successfully.';
        updateAction(messageIndex, action.id, { status: 'Confirmed' });
        setMessages((current) => [...current, { role: 'assistant', text: reply }]);
      } else {
        const reply = result.message || 'Action cancelled. No changes were made.';
        updateAction(messageIndex, action.id, { status: 'Cancelled' });
        setMessages((current) => [...current, { role: 'assistant', text: reply }]);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : `Could not ${mode} this action.`;
      updateAction(messageIndex, action.id, {
        status: 'Pending',
        error: `${errorMessage} Please try again.`,
      });
    } finally {
      busyActionsRef.current.delete(action.id);
    }
  };

  return (
    <>
      {open && (
        <section className="fixed bottom-20 right-4 z-[70] flex h-[520px] max-h-[calc(100vh-7rem)] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-2xl sm:right-6">
          <header className="flex items-center justify-between bg-orange-600 px-4 py-3 text-white">
            <div>
              <h2 className="text-sm font-bold">CaterPro AI Assistant</h2>
              <p className="text-[11px] text-orange-100">{copy.subtitle}</p>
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
                <p className="whitespace-pre-wrap">{message.text}</p>

                {message.packages?.length ? (
                  <div className="mt-2 space-y-1.5">
                    {message.packages.map((item) => (
                      <Link
                        key={item.id}
                        href={`/packages/${item.id}`}
                        className="block rounded-xl border border-orange-100 bg-orange-50/60 px-2.5 py-2 text-xs transition hover:border-orange-300"
                      >
                        <span className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-gray-800">{item.name}</span>
                          {item.pricePerPerson !== undefined && (
                            <span className="shrink-0 font-bold text-orange-700">
                              {item.pricePerPerson.toLocaleString()} BDT
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-gray-500">
                          {[item.category, item.minGuests !== undefined ? `Min ${item.minGuests} guests` : '']
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : null}

                {message.actions?.length ? (
                  <div className="mt-2 space-y-2">
                    {message.actions.map((action) => (
                      <div
                        key={action.id}
                        className="rounded-xl border border-orange-200 bg-orange-50/70 p-2.5 text-xs text-gray-700"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-orange-700">
                            {formatToolName(action.toolName)}
                          </span>
                          {action.status === 'Pending' && action.expiresAt ? (
                            <span className="text-[10px] text-gray-500">
                              Expires {formatExpiry(action.expiresAt)}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1.5 whitespace-pre-wrap leading-relaxed">{action.summary}</p>

                        {action.status === 'Pending' ? (
                          <div className="mt-2 flex gap-2">
                            <button
                              type="button"
                              onClick={() => void resolveAction(index, action, 'confirm')}
                              className="rounded-lg bg-orange-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => void resolveAction(index, action, 'cancel')}
                              className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : null}

                        {action.status === 'Submitting' ? (
                          <p className="mt-2 text-[11px] font-medium text-gray-500">Processing...</p>
                        ) : null}

                        {action.status === 'Confirmed' ? (
                          <p className="mt-2 text-[11px] font-semibold text-green-700">Confirmed</p>
                        ) : null}

                        {action.status === 'Cancelled' ? (
                          <p className="mt-2 text-[11px] font-semibold text-gray-500">Cancelled</p>
                        ) : null}

                        {action.status === 'Expired' ? (
                          <p className="mt-2 text-[11px] font-semibold text-amber-700">
                            {action.error || 'This confirmation expired.'}
                          </p>
                        ) : null}

                        {action.status === 'Failed' ? (
                          <p className="mt-2 text-[11px] font-semibold text-red-600">
                            {action.error || 'This action could not be completed.'}
                          </p>
                        ) : null}

                        {action.status === 'Pending' && action.error ? (
                          <p className="mt-1.5 text-[11px] font-medium text-red-600">{action.error}</p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : null}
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
              placeholder={copy.placeholder}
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
