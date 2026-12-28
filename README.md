# MANIT Find & Found

A refurbished, motion-powered, safety-first **Lost & Found** portal for **Maulana Azad National Institute of Technology (MANIT), Bhopal**.

## Features
- **Safety & Privacy First**
  - Only `@stu.manit.ac.in` students can publish, reveal sensitive photos, or submit claims.
  - Zero public PII exposure: emails are masked publicly (`22••••••@stu.manit.ac.in`) and never stored raw in the public `items` table.
  - **Auto-blur privacy shield** for `ID / Cards` and `Wallets`.
  - **Challenge-response claim verification** + **6-digit handover OTP** at safe CCTV-covered campus desks (`Student Affairs Office`, `LRC Desk`, `Main Gate Booth`, etc.).
  - Moderation flags (`Spam / Fake`, `Contains Exposed PII`, `Wrong Location / Info`, `Already Returned`).
- **Interactive Motion UI**
  - Obsidian dark & warm light themes with animated ambient grid backdrop and top-lit bevel CTAs.
  - **Interactive MANIT Campus Radar Map** with pulsing hotspot pins to filter by building.
  - **Command Search Palette** (`⌘K` / `Ctrl+K`) with quick campus chips and visual thumbnails.
  - Full-viewport split-view **Item Detail Overlay**, masonry feed, shimmer loading skeletons, and cursor-reactive spotlight cards.
- **Live Cloud Sync (Supabase)**
  - Real-time PostgreSQL updates (`items` & `claims`), strict Row Level Security (RLS), and 5 MB image uploads via Supabase Storage (`item-photos`).

## Tech Stack
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide Icons
- **Backend:** Supabase (Auth, Postgres, RLS, Realtime, Storage)

## Local Setup
```bash
npm install
cp .env.example .env.local
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```

Apply the database schema and RLS policies in [supabase/schema.sql](supabase/schema.sql) via your Supabase SQL Editor.

## Deploying to Vercel / Netlify
1. Import this GitHub repository into Vercel or Netlify.
2. Add environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Deploy! Then add your live URL to **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**.
