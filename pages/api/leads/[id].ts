import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";
import { z } from "zod";
import type { Lead } from "./index";

const updateLeadSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  email: z.string().email("Invalid email").optional().nullable(),
  phone: z.string().optional().nullable(),
  company: z.string().optional().nullable(),
  status: z.enum(["new", "contacted", "qualified", "proposal", "won", "lost"]).optional(),
  source: z
    .enum(["website", "referral", "cold_call", "email", "social_media", "event", "other"])
    .optional()
    .nullable(),
  assigned_to: z.string().uuid("Invalid UUID").optional().nullable(),
  deal_value: z.number().nonnegative("Deal value must be non-negative").optional().nullable(),
  notes: z.string().optional().nullable(),
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;

  if (typeof id !== "string") {
    return res.status(400).json({ error: "Invalid lead ID" });
  }

  if (req.method === "GET") {
    try {
      const rows = await query<Lead>("SELECT * FROM leads WHERE id = $1", [id]);
      if (rows.length === 0) {
        return res.status(404).json({ error: "Lead not found" });
      }
      return res.status(200).json({ lead: rows[0] });
    } catch (err) {
      console.error("GET /api/leads/[id] error:", err);
      return res.status(500).json({ error: "Failed to fetch lead" });
    }
  }

  if (req.method === "PATCH") {
    try {
      const parsed = updateLeadSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
      }

      const updates = parsed.data;
      const fields = Object.keys(updates) as (keyof typeof updates)[];

      if (fields.length === 0) {
        return res.status(400).json({ error: "No fields to update" });
      }

      const setClauses = fields.map((field, i) => `${field} = $${i + 1}`);
      setClauses.push(`updated_at = now()`);
      const values = fields.map((f) => updates[f] ?? null);
      values.push(id);

      const rows = await query<Lead>(
        `UPDATE leads SET ${setClauses.join(", ")} WHERE id = $${fields.length + 1} RETURNING *`,
        values
      );

      if (rows.length === 0) {
        return res.status(404).json({ error: "Lead not found" });
      }

      return res.status(200).json({ lead: rows[0] });
    } catch (err) {
      console.error("PATCH /api/leads/[id] error:", err);
      return res.status(500).json({ error: "Failed to update lead" });
    }
  }

  if (req.method === "DELETE") {
    try {
      const rows = await query<{ id: string }>(
        "DELETE FROM leads WHERE id = $1 RETURNING id",
        [id]
      );
      if (rows.length === 0) {
        return res.status(404).json({ error: "Lead not found" });
      }
      return res.status(200).json({ success: true, id: rows[0].id });
    } catch (err) {
      console.error("DELETE /api/leads/[id] error:", err);
      return res.status(500).json({ error: "Failed to delete lead" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
