'use client';

import { useEffect, useState, Suspense } from 'react';
import { usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { AUTH_STATE_CHANGED_EVENT } from '@/lib/auth-events';
import { getChatSnapshot, markChatRead, sendChatMessage } from '../actions';
import type { ChatMessage, ChatSnapshot } from '../types';
import { ChatAvatar } from './ChatAvatar';
import { ChatEmojiPicker } from './ChatEmojiPicker';

const HOTLINE = '0957465734';

function formatMessageTime(value: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function appendUnique(messages: ChatMessage[], next: ChatMessage): ChatMessage[] {
  if (messages.some((message) => message.id === next.id)) return messages;
  return [...messages, next];
}

export function SupportChatWidgetContent() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [snapshot, setSnapshot] = useState<ChatSnapshot | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || pathname.startsWith('/admin')) return;

    let active = true;
    async function loadSnapshot() {
      setIsLoading(true);
      const result = await getChatSnapshot();
      if (!active) return;
      if (result.success) {
        setSnapshot(result.data);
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
    if (!isOpen || !snapshot?.conversation.id || pathname.startsWith('/admin')) {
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
          void markChatRead(snapshot.conversation.id, 'participant');
        }
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [isOpen, pathname, snapshot?.conversation.id]);

  if (pathname.startsWith('/admin')) return null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;

    setIsSending(true);
    setError(null);
    const result = await sendChatMessage(message);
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

  return (
    <div className="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6">
      {isOpen ? (
        <section
          aria-label="Hỗ trợ trực tuyến"
          className="mb-3 flex h-[min(620px,calc(100vh-7rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-outline-variant/70 bg-white shadow-2xl"
        >
          <header className="flex items-center justify-between bg-[#006f9b] px-4 py-3 text-white">
            <div>
              <p className="text-sm font-semibold">Hỗ trợ trực tuyến</p>
              <p className="mt-0.5 text-xs text-white/85">Hotline: {HOTLINE}</p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Đóng cửa sổ hỗ trợ"
              className="rounded-md px-2 py-1 text-xl leading-none text-white/90 hover:bg-white/15"
            >
              ×
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[#f7f9fb] p-3">
            {isLoading ? (
              <p className="rounded-lg bg-white p-3 text-center text-sm text-on-surface-variant">
                Đang tải lịch sử tư vấn...
              </p>
            ) : null}

            {!isLoading && snapshot?.messages.length === 0 ? (
              <p className="rounded-lg bg-white p-3 text-center text-sm text-on-surface-variant">
                Hãy gửi câu hỏi, quản trị viên sẽ hỗ trợ bạn.
              </p>
            ) : null}

            {snapshot?.messages.map((item) => {
              const isMine = item.sender_type !== 'admin';
              const senderLabel =
                item.sender_type === 'admin'
                  ? 'Admin'
                  : snapshot.participantLabel;
              return (
                <div
                  key={item.id}
                  className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}
                >
                  {!isMine ? (
                    <ChatAvatar label="Admin" variant="admin" size="sm" />
                  ) : null}
                  <div className={`max-w-[78%] ${isMine ? 'text-right' : 'text-left'}`}>
                    <p className="mb-1 text-[11px] font-medium text-on-surface-variant">
                      {senderLabel}
                    </p>
                    <div
                      className={`inline-block max-w-full whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-left text-sm leading-5 ${
                        isMine
                          ? 'rounded-br-md bg-[#006f9b] text-white'
                          : 'rounded-bl-md border border-outline-variant/60 bg-white text-on-surface'
                      }`}
                    >
                      {item.body}
                    </div>
                    <p className="mt-1 text-[10px] text-on-surface-variant">
                      {formatMessageTime(item.created_at)}
                    </p>
                  </div>
                  {isMine ? (
                    <ChatAvatar
                      src={snapshot.participantAvatarUrl}
                      label={snapshot.participantLabel}
                      variant={item.sender_type === 'user' ? 'user' : 'visitor'}
                      size="sm"
                    />
                  ) : null}
                </div>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="border-t border-outline-variant/60 bg-white p-3">
            <div className="flex items-end gap-2">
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
                rows={2}
                disabled={isSending}
                onChange={(event) => {
                  setMessage(event.target.value);
                  setError(null);
                }}
                placeholder="Nhập tin nhắn của bạn..."
                className="min-h-10 flex-1 resize-none rounded-xl border border-outline-variant px-3 py-2 text-sm text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:bg-surface-low"
              />
              <button
                type="submit"
                disabled={isSending || !message.trim()}
                className="rounded-xl bg-[#006f9b] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#005b80] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSending ? '...' : 'Gửi'}
              </button>
            </div>
            {error ? <p className="mt-1.5 text-xs text-urgent">{error}</p> : null}
            <p className="mt-1 text-right text-[10px] text-on-surface-variant">
              {message.length}/5000
            </p>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        className="flex items-center gap-2 rounded-full bg-[#006f9b] px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-[#005b80] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span aria-hidden="true" className="text-lg leading-none">✦</span>
        Gửi tin nhắn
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