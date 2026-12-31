# T5 Tales — An N23 Story

Private, role-based New Year celebration web portal for **T5 Class (N23)** — January 1st, 4:00 PM – 6:00 PM IST.

## Features

- **Animated New Year Countdown Hero** — Dead-center Days/Hours/Minutes/Seconds countdown to Jan 1, 2027 · 4:00 PM IST with Framer Motion transitions, `@tsparticles` starfield backdrop, aurora glassmorphism, and `canvas-confetti` celebrations.
- **Event Schedule Timeline** — Class Photo Shoot (4:00–6:00 PM) → Cake Cutting at FC → Dinner at FC.
- **Strict University Google OAuth** — Only `n23xxxx@rguktn.ac.in` emails present in the Supabase `students` whitelist can access the portal. External or non-class accounts are immediately signed out with the access restriction notice.
- **Database-Enforced RBAC & Privacy**
  - **Student (`STUDENT`)**: Views the countdown, schedule, and aggregate fund tracker (`get_fund_summary()` `SECURITY DEFINER` RPC — strictly no individual payment statuses exposed).
  - **Class Representative (`CR` — strictly `N230121` / `n230121@rguktn.ac.in`)**: Exclusive Fund Management checklist with instant search, All/Paid/Unpaid filters, touch-friendly payment toggles, and optimistic Supabase updates.

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase

1. Create a Supabase project.
2. Open the **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql).
3. Seed your class list:
   - Either adapt [`supabase/seed.example.sql`](./supabase/seed.example.sql), **or**
   - Generate `supabase/seed.sql` from a CSV/JSON roster:
     ```bash
     node scripts/generate-seed.mjs path/to/students.csv
     ```
     Expected CSV columns: `student_id,roll_no,name` (`name` is optional; email is automatically generated as lowercase `<student_id>@rguktn.ac.in`).
   - Run the generated `supabase/seed.sql` in Supabase SQL Editor.
4. Enable **Google OAuth**:
   - In Supabase Dashboard → **Authentication → Providers → Google**, enable Google and paste your Google Cloud OAuth Client ID & Secret.
   - In **Authentication → URL Configuration**, add your local dev URL (`http://localhost:5173`) and production URL to Redirect URLs.

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

### 4. Run Locally

```bash
npm run dev
```

### 5. Build for Production

```bash
npm run build
```

## Security Notes

- RLS is enabled on `public.students`.
- `SELECT` and `UPDATE` (`has_paid`, `updated_at`) are restricted at the database policy level strictly to `n230121@rguktn.ac.in`.
- A `BEFORE UPDATE` trigger prevents changing immutable columns (`student_id`, `roll_no`, `email`, `name`).
- `get_my_profile()` and `get_fund_summary()` are `SECURITY DEFINER` RPCs revoked from `anon` and restricted to verified T5 (`N23`) emails.
"# New-Year-Celeb" 
