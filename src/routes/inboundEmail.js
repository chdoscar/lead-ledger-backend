import { Router } from "express";
import { supabase } from "../supabaseClient.js";
import { parseLeadFromEmail } from "../parseLead.js";

const router = Router();

// CloudMailin POSTs here every time an email arrives at your inbound
// address. Set up one CloudMailin address PER WEBSITE, and point each
// one's Target URL at:
//
//   https://your-backend.com/api/inbound-email/<websiteId>?secret=<CLOUDMAILIN_SECRET>
//
// <websiteId> should match a row in your `websites` table (see schema.sql).
router.post("/inbound-email/:websiteId", async (req, res) => {
  // Simple shared-secret check so random people on the internet can't
  // POST fake leads into your database.
  if (req.query.secret !== process.env.CLOUDMAILIN_SECRET) {
    return res.status(401).json({ error: "Invalid or missing secret" });
  }

  const { websiteId } = req.params;
  const payload = req.body; // CloudMailin's parsed JSON email

  const subject = payload?.headers?.subject || "";
  const plain = payload?.plain || "";
  const html = payload?.html || "";
  const fromAddress = payload?.envelope?.from || "";

  const extracted = parseLeadFromEmail({ subject, plain, html });

  // Use whichever status the admin has marked as "default for incoming
  // leads" in Settings, instead of assuming a status with id "new" always
  // exists — it might have been renamed or deleted.
  let defaultStatusId = "new";
  const { data: defaultStatus } = await supabase
    .from("statuses")
    .select("id")
    .eq("is_default", true)
    .maybeSingle();
  if (defaultStatus) {
    defaultStatusId = defaultStatus.id;
  } else {
    const { data: firstStatus } = await supabase
      .from("statuses")
      .select("id")
      .order("sort_order", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (firstStatus) defaultStatusId = firstStatus.id;
  }

  const now = new Date();
  // Render's server clock runs in UTC, but leads should group under the
  // calendar day as seen in Malaysia (UTC+8) — otherwise anything received
  // between midnight and 8am MYT gets filed under the previous day.
  const myTime = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const dateKey = `${String(myTime.getUTCDate()).padStart(2, "0")}/${String(myTime.getUTCMonth() + 1).padStart(2, "0")}/${myTime.getUTCFullYear()}`;
  const lead = {
    website_id: websiteId,
    date_key: dateKey, // DD/MM/YYYY, Malaysia calendar day — must match the format the frontend uses for grouping
    received_time: now.toISOString(), // real UTC instant — the frontend converts this to local time for display
    source: "email",
    status_id: defaultStatusId,
    assigned_agent_id: null,
    remark: "",
    email: extracted.email || fromAddress,
    ...extracted,
  };

  const { data, error } = await supabase.from("leads").insert(lead).select().single();

  if (error) {
    console.error("Failed to insert lead:", error);
    // Included here temporarily so the error is visible in CloudMailin's
    // dashboard without needing to dig through Render's logs. Once things
    // are working, it's fine to switch this back to a generic message.
    return res.status(500).json({
      error: "Could not save lead",
      details: error.message,
      hint: error.hint || null,
      code: error.code || null,
    });
  }

  console.log(`New lead saved from ${fromAddress} → website ${websiteId}`);
  return res.status(200).json({ ok: true, lead: data });
});

export default router;
