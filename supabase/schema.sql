-- Eye GO Database Schema
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard/project/pcsfrjbbmojpqslgjjgu/sql)

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================
-- PROFILES (extends auth.users)
-- ============================================
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  role text not null check (role in ('clinic_admin', 'od')),
  full_name text not null,
  phone text,
  avatar_url text,
  created_at timestamp with time zone default now() not null
);

alter table public.profiles enable row level security;

create policy "Users can view all profiles" on public.profiles
  for select using (true);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

-- ============================================
-- CLINICS
-- ============================================
create table public.clinics (
  id uuid default uuid_generate_v4() primary key,
  owner_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  address text not null default '',
  city text not null default '',
  state text not null default '',
  zip text not null default '',
  timezone text not null default 'America/New_York',
  description text,
  tech_setup_notes text,
  subscription_status text not null default 'trial' check (subscription_status in ('trial', 'active', 'cancelled')),
  created_at timestamp with time zone default now() not null
);

alter table public.clinics enable row level security;

create policy "Anyone can view clinics" on public.clinics
  for select using (true);

create policy "Clinic owners can update their clinic" on public.clinics
  for update using (auth.uid() = owner_id);

create policy "Clinic admins can insert clinics" on public.clinics
  for insert with check (auth.uid() = owner_id);

-- ============================================
-- OD PROFILES
-- ============================================
create table public.od_profiles (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null unique,
  license_number text not null default '',
  licensed_states text[] not null default '{}',
  specialties text[] not null default '{}',
  hourly_rate_min numeric not null default 0,
  hourly_rate_max numeric not null default 0,
  bio text,
  years_experience integer not null default 0,
  created_at timestamp with time zone default now() not null
);

alter table public.od_profiles enable row level security;

create policy "Anyone can view OD profiles" on public.od_profiles
  for select using (true);

create policy "ODs can update own profile" on public.od_profiles
  for update using (auth.uid() = user_id);

create policy "ODs can insert own profile" on public.od_profiles
  for insert with check (auth.uid() = user_id);

-- ============================================
-- SHIFTS
-- ============================================
create table public.shifts (
  id uuid default uuid_generate_v4() primary key,
  clinic_id uuid references public.clinics(id) on delete cascade not null,
  date date not null,
  start_time time not null,
  end_time time not null,
  offered_rate numeric not null,
  status text not null default 'open' check (status in ('open', 'claimed', 'in_progress', 'completed', 'cancelled')),
  assigned_od_id uuid references public.profiles(id),
  video_room_url text,
  notes text,
  created_at timestamp with time zone default now() not null
);

alter table public.shifts enable row level security;

create policy "Anyone can view shifts" on public.shifts
  for select using (true);

create policy "Clinic owners can insert shifts" on public.shifts
  for insert with check (
    exists (
      select 1 from public.clinics
      where clinics.id = clinic_id and clinics.owner_id = auth.uid()
    )
  );

create policy "Clinic owners can update their shifts" on public.shifts
  for update using (
    exists (
      select 1 from public.clinics
      where clinics.id = clinic_id and clinics.owner_id = auth.uid()
    )
    or auth.uid() = assigned_od_id
  );

-- ============================================
-- SHIFT CLAIMS
-- ============================================
create table public.shift_claims (
  id uuid default uuid_generate_v4() primary key,
  shift_id uuid references public.shifts(id) on delete cascade not null,
  od_id uuid references public.profiles(id) on delete cascade not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamp with time zone default now() not null,
  unique(shift_id, od_id)
);

alter table public.shift_claims enable row level security;

create policy "Users can view relevant claims" on public.shift_claims
  for select using (true);

create policy "ODs can insert claims" on public.shift_claims
  for insert with check (auth.uid() = od_id);

create policy "Clinic owners and ODs can update claims" on public.shift_claims
  for update using (
    auth.uid() = od_id
    or exists (
      select 1 from public.shifts
      join public.clinics on clinics.id = shifts.clinic_id
      where shifts.id = shift_id and clinics.owner_id = auth.uid()
    )
  );

-- ============================================
-- PREFERRED ODS
-- ============================================
create table public.preferred_ods (
  id uuid default uuid_generate_v4() primary key,
  clinic_id uuid references public.clinics(id) on delete cascade not null,
  od_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamp with time zone default now() not null,
  unique(clinic_id, od_id)
);

alter table public.preferred_ods enable row level security;

create policy "Anyone can view preferred ODs" on public.preferred_ods
  for select using (true);

create policy "Clinic owners can manage preferred ODs" on public.preferred_ods
  for insert with check (
    exists (
      select 1 from public.clinics
      where clinics.id = clinic_id and clinics.owner_id = auth.uid()
    )
  );

create policy "Clinic owners can delete preferred ODs" on public.preferred_ods
  for delete using (
    exists (
      select 1 from public.clinics
      where clinics.id = clinic_id and clinics.owner_id = auth.uid()
    )
  );

-- ============================================
-- MESSAGES
-- ============================================
create table public.messages (
  id uuid default uuid_generate_v4() primary key,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  receiver_id uuid references public.profiles(id) on delete cascade not null,
  shift_id uuid references public.shifts(id) on delete set null,
  content text not null,
  read_at timestamp with time zone,
  created_at timestamp with time zone default now() not null
);

alter table public.messages enable row level security;

create policy "Users can view their messages" on public.messages
  for select using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "Users can send messages" on public.messages
  for insert with check (auth.uid() = sender_id);

create policy "Receivers can mark messages read" on public.messages
  for update using (auth.uid() = receiver_id);

-- ============================================
-- REVIEWS
-- ============================================
create table public.reviews (
  id uuid default uuid_generate_v4() primary key,
  shift_id uuid references public.shifts(id) on delete cascade not null,
  reviewer_id uuid references public.profiles(id) on delete cascade not null,
  reviewee_id uuid references public.profiles(id) on delete cascade not null,
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text,
  created_at timestamp with time zone default now() not null,
  unique(shift_id, reviewer_id)
);

alter table public.reviews enable row level security;

create policy "Anyone can view reviews" on public.reviews
  for select using (true);

create policy "Shift participants can leave reviews" on public.reviews
  for insert with check (auth.uid() = reviewer_id);

-- ============================================
-- NOTIFICATIONS
-- ============================================
create table public.notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  message text not null,
  type text not null check (type in ('shift_available', 'shift_claimed', 'shift_accepted', 'shift_rejected', 'message', 'review')),
  read boolean not null default false,
  link text,
  created_at timestamp with time zone default now() not null
);

alter table public.notifications enable row level security;

create policy "Users can view own notifications" on public.notifications
  for select using (auth.uid() = user_id);

create policy "Anyone can create notifications" on public.notifications
  for insert with check (true);

create policy "Users can update own notifications" on public.notifications
  for update using (auth.uid() = user_id);

-- ============================================
-- FUNCTION: Handle new user signup
-- ============================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'role', 'od'),
    coalesce(new.raw_user_meta_data->>'full_name', '')
  );
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
