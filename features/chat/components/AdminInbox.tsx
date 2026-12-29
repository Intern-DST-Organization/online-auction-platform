'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  assignChatConversationToMe,
  getAdminConversation,
  getAdminConversations,
  markChatRead,
  sendAdminChatMessage,
  updateChatConversation,
} from '../actions';
import type { AdminConversationSummary, ChatConversation, ChatMessage } from '../types';
import { ChatAvatar } from './ChatAvatar';
import { ChatEmojiPicker } from './ChatEmojiPicker';

const TIME_GAP_MS = 5 * 60 * 1000;

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function formatTime(value: string): string {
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

export function AdminInbox() {
  const [conversations, setConversations] = useState<AdminConversationSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<ChatConversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedSummary = conversations.find((item) => item.id === selectedId);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (item) =>
        item.participant_label.toLowerCase().includes(q) ||
        (item.last_message_preview ?? '').toLowerCase().includes(q),
    );
  }, [conversations, searchQuery]);

  async function loadConversations() {
    const result = await getAdminConversations();
    if (result.success) {
      setConversations(result.data);
      setError(null);
    } else {
      setError(result.error);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void loadConversations(), 0);
    const supabase = createClient();
    const channel = supabase
      .channel('chat:admin-inbox')
      .on('broadcast', { event: 'message' }, () => {
        void loadConversations();
      })
      .subscribe();

    return () => {
      window.clearTimeout(initialLoad);
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;

    async function loadConversation() {
      const result = await getAdminConversation(selectedId as string);
      if (!active) return;
      if (result.success) {
        setSelected(result.data.conversation);
        setMessages(result.data.messages);
        void markChatRead(selectedId as string, 'admin');
        setConversations((current) =>
          current.map((item) =>
            item.id === selectedId ? { ...item, admin_unread_count: 0 } : item,
          ),
        );
      } else {
        setError(result.error);
      }
    }

    const conversationLoad = window.setTimeout(() => void loadConversation(), 0);
    const supabase = createClient();
    const channel = supabase
      .channel(`chat:${selectedId}`)
      .on('broadcast', { event: 'message' }, ({ payload }) => {
        const next = (payload as { message?: ChatMessage }).message;
        if (!next) return;
        setMessages((current) =>
          current.some((item) => item.id === next.id) ? current : [...current, next],
        );
        void markChatRead(selectedId as string, 'admin');
      })
      .subscribe();

    return () => {
      active = false;
      window.clearTimeout(conversationLoad);
      void supabase.removeChannel(channel);
    };
  }, [selectedId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedId]);

  async function submitText(text: string) {
    if (!selectedId || isSending || !text.trim()) return;
    setIsSending(true);
    setError(null);
    const result = await sendAdminChatMessage(selectedId, text);
    if (result.success) {
      setMessage('');
      setMessages((current) =>
        current.some((item) => item.id === result.data.id)
          ? current
          : [...current, result.data],
      );
      void loadConversations();
    } else {
      setError(result.error);
    }
    setIsSending(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitText(message);
  }

  async function handleStatusChange(status: 'open' | 'closed') {
    if (!selectedId) return;
    const result = await updateChatConversation(selectedId, { status });
    if (result.success) {
      setSelected(result.data);
      setConversations((current) =>
        current.map((item) => (item.id === selectedId ? { ...item, status } : item)),
      );
    } else {
      setError(result.error);
    }
  }

  async function handleAssignToMe() {
    if (!selectedId) return;
    const result = await assignChatConversationToMe(selectedId);
    if (result.success) {
      setSelected(result.data);
      void loadConversations();
    } else {
      setError(result.error);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8">
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-urgent">
          {error}
        </div>
      ) : null}

      <div className="grid min-h-[640px] flex-1 grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[340px_1fr]">
        {/* Cột trái kiểu Messenger */}
        <aside className="flex flex-col border-b border-slate-200 lg:border-r lg:border-b-0">
          <div className="space-y-3 px-4 pt-4 pb-3">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-[#050505]">Đoạn chat</h1>
              <span className="rounded-full bg-[#f0f2f5] px-2.5 py-0.5 text-xs font-semibold text-[#65676b]">
                {conversations.length}
              </span>
            </div>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Tìm kiếm người dùng, tin nhắn..."
              className="w-full rounded-full bg-[#f0f2f5] px-4 py-2 text-sm text-[#050505] placeholder:text-[#65676b] outline-none focus:ring-2 focus:ring-[#0084ff]/20"
            />
          </div>

          <div className="max-h-[280px] flex-1 overflow-y-auto px-2 pb-2 lg:max-h-[560px]">
            {isLoading ? (
              <p className="p-4 text-center text-sm text-[#65676b]">Đang tải...</p>
            ) : filteredConversations.length === 0 ? (
              <p className="p-4 text-center text-sm text-[#65676b]">
                Không tìm thấy hội thoại nào.
              </p>
            ) : (
              filteredConversations.map((item) => {
                const isSelected = selectedId === item.id;
                const hasUnread = item.admin_unread_count > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition ${
                      isSelected ? 'bg-[#ebf5ff]' : 'hover:bg-[#f2f3f5]'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <ChatAvatar
                        src={item.participant_avatar_url}
                        label={item.participant_label}
                        variant={item.user_id ? 'user' : 'visitor'}
                        size="md"
                      />
                      {item.status === 'open' ? (
                        <span
                          aria-hidden="true"
                          className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
                        />
                      ) : null}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`truncate text-[14px] ${
                            hasUnread
                              ? 'font-bold text-[#050505]'
                              : 'font-semibold text-[#050505]'
                          }`}
                        >
                          {item.participant_label}
                        </span>
                        <span className="shrink-0 text-[11px] text-[#65676b]">
                          {formatDate(item.last_message_at)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p
                          className={`truncate text-[13px] ${
                            hasUnread
                              ? 'font-semibold text-[#050505]'
                              : 'text-[#65676b]'
                          }`}
                        >
                          {item.last_message_preview ?? 'Chưa có tin nhắn'}
                        </p>
                        {hasUnread ? (
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#0084ff]" />
                        ) : null}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Khung chat bên phải kiểu Messenger */}
        <section className="flex min-h-[560px] flex-col bg-white">
          {!selectedId || !selected ? (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#ebf5ff] text-[#0084ff]">
                <svg className="h-8 w-8" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.477 2 2 6.145 2 11.243c0 2.907 1.448 5.502 3.71 7.196V22l3.4-1.868c.91.252 1.874.388 2.89.388 5.523 0 10-4.145 10-9.277C22 6.145 17.523 2 12 2z" />
                </svg>
              </div>
              <p className="mt-3 text-base font-semibold text-[#050505]">
                Chọn một đoạn chat
              </p>
              <p className="mt-1 text-sm text-[#65676b]">
                Chọn hội thoại bên trái để xem tin nhắn và phản hồi khách hàng.
              </p>
            </div>
          ) : (
            <>
              <header className="flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <ChatAvatar
                      src={selectedSummary?.participant_avatar_url ?? null}
                      label={
                        selectedSummary?.participant_label ??
                        (selected.user_id
                          ? `User ${selected.user_id.slice(0, 8)}`
                          : `Khách #${selected.visitor_code ?? '????'}`)
                      }
                      variant={selected.user_id ? 'user' : 'visitor'}
                      size="md"
                    />
                    {selected.status === 'open' ? (
                      <span
                        aria-hidden="true"
                        className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold text-[#050505]">
                      {selectedSummary?.participant_label ??
                        (selected.user_id
                          ? `User ${selected.user_id.slice(0, 8)}`
                          : `Khách #${selected.visitor_code ?? '????'}`)}
                    </p>
                    <p className="text-xs text-[#65676b]">
                      {selected.status === 'open' ? 'Đang mở' : 'Đã đóng'} •{' '}
                      {selected.assigned_admin_id
                        ? 'Đã có Admin phụ trách'
                        : 'Chưa phân công'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!selected.assigned_admin_id ? (
                    <button
                      type="button"
                      onClick={() => void handleAssignToMe()}
                      className="cursor-pointer rounded-full bg-[#ebf5ff] px-3.5 py-1.5 text-xs font-semibold text-[#0084ff] transition hover:bg-[#dceeff]"
                    >
                      Nhận xử lý
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() =>
                      void handleStatusChange(
                        selected.status === 'open' ? 'closed' : 'open',
                      )
                    }
                    className="cursor-pointer rounded-full bg-[#f0f2f5] px-3.5 py-1.5 text-xs font-semibold text-[#050505] transition hover:bg-[#e4e6eb]"
                  >
                    {selected.status === 'open' ? 'Đóng chat' : 'Mở lại'}
                  </button>
                </div>
              </header>

              <div className="flex-1 overflow-y-auto bg-white px-4 py-3">
                <div className="space-y-0.5">
                  {messages.map((item, idx) => {
                    const isAdminMessage = item.sender_type === 'admin';
                    const prev = messages[idx - 1];
                    const next = messages[idx + 1];

                    const prevMs = prev ? new Date(prev.created_at).getTime() : 0;
                    const currMs = new Date(item.created_at).getTime();
                    const nextMs = next ? new Date(next.created_at).getTime() : 0;

                    const showTimeDivider = !prev || currMs - prevMs > TIME_GAP_MS;
                    const sameAsPrev =
                      Boolean(prev) &&
                      !showTimeDivider &&
                      (prev.sender_type === 'admin') === isAdminMessage;
                    const sameAsNext =
                      Boolean(next) &&
                      nextMs - currMs <= TIME_GAP_MS &&
                      (next.sender_type === 'admin') === isAdminMessage;

                    const isFirstInGroup = !sameAsPrev;
                    const isLastInGroup = !sameAsNext;
                    const emojiOnly = isEmojiOnly(item.body);
                    const participantLabel =
                      selectedSummary?.participant_label ??
                      (item.sender_type === 'user' ? 'User' : 'Visitor');

                    return (
                      <div key={item.id}>
                        {showTimeDivider ? (
                          <p className="my-3 text-center text-[11px] font-medium text-[#65676b]">
                            {formatDividerTime(item.created_at)}
                          </p>
                        ) : null}

                        <div
                          className={`flex items-end gap-1.5 ${
                            isAdminMessage ? 'justify-end' : 'justify-start'
                          } ${isFirstInGroup ? 'mt-2' : 'mt-0.5'}`}
                        >
                          {!isAdminMessage ? (
                            <div className="w-7 shrink-0">
                              {isLastInGroup ? (
                                <ChatAvatar
                                  src={selectedSummary?.participant_avatar_url ?? null}
                                  label={participantLabel}
                                  variant={item.sender_type === 'user' ? 'user' : 'visitor'}
                                  size="sm"
                                />
                              ) : null}
                            </div>
                          ) : null}

                          <div
                            title={formatTime(item.created_at)}
                            className={
                              emojiOnly
                                ? 'max-w-[72%] px-1 text-3xl leading-none select-text'
                                : `max-w-[72%] whitespace-pre-wrap break-words px-3.5 py-2 text-[14px] leading-[1.38] ${getBubbleRadius(
                                    isAdminMessage,
                                    isFirstInGroup,
                                    isLastInGroup,
                                  )} ${
                                    isAdminMessage
                                      ? 'bg-[#0084ff] text-white'
                                      : 'bg-[#f0f2f5] text-[#050505]'
                                  }`
                            }
                          >
                            {item.body}
                          </div>

                          {isAdminMessage ? (
                            <div className="w-7 shrink-0">
                              {isLastInGroup ? (
                                <ChatAvatar label="Admin" variant="admin" size="sm" />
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

              <form onSubmit={handleSubmit} className="border-t border-slate-100 bg-white px-3 py-2.5">
                <div className="flex items-end gap-2">
                  <ChatEmojiPicker
                    disabled={isSending}
                    align="left"
                    onSelect={(emoji) => {
                      setMessage((current) =>
                        current.length + emoji.length <= 5000 ? current + emoji : current,
                      );
                    }}
                  />
                  <textarea
                    value={message}
                    maxLength={5000}
                    rows={1}
                    disabled={isSending}
                    onChange={(event) => setMessage(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        void submitText(message);
                      }
                    }}
                    placeholder="Aa"
                    className="max-h-28 min-h-9 flex-1 resize-none rounded-full bg-[#f0f2f5] px-4 py-2 text-[14px] leading-5 text-[#050505] placeholder:text-[#65676b] outline-none focus:ring-2 focus:ring-[#0084ff]/20 disabled:opacity-60"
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
            </>
          )}
        </section>
      </div>
    </main>
  );
}
