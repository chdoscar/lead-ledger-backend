import { Router } from "express";
import { supabase } from "../supabaseClient.js";

// Builds a standard GET/POST/PATCH/DELETE router for a simple Supabase table.
// `publicColumns` lets us exclude sensitive fields (like agent passwords)
// from GET responses without needing a separate file per table.
export function crudRouter(tableName, { publicColumns } = {}) {
  const router = Router();
  const select = publicColumns ? publicColumns.join(",") : "*";

  router.get("/", async (req, res) => {
    const { data, error } = await supabase.from(tableName).select(select);
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  });

  router.post("/", async (req, res) => {
    const { data, error } = await supabase.from(tableName).insert(req.body).select().single();
    if (error) return res.status(500).json({ error: error.message });
    res.status(201).json(data);
  });

  router.patch("/:id", async (req, res) => {
    const { data, error } = await supabase
      .from(tableName)
      .update(req.body)
      .eq("id", req.params.id)
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  });

  router.delete("/:id", async (req, res) => {
    const { error } = await supabase.from(tableName).delete().eq("id", req.params.id);
    if (error) return res.status(500).json({ error: error.message });
    res.status(204).send();
  });

  return router;
}
