-- =====================================================================
-- MANIT Find & Found — Safe Campus Backend Schema (Supabase / Postgres)
-- Run this entire file in your Supabase SQL Editor.
-- =====================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- 1. ITEMS TABLE (no raw emails/phones stored publicly!)
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  status text not null check (status in ('lost', 'found', 'returned')) default 'lost',
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '',
  category text not null,
  location text not null,
  specific_spot text not null default '',
  image_url text,
  image_aspect text not null default 'landscape' check (image_aspect in ('portrait', 'landscape', 'square')),
  sensitive boolean not null default false,
  poster_id uuid references auth.users(id) on delete set null,
  poster_name text not null,
  poster_email_masked text not null,
  poster_verified boolean not null default true,
  verification_question text,
  safe_handover_zone text not null default 'Student Affairs Office (Admin Block)',
  urgency text not null default 'normal' check (urgency in ('high', 'normal')),
  saved_count integer not null default 0,
  flag_count integer not null default 0,
  gradient_fallback text not null default 'from-violet-600/30 via-zinc-900 to-fuchsia-900/20',
  created_at timestamptz not null default now()
);

-- 2. CLAIMS TABLE (challenge-response verification + OTP)
create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  claimant_id uuid not null references auth.users(id) on delete cascade,
  claimant_name text not null,
  claimant_email_masked text not null,
  answer text not null,
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  otp_code text,
  created_at timestamptz not null default now()
);

-- 3. MODERATION REPORTS / FLAGS TABLE
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  reason text not null check (reason in ('Spam / Fake', 'Contains Exposed PII', 'Wrong Location / Info', 'Already Returned')),
  reported_by text not null default 'Student',
  created_at timestamptz not null default now()
);

-- 4. BOOKMARKS TABLE
create table if not exists public.bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null references public.items(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- Helpful helper function to enforce MANIT student email domain
create or replace function public.is_manit_student()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() ->> 'email') ilike '%@stu.manit.ac.in', false);
$$;

-- =====================================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================================
alter table public.items enable row level security;
alter table public.claims enable row level security;
alter table public.reports enable row level security;
alter table public.bookmarks enable row level security;

-- ITEMS policies
create policy "Public can browse non-PII items"
  on public.items for select
  using (true);

create policy "Verified MANIT students can create items"
  on public.items for insert
  to authenticated
  with check ((select auth.uid()) = poster_id and public.is_manit_student());

create policy "Owners can update their own items"
  on public.items for update
  to authenticated
  using ((select auth.uid()) = poster_id)
  with check ((select auth.uid()) = poster_id);

create policy "Owners can delete their own items"
  on public.items for delete
  to authenticated
  using ((select auth.uid()) = poster_id);

-- CLAIMS policies
create policy "Claimant or item owner can view claims"
  on public.claims for select
  to authenticated
  using (
    (select auth.uid()) = claimant_id
    or exists (
      select 1 from public.items
      where items.id = claims.item_id
      and items.poster_id = (select auth.uid())
    )
  );

create policy "Verified students can submit claims"
  on public.claims for insert
  to authenticated
  with check ((select auth.uid()) = claimant_id and public.is_manit_student());

create policy "Item owner can approve or reject claims"
  on public.claims for update
  to authenticated
  using (
    exists (
      select 1 from public.items
      where items.id = claims.item_id
      and items.poster_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.items
      where items.id = claims.item_id
      and items.poster_id = (select auth.uid())
    )
  );

-- REPORTS policies
create policy "Authenticated users can flag items"
  on public.reports for insert
  to authenticated
  with check (public.is_manit_student());

create policy "Authenticated users can read moderation flags"
  on public.reports for select
  to authenticated
  using (public.is_manit_student());

-- BOOKMARKS policies
create policy "Users manage their own bookmarks"
  on public.bookmarks for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- =====================================================================
-- RPC: Increment flag_count safely when an authenticated student reports
-- =====================================================================
create or replace function public.increment_item_flag(target_item_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;
  update public.items
  set flag_count = flag_count + 1
  where id = target_item_id;
end;
$$;

revoke execute on function public.increment_item_flag(uuid) from public, anon;
grant execute on function public.increment_item_flag(uuid) to authenticated;

-- =====================================================================
-- STORAGE BUCKET: item-photos (5 MB limit, image MIME types only)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'item-photos',
  'item-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

create policy "Public read access for item photos"
  on storage.objects for select
  using (bucket_id = 'item-photos');

create policy "Verified students can upload item photos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'item-photos' and public.is_manit_student());

-- =====================================================================
-- REALTIME PUBLICATION
-- =====================================================================
alter publication supabase_realtime add table public.items;
alter publication supabase_realtime add table public.claims;

-- Optional GPS pin columns for exact item location
alter table public.items
  add column if not exists lat double precision,
  add column if not exists lng double precision,
  add column if not exists gps_accuracy double precision;
