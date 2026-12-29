export type ChatSenderType = 'visitor' | 'user' | 'admin';
export type ChatConversationStatus = 'open' | 'closed';

export interface ChatConversation {
  id: string;
  user_id: string | null;
  visitor_session_id: string | null;
  visitor_code: string | null;
  status: ChatConversationStatus;
  assigned_admin_id: string | null;
  last_message_at: string;
  last_message_preview: string | null;
  admin_unread_count: number;
  participant_unread_count: number;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_type: ChatSenderType;
  sender_id: string | null;
  body: string;
  created_at: string;
  read_at: string | null;
}

export interface ChatSnapshot {
  conversation: ChatConversation;
  messages: ChatMessage[];
  participantLabel: string;
  participantAvatarUrl: string | null;
}

export interface AdminConversationSummary extends ChatConversation {
  assigned_admin_name: string | null;
  participant_label: string;
  participant_avatar_url: string | null;
}
