import { createClient } from "@supabase/supabase-js";

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.warn(
    "⚠️  SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing. " +
    "Copy .env.example to .env and fill in your Supabase project details."
  );
}

// The service_role key bypasses row-level security, which is fine here
// because this file only ever runs on your own backend server — never
// ship this key to the frontend/browser.
export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
