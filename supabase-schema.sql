-- Run this in Supabase → SQL Editor → New query, then click "Run".
-- Creates all the tables Lead Ledger needs.

create table if not exists websites (
  id text primary key,
  name text not null,
  color text not null default '#2563EB',
  active boolean not null default true,
  owner_id text,              -- 'admin' or an agent's id; null = admin-owned
  shared boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists statuses (
  id text primary key,
  name text not null,
  color text not null default '#2563EB',
  sort_order int not null default 0,
  animated boolean not null default false,
  sub_options jsonb not null default '[]'::jsonb
);

create table if not exists agents (
  id text primary key,
  name text not null,
  username text not null unique,
  password text not null,     -- plain text for this simple demo — see note below
  role text not null default 'agent', -- 'admin' or 'agent'
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  website_id text references websites(id),
  date_key text not null,          -- e.g. '2026-07-25'
  received_time timestamptz not null default now(),
  source text default 'website',   -- 'website' | 'whatsapp' | 'email'
  loan_type text,
  phone text,
  email text,
  name text,
  job_title text,
  location text,
  net_salary numeric,
  loan_amount numeric,
  salary_through text,             -- 'Bank' or 'Cash'
  employment_type text,
  remark text default '',
  status_id text default 'new',
  sub_status text,
  assigned_agent_id text references agents(id),
  edited jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists legacy_notes (
  id uuid primary key default gen_random_uuid(),
  author_id text references agents(id),
  text text not null,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);

-- Helpful indexes
create index if not exists leads_website_id_idx on leads(website_id);
create index if not exists leads_date_key_idx on leads(date_key);
create index if not exists leads_assigned_agent_idx on leads(assigned_agent_id);

-- Seed a starting admin account so you can log in immediately.
-- CHANGE THIS PASSWORD after your first login.
insert into agents (id, name, username, password, role)
values ('admin', 'CHD Oscar (Super Admin)', 'admin', 'admin123', 'admin')
on conflict (id) do nothing;

-- ⚠️ Security note: storing plain-text passwords (as the prototype does)
-- is fine for a quick internal tool, but not great practice long-term.
-- When you're ready, look into Supabase Auth (built-in, handles hashing,
-- sessions, and password resets for you) instead of rolling your own.
