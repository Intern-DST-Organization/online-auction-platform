'use server';

import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { ActionResult } from '@/types/common';
import { chatMessageSchema } from './schemas';
import type {
  AdminConversationSummary,
  ChatConversation,
  ChatMessage,
  ChatSnapshot,
} from './types';

const VISITOR_COOKIE = 'auction_chat_visitor_id';
const VISITOR_COOKIE_MAX_AGE = 60 * 60 * 24 * 180;
const CONVERSATION_SELECT =
  'id,user_id,visitor_session_id,visitor_code,status,assigned_admin_id,last_message_at,last_message_preview,admin_unread_count,participant_unread_count,created_at,updated_at';
const MESSAGE_SELECT =
  'id,conversation_id,sender_type,sender_id,body,created_at,read_at';

interface AuthContext {
  userId: string | null;
  isAdmin: boolean;
}

function asConversation(value: unknown): ChatConversation {
  return value as ChatConversation;
}

function asMessage(value: unknown): ChatMessage {
  return value as ChatMessage;
}

function asMessages(value: unknown): ChatMessage[] {
  return (value ?? []) as ChatMessage[];
}

function asAdminConversations(value: unknown): AdminConversationSummary[] {
  return (value ?? []) as AdminConversationSummary[];
}

async function getAuthContext(): Promise<AuthContext> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { userId: null, isAdmin: false };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle<{ role: string }>();

  return { userId: user.id, isAdmin: profile?.role === 'admin' };
}

async function getVisitorSessionId(): Promise<string> {
  const cookieStore = await cookies();
  const current = cookieStore.get(VISITOR_COOKIE)?.value;
  if (current && /^[0-9a-f-]{36}$/i.test(current)) {
    return current;
  }

  const visitorSessionId = randomUUID();
  cookieStore.set(VISITOR_COOKIE, visitorSessionId, {
    httpOnly: true,
    maxAge: VISITOR_COOKIE_MAX_AGE,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  return visitorSessionId;
}

function visitorCodeFromSession(visitorSessionId: string): string {
  const numericPart = Number.parseInt(
    visitorSessionId.replaceAll('-', '').slice(0, 8),
    16,
  );
  return String((numericPart % 9000) + 1000);
}

async function getOrCreateConversation(
  userId: string | null,
): Promise<{ conversation: ChatConversation; participantLabel: string }> {
  const admin = createAdminClient();

  if (userId) {
    const { data } = await admin
      .from('chat_conversations')
      .select(CONVERSATION_SELECT)
      .eq('user_id', userId)
      .maybeSingle();

    if (data) {
      return {
        conversation: asConversation(data),
        participantLabel: 'Bạn',
      };
    }

    const { data: created, error } = await admin
      .from('chat_conversations')
      .insert({ user_id: userId } as never)
      .select(CONVERSATION_SELECT)
      .single();

    if (error || !created) {
      throw new Error('Không thể tạo hội thoại tư vấn.');
    }

    return { conversation: asConversation(created), participantLabel: 'Bạn' };
  }

  const visitorSessionId = await getVisitorSessionId();
  const { data } = await admin
    .from('chat_conversations')
    .select(CONVERSATION_SELECT)
    .eq('visitor_session_id', visitorSessionId)
    .maybeSingle();

  if (data) {
    const conversation = asConversation(data);
    return {
      conversation,
      participantLabel: `Khách #${conversation.visitor_code ?? visitorCodeFromSession(visitorSessionId)}`,
    };
  }

  const visitorCode = visitorCodeFromSession(visitorSessionId);
  const { data: created, error } = await admin
    .from('chat_conversations')
    .insert({
      visitor_session_id: visitorSessionId,
      visitor_code: visitorCode,
    } as never)
    .select(CONVERSATION_SELECT)
    .single();

  if (error || !created) {
    throw new Error('Không thể tạo phiên tư vấn cho Visitor.');
  }

  return {
    conversation: asConversation(created),
    participantLabel: `Khách #${visitorCode}`,
  };
}

async function sendBroadcast(
  channelName: string,
  payload: Record<string, unknown>,
) {
  const admin = createAdminClient();
  const channel = admin.channel(channelName);

  await new Promise<void>((resolve) => {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      resolve();
    };
    const timeout = setTimeout(finish, 1500);

    void channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.send({
          type: 'broadcast',
          event: 'message',
          payload,
        });
        clearTimeout(timeout);
        finish();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(timeout);
        finish();
      }
    });
  });

  await channel.unsubscribe();
}

