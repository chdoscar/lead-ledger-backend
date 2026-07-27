import { Router } from "express";
import { supabase } from "../supabaseClient.js";

const router = Router();

// GET /api/leads — list all leads, newest first
router.get("/leads", async (req, res) => {
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .order("received_time", { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  return res.json(data);
});

// POST /api/leads — manually add a lead (e.g. from the WhatsApp "+" button)
router.post("/leads", async (req, res) => {
  const { data, error } = await supabase.from("leads").insert(req.body).select().single();
  if (error) return res.status(500).json({ error: error.message });
  return res.status(201).json(data);
});

// PATCH /api/leads/:id — update status, remark, assigned agent, edited fields, etc.
router.patch("/leads/:id", async (req, res) => {
  const { data, error } = await supabase
    .from("leads")
    .update(req.body)
    .eq("id", req.params.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  return res.json(data);
});

// DELETE /api/leads/:id
router.delete("/leads/:id", async (req, res) => {
  const { error } = await supabase.from("leads").delete().eq("id", req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  return res.status(204).send();
});

export default router;
