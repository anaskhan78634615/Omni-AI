create table if not exists public.personal_conversations (
 id uuid primary key, title text not null, messages jsonb not null default '[]', updated_at timestamptz not null default now()
);
alter table public.personal_conversations enable row level security;
revoke all on public.personal_conversations from anon, authenticated;
grant all on public.personal_conversations to service_role;
insert into storage.buckets(id,name,public,file_size_limit) values ('generated','generated',false,52428800) on conflict(id) do update set public=false;
