-- =============================================================================
-- T5 Tales - An N23 Story
-- Supabase Database Schema, Row Level Security (RLS), and Secure RPC Functions
-- =============================================================================
-- Safely re-runnable on both new and existing databases.
-- =============================================================================

-- 1. Table Definition
create table if not exists public.students (
  student_id text primary key
    check (student_id = upper(student_id) and student_id ~ '^N[0-9]{6}$'),
  roll_no text unique not null,
  email text unique not null
    check (email = lower(email) and email = lower(student_id) || '@rguktn.ac.in'),
  name text,
  gender text not null default 'F'
    check (gender in ('M', 'F')),
  has_paid boolean not null default false,
  amount_paid integer not null default 0
    check (amount_paid >= 0),
  updated_at timestamptz not null default now()
);

-- Ensure existing tables created with older schema are upgraded safely
alter table public.students
  drop constraint if exists students_student_id_check;
alter table public.students
  add constraint students_student_id_check
  check (student_id = upper(student_id) and student_id ~ '^N[0-9]{6}$');

alter table public.students
  add column if not exists gender text not null default 'F';
alter table public.students
  drop constraint if exists students_gender_check;
alter table public.students
  add constraint students_gender_check
  check (gender in ('M', 'F'));

alter table public.students
  add column if not exists amount_paid integer not null default 0;
alter table public.students
  drop constraint if exists students_amount_paid_check;
alter table public.students
  add constraint students_amount_paid_check
  check (amount_paid >= 0);

-- Backfill existing paid rows to 100 INR if amount_paid was still 0
update public.students
set amount_paid = 100
where has_paid = true and amount_paid = 0;

-- Drop existing trigger temporarily so re-running schema.sql can safely sync gender
drop trigger if exists trg_students_before_update on public.students;

-- Keep gender classification synced with the official T5 roster
update public.students
set gender = case
  when roll_no in ('4','7','12','14','22','30','31','32','36','54','55','56','58','59') then 'M'
  else 'F'
end;

comment on table public.students is
  'Authorized T5 class roster and flexible New Year celebration payment tracking.';

create index if not exists idx_students_email_lower on public.students (lower(email));
create index if not exists idx_students_has_paid on public.students (has_paid);
create index if not exists idx_students_roll_no on public.students (roll_no);
create index if not exists idx_students_gender on public.students (gender);

-- 2. Automatically maintain updated_at, keep has_paid synced, and protect immutable columns
create or replace function public.handle_student_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Only allow payment status, amount_paid, and timestamp to change via normal UPDATE
  if new.student_id is distinct from old.student_id
     or new.roll_no is distinct from old.roll_no
     or new.email is distinct from old.email
     or new.name is distinct from old.name
     or new.gender is distinct from old.gender then
    raise exception 'Only has_paid, amount_paid, and updated_at can be modified.'
      using errcode = '42501';
  end if;

  -- Keep has_paid consistent with amount_paid
  if new.amount_paid is distinct from old.amount_paid then
    new.has_paid := (coalesce(new.amount_paid, 0) > 0);
  elsif new.has_paid is distinct from old.has_paid then
    new.amount_paid := case when new.has_paid then 100 else 0 end;
  end if;

  if new.amount_paid < 0 then
    raise exception 'amount_paid cannot be negative.'
      using errcode = '22003';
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

drop policy if exists "CR can view full students table" on public.students;
drop policy if exists "CR can update payment status" on public.students;

-- SELECT (Full Table): Strictly CR (n230121@rguktn.ac.in) ONLY
create policy "CR can view full students table"
  on public.students
  for select
  to authenticated
  using (public.current_user_email() = 'n230121@rguktn.ac.in');

-- UPDATE (has_paid, amount_paid, updated_at): Strictly CR (n230121@rguktn.ac.in) ONLY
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
grant update (has_paid, amount_paid, updated_at) on public.students to authenticated;

-- 4b. Fund Ledger Table (Expenditures & Extra / Sponsored Funds)
create table if not exists public.fund_transactions (
  id uuid primary key default gen_random_uuid(),
  entry_type text not null
    check (entry_type in ('EXPENSE', 'FUND')),
  title text not null
    check (char_length(trim(title)) > 0),
  amount integer not null
    check (amount > 0),
  created_by text not null default public.current_user_email(),
  created_at timestamptz not null default now()
);

comment on table public.fund_transactions is
  'CR-managed expenditure entries and additional sponsored/own fund additions.';

create index if not exists idx_fund_transactions_created_at
  on public.fund_transactions (created_at desc);
create index if not exists idx_fund_transactions_entry_type
  on public.fund_transactions (entry_type);

alter table public.fund_transactions enable row level security;

drop policy if exists "CR can view fund transactions" on public.fund_transactions;
drop policy if exists "CR can insert fund transactions" on public.fund_transactions;
drop policy if exists "CR can delete fund transactions" on public.fund_transactions;

create policy "CR can view fund transactions"
  on public.fund_transactions
  for select
  to authenticated
  using (public.current_user_email() = 'n230121@rguktn.ac.in');

create policy "CR can insert fund transactions"
  on public.fund_transactions
  for insert
  to authenticated
  with check (
    public.current_user_email() = 'n230121@rguktn.ac.in'
    and created_by = 'n230121@rguktn.ac.in'
  );

create policy "CR can delete fund transactions"
  on public.fund_transactions
  for delete
  to authenticated
  using (public.current_user_email() = 'n230121@rguktn.ac.in');

revoke all on public.fund_transactions from anon;
revoke update, truncate on public.fund_transactions from authenticated;
grant select, insert, delete on public.fund_transactions to authenticated;

-- 5. SECURITY DEFINER RPC: Verify caller & return ONLY their own profile + role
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
  v_total_collected bigint;
  v_boys_total bigint;
  v_boys_paid bigint;
  v_girls_total bigint;
  v_girls_paid bigint;
  v_extra_funds bigint := 0;
  v_total_spent bigint := 0;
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
    count(*) filter (where has_paid = true or amount_paid > 0),
    coalesce(sum(case when amount_paid > 0 then amount_paid when has_paid = true then 100 else 0 end), 0),
    count(*) filter (where gender = 'M'),
    count(*) filter (where gender = 'M' and (has_paid = true or amount_paid > 0)),
    count(*) filter (where gender = 'F'),
    count(*) filter (where gender = 'F' and (has_paid = true or amount_paid > 0))
    into
      v_total_students,
      v_paid_count,
      v_total_collected,
      v_boys_total,
      v_boys_paid,
      v_girls_total,
      v_girls_paid
    from public.students;

  select
    coalesce(sum(amount) filter (where entry_type = 'FUND'), 0),
    coalesce(sum(amount) filter (where entry_type = 'EXPENSE'), 0)
    into
      v_extra_funds,
      v_total_spent
    from public.fund_transactions;

  return jsonb_build_object(
    'total_students', v_total_students,
    'paid_count', v_paid_count,
    'total_collected', v_total_collected,
    'boys_total', v_boys_total,
    'boys_paid', v_boys_paid,
    'girls_total', v_girls_total,
    'girls_paid', v_girls_paid,
    'extra_funds', v_extra_funds,
    'total_spent', v_total_spent,
    'remaining_funds', v_total_collected + v_extra_funds - v_total_spent
  );
end;
$$;

-- Restrict RPC execution strictly to authenticated users
revoke all on function public.get_my_profile() from public, anon;
revoke all on function public.get_fund_summary() from public, anon;
grant execute on function public.get_my_profile() to authenticated;
grant execute on function public.get_fund_summary() to authenticated;
