'use client';

import { useEffect, useRef, useState, Suspense } from 'react';
import { usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { AUTH_STATE_CHANGED_EVENT } from '@/lib/auth-events';
import { getChatSnapshot, markChatRead, sendChatMessage } from '../actions';
import type { ChatMessage, ChatSnapshot } from '../types';
import { ChatAvatar } from './ChatAvatar';
import { ChatEmojiPicker } from './ChatEmojiPicker';

const HOTLINE = '0957465734';
const TIME_GAP_MS = 5 * 60 * 1000;

function formatMessageTime(value: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function formatDividerTime(value: string): string {
  const date = new Date(value);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  return new Intl.DateTimeFormat('vi-VN', {
    ...(sameDay ? {} : { day: '2-digit', month: '2-digit' }),
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function appendUnique(messages: ChatMessage[], next: ChatMessage): ChatMessage[] {
  if (messages.some((message) => message.id === next.id)) return messages;
  return [...messages, next];
}

function isHiddenPath(pathname: string): boolean {
  return pathname.startsWith('/admin') || pathname.startsWith('/ctrl-7x9k2m');
}

function getBubbleRadius(
  isMine: boolean,
  isFirstInGroup: boolean,
  isLastInGroup: boolean,
): string {
  if (isFirstInGroup && isLastInGroup) {
    return 'rounded-[20px]';
  }
  if (isMine) {
    if (isFirstInGroup) return 'rounded-[20px] rounded-br-[6px]';
    if (isLastInGroup) return 'rounded-[20px] rounded-tr-[6px]';
    return 'rounded-[20px] rounded-r-[6px]';
  }
  if (isFirstInGroup) return 'rounded-[20px] rounded-bl-[6px]';
  if (isLastInGroup) return 'rounded-[20px] rounded-tl-[6px]';
  return 'rounded-[20px] rounded-l-[6px]';
}

function isEmojiOnly(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 8) return false;
  return /^[\p{Extended_Pictographic}\uFE0F\u200D\s]+$/u.test(trimmed);
}

export function SupportChatWidgetContent() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [snapshot, setSnapshot] = useState<ChatSnapshot | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen || isHiddenPath(pathname)) return;

    let active = true;
    async function loadSnapshot() {
      setIsLoading(true);
      const result = await getChatSnapshot();
      if (!active) return;
      if (result.success) {
        setSnapshot(result.data);
        setUnreadCount(0);
        setError(null);
        void markChatRead(result.data.conversation.id, 'participant');
      } else {
        setError(result.error);
      }
      setIsLoading(false);
    }

    void loadSnapshot();
    window.addEventListener(AUTH_STATE_CHANGED_EVENT, loadSnapshot);
    return () => {
      active = false;
      window.removeEventListener(AUTH_STATE_CHANGED_EVENT, loadSnapshot);
    };
  }, [isOpen, pathname]);

  useEffect(() => {
    if (!snapshot?.conversation.id || isHiddenPath(pathname)) {
      return;
    }

    const supabase = createClient();
    const channel = supabase
      .channel(`chat:${snapshot.conversation.id}`)
      .on('broadcast', { event: 'message' }, ({ payload }) => {
        const next = (payload as { message?: ChatMessage }).message;
        if (!next) return;
        setSnapshot((current) =>
          current
            ? { ...current, messages: appendUnique(current.messages, next) }
            : current,
        );
        if (next.sender_type === 'admin') {
          if (isOpen) {
            void markChatRead(snapshot.conversation.id, 'participant');
          } else {
            setUnreadCount((count) => count + 1);
          }
        }
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [isOpen, pathname, snapshot?.conversation.id]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, snapshot?.messages.length]);

  if (isHiddenPath(pathname)) return null;

  async function submitText(text: string) {
    if (isSending || !text.trim()) return;
    setIsSending(true);
    setError(null);
    const result = await sendChatMessage(text);
    if (result.success) {
      setMessage('');
      setSnapshot((current) =>
        current
          ? { ...current, messages: appendUnique(current.messages, result.data) }
          : current,
      );
    } else {
      setError(result.error);
    }
    setIsSending(false);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitText(message);
  }

  const messages = snapshot?.messages ?? [];

  return (
    <div className="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6">
      {isOpen ? (
        <section
          aria-label="Hỗ trợ trực tuyến"
          className="mb-3 flex h-[min(560px,calc(100vh-6.5rem))] w-[min(360px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_12px_36px_rgba(0,0,0,0.16)]"
        >
          {/* Header kiểu Messenger */}
          <header className="flex items-center justify-between border-b border-slate-100 bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0">
                <ChatAvatar label="Admin" variant="admin" size="md" />
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold leading-tight text-[#050505]">
                  Hỗ trợ AuctionHub
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#65676b]">
                  Đang hoạt động • {HOTLINE}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Đóng cửa sổ hỗ trợ"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#0084ff] transition hover:bg-[#f0f2f5]"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </header>

          {/* Danh sách tin nhắn kiểu Messenger */}
          <div className="flex-1 overflow-y-auto bg-white px-3 py-3">
            {isLoading ? (
              <div className="flex h-full items-center justify-center text-sm text-[#65676b]">
                Đang tải đoạn chat...
              </div>
            ) : null}

            {!isLoading && messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                <ChatAvatar label="Admin" variant="admin" size="md" />
                <p className="mt-3 text-sm font-semibold text-[#050505]">
                  Hỗ trợ AuctionHub
                </p>
                <p className="mt-1 text-xs leading-5 text-[#65676b]">
                  Xin chào! Hãy gửi câu hỏi hoặc chọn icon bên dưới, quản trị viên sẽ phản hồi bạn ngay.
                </p>
              </div>
            ) : null}

            <div className="space-y-0.5">
              {messages.map((item, idx) => {
                const isMine = item.sender_type !== 'admin';
                const prev = messages[idx - 1];
                const next = messages[idx + 1];

                const prevMs = prev ? new Date(prev.created_at).getTime() : 0;
                const currMs = new Date(item.created_at).getTime();
                const nextMs = next ? new Date(next.created_at).getTime() : 0;

                const showTimeDivider = !prev || currMs - prevMs > TIME_GAP_MS;
                const sameAsPrev =
                  Boolean(prev) &&
                  !showTimeDivider &&
                  (prev.sender_type !== 'admin') === isMine;
                const sameAsNext =
                  Boolean(next) &&
                  nextMs - currMs <= TIME_GAP_MS &&
                  (next.sender_type !== 'admin') === isMine;

                const isFirstInGroup = !sameAsPrev;
                const isLastInGroup = !sameAsNext;
                const emojiOnly = isEmojiOnly(item.body);

                return (
                  <div key={item.id}>
                    {showTimeDivider ? (
                      <p className="my-3 text-center text-[11px] font-medium text-[#65676b]">
                        {formatDividerTime(item.created_at)}
                      </p>
                    ) : null}

                    <div
                      className={`flex items-end gap-1.5 ${
                        isMine ? 'justify-end' : 'justify-start'
                      } ${isFirstInGroup ? 'mt-2' : 'mt-0.5'}`}
                    >
                      {!isMine ? (
                        <div className="w-7 shrink-0">
                          {isLastInGroup ? (
                            <ChatAvatar label="Admin" variant="admin" size="sm" />
                          ) : null}
                        </div>
                      ) : null}

                      <div
                        title={formatMessageTime(item.created_at)}
                        className={
                          emojiOnly
                            ? 'max-w-[75%] px-1 text-3xl leading-none select-text'
                            : `max-w-[75%] whitespace-pre-wrap break-words px-3 py-2 text-[14px] leading-[1.38] ${getBubbleRadius(
                                isMine,
                                isFirstInGroup,
                                isLastInGroup,
                              )} ${
                                isMine
                                  ? 'bg-[#0084ff] text-white'
                                  : 'bg-[#f0f2f5] text-[#050505]'
                              }`
                        }
                      >
                        {item.body}
                      </div>

                      {isMine ? (
                        <div className="w-7 shrink-0">
                          {isLastInGroup ? (
                            <ChatAvatar
                              src={snapshot?.participantAvatarUrl ?? null}
                              label={snapshot?.participantLabel ?? 'Bạn'}
                              variant={item.sender_type === 'user' ? 'user' : 'visitor'}
                              size="sm"
                            />
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Thanh nhập kiểu Messenger */}
          <form onSubmit={handleSubmit} className="border-t border-slate-100 bg-white px-2.5 py-2.5">
            {error ? (
              <p className="mb-1.5 px-2 text-xs text-rose-600">{error}</p>
            ) : null}
            <div className="flex items-end gap-1.5">
              <ChatEmojiPicker
                disabled={isSending}
                align="left"
                onSelect={(emoji) => {
                  setMessage((current) =>
                    current.length + emoji.length <= 5000 ? current + emoji : current,
                  );
                  setError(null);
                }}
              />
              <textarea
                value={message}
                maxLength={5000}
                rows={1}
                disabled={isSending}
                onChange={(event) => {
                  setMessage(event.target.value);
                  setError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void submitText(message);
                  }
                }}
                placeholder="Aa"
                className="max-h-24 min-h-9 flex-1 resize-none rounded-full bg-[#f0f2f5] px-3.5 py-2 text-[14px] leading-5 text-[#050505] placeholder:text-[#65676b] outline-none focus:ring-2 focus:ring-[#0084ff]/20 disabled:opacity-60"
              />
              {message.trim() ? (
                <button
                  type="submit"
                  disabled={isSending}
                  aria-label="Gửi tin nhắn"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#0084ff] transition hover:bg-[#f0f2f5] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
                  </svg>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => void submitText('👍')}
                  aria-label="Gửi nút thích"
                  title="Gửi nút thích"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#0084ff] transition hover:bg-[#f0f2f5] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <svg className="h-[22px] w-[22px]" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z" />
                  </svg>
                </button>
              )}
            </div>
          </form>
        </section>
      ) : null}

      {/* Nút mở chat tròn kiểu Messenger */}
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Đóng chat hỗ trợ' : 'Mở chat hỗ trợ'}
        className="relative ml-auto flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-[#0084ff] text-white shadow-[0_8px_24px_rgba(0,132,255,0.4)] transition hover:scale-105 hover:bg-[#0073e6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0084ff]"
      >
        {isOpen ? (
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        ) : (
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.477 2 2 6.145 2 11.243c0 2.907 1.448 5.502 3.71 7.196V22l3.4-1.868c.91.252 1.874.388 2.89.388 5.523 0 10-4.145 10-9.277C22 6.145 17.523 2 12 2zm1.003 12.463-2.55-2.723-4.97 2.723 5.468-5.806 2.61 2.723 4.91-2.723-5.468 5.806z" />
          </svg>
        )}
        {!isOpen && unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        ) : null}
      </button>
    </div>
  );
}

export function SupportChatWidget() {
  return (
    <Suspense fallback={null}>
      <SupportChatWidgetContent />
    </Suspense>
  );
}
