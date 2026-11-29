-- Golden Break Stage 2 schema + RLS (run in Supabase SQL editor or via CLI)

create extension if not exists "pgcrypto";

create table if not exists public.game_settings (
  id int primary key check (id = 1),
  starting_coins int not null default 1000,
  daily_bonus_coins int not null default 300,
  referral_referrer_reward int not null default 500,
  referral_referee_reward int not null default 250,
  high_stake_unlock_cost int not null default 2500,
  updated_at timestamptz not null default now()
);

insert into public.game_settings (id) values (1)
on conflict (id) do nothing;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  equipped_cue_slug text not null default 'starter-gild',
  equipped_table_skin_slug text not null default 'classic-emerald',
  referral_code text not null unique,
  referred_by uuid references public.profiles (id),
  high_stake_unlocked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cues (
  slug text primary key,
  name_en text not null,
  name_he text not null,
  price int not null default 0,
  aim_line_multiplier numeric not null default 1,
  power_max_multiplier numeric not null default 1,
  spin_multiplier numeric not null default 1,
  cosmetic_only boolean not null default false,
  sort_order int not null default 0
);

create table if not exists public.table_skins (
  slug text primary key,
  name_en text not null,
  name_he text not null,
  price int not null default 0,
  felt_color text not null,
  rail_accent text not null,
  sort_order int not null default 0
);

create table if not exists public.user_cues (
  user_id uuid not null references public.profiles (id) on delete cascade,
  cue_slug text not null references public.cues (slug),
  purchased_at timestamptz not null default now(),
  primary key (user_id, cue_slug)
);

create table if not exists public.user_table_skins (
  user_id uuid not null references public.profiles (id) on delete cascade,
  skin_slug text not null references public.table_skins (slug),
  purchased_at timestamptz not null default now(),
  primary key (user_id, skin_slug)
);

create table if not exists public.coin_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  delta int not null,
  balance_after int not null,
  reason text not null,
  reference_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists coin_ledger_user_created_idx on public.coin_ledger (user_id, created_at desc);

create table if not exists public.daily_bonus_claims (
  user_id uuid not null references public.profiles (id) on delete cascade,
  claim_date date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, claim_date)
);

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles (id) on delete cascade,
  referred_id uuid not null unique references public.profiles (id) on delete cascade,
  status text not null default 'registered',
  referrer_reward_paid boolean not null default false,
  referee_reward_paid boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.user_tables (
  user_id uuid not null references public.profiles (id) on delete cascade,
  table_key text not null default 'high_stake',
  unlocked_at timestamptz not null default now(),
  primary key (user_id, table_key)
);

alter table public.profiles enable row level security;
alter table public.game_settings enable row level security;
alter table public.cues enable row level security;
alter table public.table_skins enable row level security;
alter table public.user_cues enable row level security;
alter table public.user_table_skins enable row level security;
alter table public.coin_ledger enable row level security;
alter table public.daily_bonus_claims enable row level security;
alter table public.referrals enable row level security;
alter table public.user_tables enable row level security;

create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "game_settings_read_all" on public.game_settings for select using (true);
create policy "cues_read_all" on public.cues for select using (true);
create policy "table_skins_read_all" on public.table_skins for select using (true);

create policy "user_cues_select_own" on public.user_cues for select using (auth.uid() = user_id);
create policy "user_table_skins_select_own" on public.user_table_skins for select using (auth.uid() = user_id);
create policy "coin_ledger_select_own" on public.coin_ledger for select using (auth.uid() = user_id);
create policy "daily_bonus_select_own" on public.daily_bonus_claims for select using (auth.uid() = user_id);
create policy "referrals_select_involved" on public.referrals for select using (
  auth.uid() = referrer_id or auth.uid() = referred_id
);
create policy "user_tables_select_own" on public.user_tables for select using (auth.uid() = user_id);

-- Inserts/updates to economy tables are service-role only (no insert policies for clients).

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  return new;
end;
$$;

create or replace function public.coin_balance(p_user_id uuid)
returns int
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select balance_after from public.coin_ledger
    where user_id = p_user_id
    order by created_at desc
    limit 1
  ), 0);
$$;

grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant select on public.profiles to authenticated;
grant update on public.profiles to authenticated;