async function broadcastMessage(conversationId: string, message: ChatMessage) {
  await Promise.all([
    sendBroadcast(`chat:${conversationId}`, { message }),
    sendBroadcast('chat:admin-inbox', { conversationId, message }),
  ]);
}

export async function getChatSnapshot(): Promise<ActionResult<ChatSnapshot>> {
  try {
    const { userId } = await getAuthContext();
    const { conversation, participantLabel } = await getOrCreateConversation(userId);
    const admin = createAdminClient();
    const [{ data, error }, profileResult] = await Promise.all([
      admin
        .from('chat_messages')
        .select(MESSAGE_SELECT)
        .eq('conversation_id', conversation.id)
        .order('created_at', { ascending: true })
        .limit(100),
      userId
        ? admin
            .from('profiles')
            .select('avatar_url')
            .eq('id', userId)
            .maybeSingle<{ avatar_url: string | null }>()
        : Promise.resolve({ data: null }),
    ]);

    if (error) throw error;

    return {
      success: true,
      data: {
        conversation,
        messages: asMessages(data),
        participantLabel,
        participantAvatarUrl: profileResult.data?.avatar_url ?? null,
      },
    };
  } catch {
    return { success: false, error: 'Không thể tải lịch sử tư vấn.' };
  }
}

export async function sendChatMessage(
  body: string,
): Promise<ActionResult<ChatMessage>> {
  const parsed = chatMessageSchema.safeParse({ body });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Tin nhắn không hợp lệ.',
    };
  }

  try {
    const { userId } = await getAuthContext();
    const { conversation } = await getOrCreateConversation(userId);
    const admin = createAdminClient();
    const senderType = userId ? 'user' : 'visitor';
    const now = new Date().toISOString();
    const { data, error } = await admin
      .from('chat_messages')
      .insert({
        conversation_id: conversation.id,
        sender_type: senderType,
        sender_id: userId,
        body: parsed.data.body,
      } as never)
      .select(MESSAGE_SELECT)
      .single();

    if (error || !data) throw error ?? new Error('message_insert_failed');

    await admin
      .from('chat_conversations')
      .update({
        status: 'open',
        last_message_at: now,
        last_message_preview: parsed.data.body.slice(0, 120),
        admin_unread_count: conversation.admin_unread_count + 1,
      } as never)
      .eq('id', conversation.id);

    const message = asMessage(data);
    void broadcastMessage(conversation.id, message);
    return { success: true, data: message };
  } catch {
    return { success: false, error: 'Không thể gửi tin nhắn. Vui lòng thử lại.' };
  }
}

async function assertAdmin() {
  const context = await getAuthContext();
  if (!context.userId || !context.isAdmin) {
    throw new Error('Bạn không có quyền truy cập hộp thư tư vấn.');
  }
  return context.userId;
}

export async function getAdminConversations(): Promise<
  ActionResult<AdminConversationSummary[]>
> {
  try {
    await assertAdmin();
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('chat_conversations')
      .select(`${CONVERSATION_SELECT},assigned_admin:profiles!assigned_admin_id(full_name)`)
      .order('last_message_at', { ascending: false });

    if (error) throw error;
    const rawRows = (data ?? []) as unknown as Array<
      ChatConversation & { assigned_admin?: { full_name: string | null } | null }
    >;

    const userIds = Array.from(
      new Set(rawRows.map((row) => row.user_id).filter((id): id is string => Boolean(id))),
    );
    const avatarByUserId = new Map<string, string | null>();

    if (userIds.length > 0) {
      const { data: profiles } = await admin
        .from('profiles')
        .select('id, avatar_url')
        .in('id', userIds)
        .returns<Array<{ id: string; avatar_url: string | null }>>();

      for (const profile of profiles ?? []) {
        avatarByUserId.set(profile.id, profile.avatar_url ?? null);
      }
    }

    const conversations = await Promise.all(
      rawRows.map(async (row) => {
        let participantLabel = `Khách #${row.visitor_code ?? '????'}`;
        if (row.user_id) {
          const { data: authUser } = await admin.auth.admin.getUserById(row.user_id);
          const metadata = authUser.user?.user_metadata ?? {};
          const username =
            typeof metadata.username === 'string' && metadata.username.trim()
              ? metadata.username.trim()
              : authUser.user?.email?.split('@')[0] ?? row.user_id.slice(0, 8);
          participantLabel = username;
        }
        return {
          ...row,
          assigned_admin_name: row.assigned_admin?.full_name ?? null,
          participant_label: participantLabel,
          participant_avatar_url: row.user_id
            ? avatarByUserId.get(row.user_id) ?? null
            : null,
        } as AdminConversationSummary;
      }),
    );
    return { success: true, data: asAdminConversations(conversations) };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Không thể tải danh sách hội thoại.',
    };
  }
}

