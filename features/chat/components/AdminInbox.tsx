'use client';

import { useEffect, useState } from 'react';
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

export function AdminInbox() {
  const [conversations, setConversations] = useState<AdminConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<ChatConversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selectedSummary = conversations.find((item) => item.id === selectedId);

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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId || isSending) return;
    setIsSending(true);
    setError(null);
    const result = await sendAdminChatMessage(selectedId, message);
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
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <div>
        <p className="text-sm font-medium text-primary">Hỗ trợ khách hàng</p>
        <h1 className="mt-1 text-2xl font-bold text-on-surface">Hộp thư tư vấn</h1>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-urgent">
          {error}
        </div>
      ) : null}

      <div className="grid min-h-[600px] flex-1 grid-cols-1 overflow-hidden rounded-2xl border border-outline-variant/70 bg-white shadow-sm lg:grid-cols-[340px_1fr]">
        <aside className="border-b border-outline-variant/70 lg:border-r lg:border-b-0">
          <div className="border-b border-outline-variant/60 px-4 py-3">
            <h2 className="font-semibold text-on-surface">Hội thoại</h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Sắp xếp theo tin nhắn mới nhất
            </p>
          </div>
          <div className="max-h-[280px] overflow-y-auto lg:max-h-[540px]">
            {isLoading ? (
              <p className="p-4 text-sm text-on-surface-variant">Đang tải...</p>
            ) : conversations.length === 0 ? (
              <p className="p-4 text-sm text-on-surface-variant">Chưa có hội thoại nào.</p>
            ) : (
              conversations.map((item) => {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full border-b border-outline-variant/40 px-4 py-3 text-left transition hover:bg-surface-low ${
                      selectedId === item.id ? 'bg-primary/5' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <ChatAvatar
                        src={item.participant_avatar_url}
                        label={item.participant_label}
                        variant={item.user_id ? 'user' : 'visitor'}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="truncate text-sm font-semibold text-on-surface">
                            {item.participant_label}
                          </span>
                          <span className="shrink-0 text-[10px] text-on-surface-variant">
                            {formatDate(item.last_message_at)}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs text-on-surface-variant">
                          {item.last_message_preview ?? 'Chưa có tin nhắn'}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-[10px] font-medium uppercase text-primary">
                            {item.status === 'open' ? 'Đang mở' : 'Đã đóng'}
                          </span>
                          {item.admin_unread_count > 0 ? (
                            <span className="rounded-full bg-urgent px-2 py-0.5 text-[10px] font-bold text-white">
                              {item.admin_unread_count} mới
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className="flex min-h-[540px] flex-col">
          {!selectedId || !selected ? (
            <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-on-surface-variant">
              Chọn một hội thoại để xem và trả lời.
            </div>
          ) : (
            <>
              <header className="flex items-center justify-between border-b border-outline-variant/60 px-4 py-3">
                <div className="flex items-center gap-3">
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
                  <div>
                    <p className="font-semibold text-on-surface">
                      {selectedSummary?.participant_label ??
                        (selected.user_id
                          ? `User ${selected.user_id.slice(0, 8)}`
                          : `Khách #${selected.visitor_code ?? '????'}`)}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {selected.assigned_admin_id ? 'Đã có Admin phụ trách' : 'Chưa phân công'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!selected.assigned_admin_id ? (
                    <button
                      type="button"
                      onClick={() => void handleAssignToMe()}
                      className="rounded-lg border border-primary px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5"
                    >
                      Nhận xử lý
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => void handleStatusChange(selected.status === 'open' ? 'closed' : 'open')}
                    className="rounded-lg border border-outline-variant px-3 py-1.5 text-xs font-semibold text-on-surface-variant hover:bg-surface-low"
                  >
                    {selected.status === 'open' ? 'Đóng chat' : 'Mở lại'}
                  </button>
                </div>
              </header>

              <div className="flex-1 space-y-3 overflow-y-auto bg-[#f7f9fb] p-4">
                {messages.map((item) => {
                  const isAdminMessage = item.sender_type === 'admin';
                  const participantLabel =
                    selectedSummary?.participant_label ??
                    (item.sender_type === 'user' ? 'User' : 'Visitor');
                  return (
                    <div
                      key={item.id}
                      className={`flex items-end gap-2 ${isAdminMessage ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isAdminMessage ? (
                        <ChatAvatar
                          src={selectedSummary?.participant_avatar_url ?? null}
                          label={participantLabel}
                          variant={item.sender_type === 'user' ? 'user' : 'visitor'}
                          size="sm"
                        />
                      ) : null}
                      <div className={`max-w-[74%] ${isAdminMessage ? 'text-right' : 'text-left'}`}>
                        <span className="mb-1 block text-[11px] font-medium text-on-surface-variant">
                          {isAdminMessage ? 'Bạn - Admin' : participantLabel}
                        </span>
                        <div
                          className={`inline-block max-w-full whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-left text-sm leading-5 ${
                            isAdminMessage
                              ? 'rounded-br-md bg-primary text-white'
                              : 'rounded-bl-md border border-outline-variant/60 bg-white text-on-surface'
                          }`}
                        >
                          {item.body}
                        </div>
                        <span className="mt-1 block text-[10px] text-on-surface-variant">
                          {formatTime(item.created_at)}
                        </span>
                      </div>
                      {isAdminMessage ? (
                        <ChatAvatar label="Admin" variant="admin" size="sm" />
                      ) : null}
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSubmit} className="border-t border-outline-variant/60 p-3">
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
                    rows={2}
                    disabled={isSending}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Nhập nội dung trả lời..."
                    className="min-h-10 flex-1 resize-none rounded-xl border border-outline-variant px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:bg-surface-low"
                  />
                  <button
                    type="submit"
                    disabled={isSending || !message.trim()}
                    className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSending ? '...' : 'Gửi'}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
