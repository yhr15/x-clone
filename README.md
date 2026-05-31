# Chirp - a tiny X-like app

A minimal X (Twitter)-style app: simple email + password login (no 2FA) and a
public timeline you can post short "chirps" to. Frontend is **Vite + React**,
backend is **Supabase** (Postgres + Auth), deployed to **GitHub Pages** via
GitHub Actions.

> Secrets are never committed. `.env.local` is gitignored; the build reads the
> Supabase URL/anon key from GitHub Actions Secrets at deploy time. The anon key
> is a public client key and is protected by Row Level Security (RLS).

---

## 1. Create the Supabase project

1. Go to https://supabase.com and sign in, then **New project**.
2. Pick a name, a strong database password, and a region near you. Wait ~2 min.
3. Open **SQL Editor -> New query**, paste the contents of
   [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. This creates
   the `posts` table, the RLS policies, and enables realtime.
4. (Recommended for a frictionless demo) Disable email confirmation so signup
   logs you in immediately: **Authentication -> Sign In / Providers -> Email**,
   turn **Confirm email** OFF. (If you leave it ON, new users must click a link
   in their email before they can sign in.)
5. Copy your keys from **Project Settings -> API**:
   - **Project URL** -> use as `VITE_SUPABASE_URL`
   - **Project API keys -> anon public** -> use as `VITE_SUPABASE_ANON_KEY`

## 2. Run it locally

```bash
npm install
cp .env.example .env.local      # then edit .env.local with your real values
npm run dev
```

Open the printed URL (usually http://localhost:5173/x-clone/). Sign up, then
post a chirp.

## 3. Deploy to GitHub Pages

The repo already contains `.github/workflows/deploy.yml`. You just need to add
the secrets and turn Pages on.

1. **Add the build secrets** (GitHub -> repo -> **Settings -> Secrets and
   variables -> Actions -> New repository secret**), create two:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
2. **Enable Pages**: **Settings -> Pages -> Build and deployment -> Source:
   GitHub Actions**.
3. Push to `main` (or re-run the workflow from the **Actions** tab). When it
   finishes, your site is live at:
   `https://<your-github-username>.github.io/x-clone/`

> If you name the repo something other than `x-clone`, update `base` in
> [`vite.config.js`](vite.config.js) to `/<your-repo-name>/` so asset paths
> resolve on Pages.

## How security works here

- The **anon public** key is designed to live in client-side code. Anyone can
  read it; that is expected.
- What actually protects your data is **RLS** (see `supabase/schema.sql`):
  everyone can read the timeline, but only authenticated users can insert posts
  as themselves, and users can only delete their own posts.
- The **service_role** key bypasses RLS. It is never used in this project and
  must never be committed or shipped to the browser.

## Project layout

```
x-clone/
  index.html
  vite.config.js              # base path for GitHub Pages
  src/
    main.jsx
    App.jsx                   # auth + timeline UI
    supabaseClient.js         # reads env vars, builds the client
    index.css
  supabase/
    schema.sql                # table + RLS + realtime (run in Supabase)
  .github/workflows/
    deploy.yml                # build with secrets, deploy to Pages
  .env.example                # template; copy to .env.local (gitignored)
```