export async function getAdminConversation(
  conversationId: string,
): Promise<ActionResult<{ conversation: ChatConversation; messages: ChatMessage[] }>> {
  try {
    await assertAdmin();
    const admin = createAdminClient();
    const [{ data: conversation, error: conversationError }, { data: messages, error: messagesError }] =
      await Promise.all([
        admin
          .from('chat_conversations')
          .select(CONVERSATION_SELECT)
          .eq('id', conversationId)
          .single(),
        admin
          .from('chat_messages')
          .select(MESSAGE_SELECT)
          .eq('conversation_id', conversationId)
          .order('created_at', { ascending: true })
          .limit(200),
      ]);

    if (conversationError || messagesError || !conversation) {
      throw new Error('Không thể tải hội thoại.');
    }
    return {
      success: true,
      data: { conversation: asConversation(conversation), messages: asMessages(messages) },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Không thể tải hội thoại.',
    };
  }
}

export async function sendAdminChatMessage(
  conversationId: string,
  body: string,
): Promise<ActionResult<ChatMessage>> {
  const parsed = chatMessageSchema.safeParse({ body });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Tin nhắn không hợp lệ.' };
  }

  try {
    const adminUserId = await assertAdmin();
    const client = createAdminClient();
    const { data: conversation } = await client
      .from('chat_conversations')
      .select('id,participant_unread_count')
      .eq('id', conversationId)
      .single();
    if (!conversation) throw new Error('Không tìm thấy hội thoại.');
    const participantUnreadCount = (conversation as unknown as {
      participant_unread_count: number;
    }).participant_unread_count;

    const { data, error } = await client
      .from('chat_messages')
      .insert({
        conversation_id: conversationId,
        sender_type: 'admin',
        sender_id: adminUserId,
        body: parsed.data.body,
      } as never)
      .select(MESSAGE_SELECT)
      .single();
    if (error || !data) throw error ?? new Error('message_insert_failed');

    await client
      .from('chat_conversations')
      .update({
        status: 'open',
        last_message_at: new Date().toISOString(),
        last_message_preview: parsed.data.body.slice(0, 120),
        participant_unread_count: participantUnreadCount + 1,
      } as never)
      .eq('id', conversationId);

    const message = asMessage(data);
    void broadcastMessage(conversationId, message);
    return { success: true, data: message };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Không thể gửi tin nhắn.',
    };
  }
}

export async function markChatRead(
  conversationId: string,
  audience: 'admin' | 'participant',
): Promise<ActionResult> {
  try {
    const context = await getAuthContext();
    if (audience === 'admin') {
      if (!context.isAdmin) throw new Error('Không có quyền cập nhật hội thoại.');
    } else {
      const { conversation } = await getOrCreateConversation(context.userId);
      if (conversation.id !== conversationId) throw new Error('Không có quyền cập nhật hội thoại.');
    }

    const admin = createAdminClient();
    await admin
      .from('chat_conversations')
      .update({
        [audience === 'admin' ? 'admin_unread_count' : 'participant_unread_count']: 0,
      } as never)
      .eq('id', conversationId);
    return { success: true, data: undefined };
  } catch {
    return { success: false, error: 'Không thể đánh dấu đã đọc.' };
  }
}

export async function updateChatConversation(
  conversationId: string,
  input: { status?: 'open' | 'closed'; assignedAdminId?: string | null },
): Promise<ActionResult<ChatConversation>> {
  try {
    await assertAdmin();
    const admin = createAdminClient();
    const updates = {
      ...(input.status ? { status: input.status } : {}),
      ...(input.assignedAdminId !== undefined
        ? { assigned_admin_id: input.assignedAdminId }
        : {}),
    };
    const { data, error } = await admin
      .from('chat_conversations')
      .update(updates as never)
      .eq('id', conversationId)
      .select(CONVERSATION_SELECT)
      .single();
    if (error || !data) throw error ?? new Error('conversation_update_failed');
    return { success: true, data: asConversation(data) };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Không thể cập nhật hội thoại.',
    };
  }
}

export async function assignChatConversationToMe(
  conversationId: string,
): Promise<ActionResult<ChatConversation>> {
  const adminUserId = await assertAdmin().catch(() => null);
  if (!adminUserId) {
    return { success: false, error: 'Bạn không có quyền cập nhật hội thoại.' };
  }
  return updateChatConversation(conversationId, { assignedAdminId: adminUserId });
}
