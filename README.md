# Lead Ledger — Backend

This is the real backend for your Lead Ledger app: it receives inbound
emails from CloudMailin and stores leads in Supabase, and exposes a small
REST API the frontend can eventually connect to.

## What's in here

```
lead-ledger-backend/
├── server.js                 ← starts the server, mounts all routes
├── src/
│   ├── supabaseClient.js     ← connects to your Supabase database
│   ├── parseLead.js          ← turns raw email text into lead fields
│   └── routes/
│       ├── inboundEmail.js   ← CloudMailin webhook endpoint
│       ├── leads.js          ← CRUD API for leads
│       ├── auth.js           ← POST /api/login (checks password server-side)
│       └── crudFactory.js    ← generic CRUD for websites/statuses/agents/legacy_notes
├── supabase-schema.sql       ← run this once in Supabase to create your tables
├── .env.example               ← copy to .env and fill in your keys
└── package.json
```

### API surface

| Method | Path | What it does |
|---|---|---|
| POST | `/api/login` | Checks username+password, returns the matched agent (no password) |
| GET/POST | `/api/leads` | List / create leads |
| PATCH/DELETE | `/api/leads/:id` | Update / delete a lead |
| GET/POST | `/api/websites` | List / create websites |
| PATCH/DELETE | `/api/websites/:id` | Update / delete a website |
| GET/POST | `/api/statuses` | List / create statuses |
| PATCH/DELETE | `/api/statuses/:id` | Update / delete a status |
| GET/POST | `/api/agents` | List (no passwords) / create agents |
| PATCH/DELETE | `/api/agents/:id` | Update (incl. setting a password) / delete an agent |
| GET/POST | `/api/legacy-notes` | List / create legacy notes |
| PATCH | `/api/legacy-notes/:id` | Edit a legacy note |
| POST | `/api/inbound-email/:websiteId` | CloudMailin webhook target |

---

## 1. Set up Supabase

1. Go to [supabase.com](https://supabase.com), sign up, click **New project**.
   Pick a region, set a database password (save it somewhere), wait ~2 min for it to provision.
2. Open **SQL Editor → New query**, paste the entire contents of `supabase-schema.sql`, click **Run**.
   This creates the `websites`, `statuses`, `agents`, `leads`, and `legacy_notes` tables, and seeds one admin login (`admin` / `admin123`).
3. Go to **Project Settings → API**. Copy:
   - **Project URL** → goes in `.env` as `SUPABASE_URL`
   - **service_role key** (not the `anon` key — this one bypasses row security since only your backend uses it) → goes in `.env` as `SUPABASE_SERVICE_ROLE_KEY`

## 2. Set up the backend locally

```bash
cd lead-ledger-backend
npm install
cp .env.example .env
# now edit .env and paste in your Supabase URL + service role key,
# and make up a random CLOUDMAILIN_SECRET
npm run dev
```

Visit `http://localhost:3000` — you should see "Lead Ledger backend is running."

## 3. Set up CloudMailin

1. Sign up at [cloudmailin.com](https://cloudmailin.com) (free tier: 10,000 emails/month).
2. Create an **Address**. You'll get something like `a1b2c3d4@cloudmailin.net`.
   Set the format to **JSON**.
3. For the **Target URL**, once your backend is deployed (step 5 below), use:
   ```
   https://your-backend-url.com/api/inbound-email/db?secret=YOUR_CLOUDMAILIN_SECRET
   ```
   Replace `db` with the actual website id from your `websites` table (e.g. `db` for Debtfree.my), and `YOUR_CLOUDMAILIN_SECRET` with whatever you put in `.env`.
4. **Repeat step 2–3 for each website** you want to track — one CloudMailin address per website keeps leads correctly attributed.

### Forwarding from Gmail

Since your leads currently land in Gmail:

1. Gmail → **Settings → Forwarding and POP/IMAP → Add a forwarding address** → paste your CloudMailin address → Next → Proceed.
2. Gmail emails a confirmation code to that address. Check **CloudMailin dashboard → your address → message log** to find it, then paste the code back into Gmail to confirm.
3. Go to **Settings → Filters and Blocked Addresses → Create a new filter**. Set criteria matching your lead emails (e.g. `from:leads@debtfree.my`), and under actions check **"Forward it to"** → pick your CloudMailin address. This way only real leads get forwarded, not your whole inbox.

## 4. Push this to GitHub

```bash
cd lead-ledger-backend
git init
git add .
git commit -m "Initial backend"
```

Then on [github.com](https://github.com), create a new empty repository, and follow the "push an existing repository" instructions it shows you (basically `git remote add origin ...` then `git push -u origin main`).

**Important:** `.env` is not included by default in what you should commit — create a `.gitignore` file with `.env` and `node_modules/` in it before your first commit, so your real Supabase keys never end up on GitHub.

## 5. Deploy the backend

Easiest option: **Render.com**
1. Sign up, click **New → Web Service**, connect your GitHub repo.
2. Build command: `npm install`. Start command: `npm start`.
3. Add your `.env` values under **Environment** in Render's dashboard (same names as `.env.example`).
4. Deploy — Render gives you a public URL like `https://lead-ledger-backend.onrender.com`. Use that as your CloudMailin Target URL base in step 3.

(Railway.app and Vercel also work similarly if you prefer either of those.)

---

## What's next

The frontend (`lead-ledger.jsx`) now calls this API directly instead of
using in-browser storage — it fetches leads/websites/statuses/agents/legacy
notes after login, and every edit (status change, new lead, settings save,
etc.) is a real request to this backend. Two things to double check:

1. Open `lead-ledger.jsx` and confirm the `API_BASE` constant near the top
   points at your actual Render URL, e.g.:
   ```js
   const API_BASE = "https://lead-ledger-backend-xxxx.onrender.com/api";
   ```
2. In `server.js`, the `cors()` call currently allows requests from
   anywhere. Once you know where the frontend will actually be hosted,
   tighten it to just that origin, e.g. `cors({ origin: "https://your-frontend-domain.com" })`.
