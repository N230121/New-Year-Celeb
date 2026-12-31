-- =============================================================================
-- T5 Tales - An N23 Story
-- Supabase Database Schema, Row Level Security (RLS), and Secure RPC Functions
-- =============================================================================
-- Run this script in the Supabase SQL Editor.
-- IMPORTANT:
-- 1. Enable Google OAuth in Supabase Auth -> Providers -> Google.
-- 2. Add your deployed URL and http://localhost:5173 to Auth -> URL Configuration.
-- 3. Seed the `students` table using your class list (see supabase/seed.example.sql
--    or scripts/generate-seed.mjs).
-- =============================================================================

-- 1. Table Definition
create table if not exists public.students (
  student_id text primary key
    check (student_id = upper(student_id) and student_id ~ '^N[0-9]{6}$'),
  roll_no text unique not null,
  email text unique not null
    check (email = lower(email) and email = lower(student_id) || '@rguktn.ac.in'),
  name text,
  has_paid boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Ensure existing tables created with the older ^N23 check are updated safely
alter table public.students
  drop constraint if exists students_student_id_check;
alter table public.students
  add constraint students_student_id_check
  check (student_id = upper(student_id) and student_id ~ '^N[0-9]{6}$');

comment on table public.students is
  'Authorized T5 (N23) class roster and 100 INR New Year celebration payment tracking.';

create index if not exists idx_students_email_lower on public.students (lower(email));
create index if not exists idx_students_has_paid on public.students (has_paid);
create index if not exists idx_students_roll_no on public.students (roll_no);

-- 2. Automatically maintain updated_at and protect immutable columns on UPDATE
create or replace function public.handle_student_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Only allow payment status and timestamp to change via normal UPDATE
  if new.student_id is distinct from old.student_id
     or new.roll_no is distinct from old.roll_no
     or new.email is distinct from old.email
     or new.name is distinct from old.name then
    raise exception 'Only has_paid and updated_at can be modified.'
      using errcode = '42501';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_students_before_update on public.students;
create trigger trg_students_before_update
before update on public.students
for each row
execute function public.handle_student_update();

-- 3. Helper function to extract normalized email from Supabase JWT
create or replace function public.current_user_email()
returns text
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

-- 4. Enable Row Level Security (RLS)
alter table public.students enable row level security;

-- Drop existing policies so script is safely re-runnable
drop policy if exists "CR can view full students table" on public.students;
drop policy if exists "CR can update payment status" on public.students;

-- SELECT (Full Table): Strictly CR (n230121@rguktn.ac.in) ONLY
create policy "CR can view full students table"
  on public.students
  for select
  to authenticated
  using (public.current_user_email() = 'n230121@rguktn.ac.in');

-- UPDATE (has_paid, updated_at): Strictly CR (n230121@rguktn.ac.in) ONLY
create policy "CR can update payment status"
  on public.students
  for update
  to authenticated
  using (public.current_user_email() = 'n230121@rguktn.ac.in')
  with check (public.current_user_email() = 'n230121@rguktn.ac.in');

-- Lock down table-level privileges (no INSERT/DELETE from client roles)
revoke all on public.students from anon;
revoke insert, delete, truncate on public.students from authenticated;
grant select on public.students to authenticated;
grant update (has_paid, updated_at) on public.students to authenticated;

-- 5. SECURITY DEFINER RPC: Verify caller & return ONLY their own profile + role
--    Regular students cannot SELECT from public.students due to RLS, so this
--    lets the app confirm whitelist membership without exposing classmates.
create or replace function public.get_my_profile()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_email text := public.current_user_email();
  v_student record;
  v_role text;
begin
  if auth.uid() is null or v_email = '' then
    raise exception 'ACCESS_RESTRICTED: Authentication required.'
      using errcode = '42501';
  end if;

  if v_email !~ '^n[0-9]{6}@rguktn\.ac\.in$' then
    raise exception 'ACCESS_RESTRICTED: This portal is strictly for T5 class (N23) members.'
      using errcode = '42501';
  end if;

  select student_id, roll_no, email, name
    into v_student
    from public.students
   where lower(email) = v_email
   limit 1;

  if not found then
    raise exception 'ACCESS_RESTRICTED: This portal is strictly for T5 class (N23) members.'
      using errcode = '42501';
  end if;

  v_role := case
    when v_student.student_id = 'N230121' and v_email = 'n230121@rguktn.ac.in' then 'CR'
    else 'STUDENT'
  end;

  return jsonb_build_object(
    'student_id', v_student.student_id,
    'roll_no', v_student.roll_no,
    'email', v_student.email,
    'name', v_student.name,
    'role', v_role
  );
end;
$$;

-- 6. SECURITY DEFINER RPC: Aggregate Fund Summary (Strictly NO individual rows)
create or replace function public.get_fund_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_email text := public.current_user_email();
  v_total_students bigint;
  v_paid_count bigint;
begin
  if auth.uid() is null or v_email = '' then
    raise exception 'ACCESS_RESTRICTED: Authentication required.'
      using errcode = '42501';
  end if;

  if v_email !~ '^n[0-9]{6}@rguktn\.ac\.in$'
     or not exists (select 1 from public.students where lower(email) = v_email) then
    raise exception 'ACCESS_RESTRICTED: This portal is strictly for T5 class (N23) members.'
      using errcode = '42501';
  end if;

  select
    count(*),
    count(*) filter (where has_paid = true)
    into v_total_students, v_paid_count
    from public.students;

  return jsonb_build_object(
    'total_students', v_total_students,
    'paid_count', v_paid_count,
    'total_collected', v_paid_count * 100
  );
end;
$$;

-- Restrict RPC execution strictly to authenticated users
revoke all on function public.get_my_profile() from public, anon;
revoke all on function public.get_fund_summary() from public, anon;
grant execute on function public.get_my_profile() to authenticated;
grant execute on function public.get_fund_summary() to authenticated;
