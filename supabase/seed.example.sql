-- =============================================================================
-- T5 Tales - An N23 Story
-- Example Seed Data (REPLACE with your real T5 class list before launching!)
-- =============================================================================
-- Tip: Run `node scripts/generate-seed.mjs path/to/students.csv` or `.json`
--      to generate a clean supabase/seed.sql from your real class roster.
-- =============================================================================

insert into public.students (student_id, roll_no, email, name, has_paid)
values
  ('N230121', '01', 'n230121@rguktn.ac.in', 'Class Representative', false),
  ('N230122', '02', 'n230122@rguktn.ac.in', 'Sample Student 2', false),
  ('N230123', '03', 'n230123@rguktn.ac.in', 'Sample Student 3', false)
on conflict (student_id) do update
set
  roll_no = excluded.roll_no,
  email = excluded.email,
  name = excluded.name;
