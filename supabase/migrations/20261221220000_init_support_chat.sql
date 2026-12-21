-- Online support chat: one conversation per Visitor session or User.

create table public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  visitor_session_id uuid,
  visitor_code text,
  status text not null default 'open'
    check (status in ('open', 'closed')),
  assigned_admin_id uuid references public.profiles(id) on delete set null,
  last_message_at timestamptz not null default now(),
  last_message_preview text,
  admin_unread_count integer not null default 0 check (admin_unread_count >= 0),
  participant_unread_count integer not null default 0 check (participant_unread_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chat_conversations_one_owner check (
    (user_id is not null and visitor_session_id is null)
    or (user_id is null and visitor_session_id is not null)
  )
);

create unique index uq_chat_conversations_user
  on public.chat_conversations(user_id)
  where user_id is not null;

create unique index uq_chat_conversations_visitor
  on public.chat_conversations(visitor_session_id)
  where visitor_session_id is not null;

create unique index uq_chat_conversations_visitor_code
  on public.chat_conversations(visitor_code)
  where visitor_code is not null;

create index idx_chat_conversations_last_message
  on public.chat_conversations(last_message_at desc);

create index idx_chat_conversations_assigned_admin
  on public.chat_conversations(assigned_admin_id);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  sender_type text not null check (sender_type in ('visitor', 'user', 'admin')),
  sender_id uuid references public.profiles(id) on delete set null,
  body text not null check (char_length(trim(body)) between 1 and 5000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index idx_chat_messages_conversation_created
  on public.chat_messages(conversation_id, created_at asc);

create or replace function public.touch_chat_conversation()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_chat_conversations_updated_at
  before update on public.chat_conversations
  for each row execute function public.touch_chat_conversation();

alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;

create policy "chat_conversations_user_or_admin_select"
  on public.chat_conversations for select
  using ((select auth.uid()) = user_id or public.is_admin());

create policy "chat_conversations_user_insert"
  on public.chat_conversations for insert
  with check ((select auth.uid()) = user_id);

create policy "chat_conversations_user_or_admin_update"
  on public.chat_conversations for update
  using ((select auth.uid()) = user_id or public.is_admin())
  with check ((select auth.uid()) = user_id or public.is_admin());

create policy "chat_messages_user_or_admin_select"
  on public.chat_messages for select
  using (
    exists (
      select 1
      from public.chat_conversations conversation
      where conversation.id = conversation_id
        and ((select auth.uid()) = conversation.user_id or public.is_admin())
    )
  );

create policy "chat_messages_user_or_admin_insert"
  on public.chat_messages for insert
  with check (
    (sender_type = 'user' and sender_id = (select auth.uid()))
    or (sender_type = 'admin' and public.is_admin())
  );

alter publication supabase_realtime add table public.chat_conversations;
alter publication supabase_realtime add table public.chat_messages;
