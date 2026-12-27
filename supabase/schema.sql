-- UUID üretimi için gerekli uzantı
create extension if not exists pgcrypto;

-- 1) Saatler tablosu
create table if not exists public.watches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  brand text,
  nickname text,
  reference_number text,
  dial_color text check (dial_color is null or dial_color ~ '^#[0-9A-Fa-f]{6}$'),
  style_tag text not null check (style_tag in ('Günlük', 'Spor', 'Dalgıç', 'Klasik', 'Dijital', 'Pilot', 'Kronograf', 'GMT', 'Dress', 'Arazi', 'Lüks Spor', 'Akıllı')),
  complications text[] not null default '{}',
  is_wishlist boolean not null default false,
  last_service_date date,
  service_interval_months integer,
  purchase_date date,
  purchase_price numeric,
  purchase_currency text default 'TRY',
  photo_url text,
  photos text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- 2) Bilek kayıtları tablosu
-- Aynı gün 2. farklı saati eklemeye izin verir;
-- aynı saati aynı güne yanlışlıkla çift kaydetmeyi engeller.
create table if not exists public.wrist_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  watch_id uuid not null references public.watches(id) on delete cascade,
  logged_date date not null default current_date,
  is_backdated boolean not null default false,
  note text,
  created_at timestamptz not null default now(),
  unique (user_id, watch_id, logged_date)
);

-- Performans index'leri
create index if not exists watches_user_id_idx
  on public.watches (user_id);

create index if not exists wrist_logs_user_date_idx
  on public.wrist_logs (user_id, logged_date desc);

create index if not exists wrist_logs_watch_id_idx
  on public.wrist_logs (watch_id);

-- RLS (Satır Bazlı Güvenlik) aktif et
alter table public.watches enable row level security;
alter table public.wrist_logs enable row level security;

-- Yeni Supabase projelerinde (2026 varsayılanları) API rolleri için
-- tablo düzeyinde GRANT yetkileri açıkça verilmelidir (anon kapalı kalır).
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.watches to authenticated;
grant select, insert, update, delete on table public.wrist_logs to authenticated;

-- watches RLS politikaları
drop policy if exists "Users can view own watches" on public.watches;
create policy "Users can view own watches"
  on public.watches for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own watches" on public.watches;
create policy "Users can insert own watches"
  on public.watches for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own watches" on public.watches;
create policy "Users can update own watches"
  on public.watches for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own watches" on public.watches;
create policy "Users can delete own watches"
  on public.watches for delete
  using (auth.uid() = user_id);

-- wrist_logs RLS politikaları
drop policy if exists "Users can view own wrist logs" on public.wrist_logs;
create policy "Users can view own wrist logs"
  on public.wrist_logs for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own wrist logs" on public.wrist_logs;
create policy "Users can insert own wrist logs"
  on public.wrist_logs for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.watches w
      where w.id = watch_id and w.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own wrist logs" on public.wrist_logs;
create policy "Users can update own wrist logs"
  on public.wrist_logs for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.watches w
      where w.id = watch_id and w.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own wrist logs" on public.wrist_logs;
create policy "Users can delete own wrist logs"
  on public.wrist_logs for delete
  using (auth.uid() = user_id);

-- 3) Saat fotoğrafları için Storage bucket ve politikalar
-- Dosya yolu standardı: <user_id>/<watch_id>.jpg
insert into storage.buckets (id, name, public)
values ('watch-photos', 'watch-photos', true)
on conflict (id) do nothing;

drop policy if exists "Users can upload own watch photos" on storage.objects;
create policy "Users can upload own watch photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'watch-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own watch photos" on storage.objects;
create policy "Users can update own watch photos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'watch-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own watch photos" on storage.objects;
create policy "Users can delete own watch photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'watch-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can read own watch photos" on storage.objects;
create policy "Users can read own watch photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'watch-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 4) Sorun bildirimleri tablosu
create table if not exists public.bug_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  message text not null check (char_length(trim(message)) > 0),
  platform text,
  app_version text,
  created_at timestamptz not null default now()
);

alter table public.bug_reports enable row level security;
grant insert, select on table public.bug_reports to authenticated;

drop policy if exists "Users can insert own bug reports" on public.bug_reports;
create policy "Users can insert own bug reports"
  on public.bug_reports for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can view own bug reports" on public.bug_reports;
create policy "Users can view own bug reports"
  on public.bug_reports for select
  to authenticated
  using (auth.uid() = user_id);

-- 5) Anonim popüler saat istatistikleri (kullanıcı onayı ile, user_id olmadan)
create table if not exists public.popular_watch_stats (
  watch_key text primary key,
  brand text,
  name text not null,
  reference_number text,
  wear_count bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.popular_watch_stats enable row level security;
grant select on table public.popular_watch_stats to authenticated;

drop policy if exists "Authenticated users can view popular watch stats" on public.popular_watch_stats;
create policy "Authenticated users can view popular watch stats"
  on public.popular_watch_stats for select
  to authenticated
  using (true);

create or replace function public.increment_popular_watch_stat(
  p_brand text,
  p_name text,
  p_reference_number text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_brand text := nullif(trim(coalesce(p_brand, '')), '');
  v_name text := trim(coalesce(p_name, ''));
  v_ref text := nullif(trim(coalesce(p_reference_number, '')), '');
  v_key text;
begin
  if v_name = '' then
    return;
  end if;

  v_key := lower(coalesce(v_brand, '')) || '::' || lower(v_name) || '::' || lower(coalesce(v_ref, ''));

  insert into public.popular_watch_stats (watch_key, brand, name, reference_number, wear_count, updated_at)
  values (v_key, v_brand, v_name, v_ref, 1, now())
  on conflict (watch_key) do update
  set wear_count = public.popular_watch_stats.wear_count + 1,
      updated_at = now();
end;
$$;

grant execute on function public.increment_popular_watch_stat(text, text, text) to authenticated;
