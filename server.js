import "dotenv/config";
import express from "express";
import cors from "cors";
import inboundEmailRoutes from "./src/routes/inboundEmail.js";
import leadsRoutes from "./src/routes/leads.js";
import authRoutes from "./src/routes/auth.js";
import { crudRouter } from "./src/routes/crudFactory.js";

const app = express();

app.use(cors()); // for local dev; tighten this to your frontend's domain in production
app.use(express.json({ limit: "5mb" })); // CloudMailin payloads can include attachments

app.get("/", (req, res) => {
  res.send("Lead Ledger backend is running.");
});

app.use("/api", authRoutes);
app.use("/api", inboundEmailRoutes);
app.use("/api", leadsRoutes);
app.use("/api/websites", crudRouter("websites"));
app.use("/api/statuses", crudRouter("statuses"));
// Agents: GET never returns the password column. POST/PATCH still accept
// a password field (that's how the super admin sets one), it's just never
// sent back out in a response.
app.use("/api/agents", crudRouter("agents", {
  publicColumns: ["id", "name", "username", "role", "active", "created_at"],
}));
app.use("/api/legacy-notes", crudRouter("legacy_notes"));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Lead Ledger backend listening on port ${PORT}`);
});
