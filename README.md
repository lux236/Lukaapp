# Lukaverse

Personal life-tracking app (phone first). Step 1: expense tracker with categories and profiles.

- Plain HTML/CSS/JS, no build step. Hosted with GitHub Pages.
- Data: Supabase (Postgres + auth). Schema in `supabase/schema.sql`; each profile only sees its own rows (Row Level Security).
- Without Supabase keys in `config.js` the app runs in local demo mode (browser storage).
