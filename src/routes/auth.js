import { Router } from "express";
import { supabase } from "../supabaseClient.js";

const router = Router();

// POST /api/login  { username, password }
// Checks credentials against the agents table server-side. The frontend
// NEVER receives the agents list with passwords attached — only this one
// matched account, with the password field stripped out.
router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  const { data: agent, error } = await supabase
    .from("agents")
    .select("*")
    .ilike("username", username.trim())
    .eq("active", true)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!agent || agent.password !== password) {
    return res.status(401).json({ error: "Username or password is incorrect." });
  }

  const { password: _omit, ...safeAgent } = agent;
  return res.json(safeAgent);
});

export default router;
