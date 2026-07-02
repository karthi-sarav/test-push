import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";
import { z } from "zod";

const createLeadSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email").optional().nullable(),
  phone: z.string().optional().nullable(),
  company: z.string().optional().nullable(),
  status: z.enum(["new", "contacted", "qualified", "proposal", "won", "lost"]).default("new"),
  source: z
    .enum(["website", "referral", "cold_call", "email", "social_media", "event", "other"])
    .optional()
    .nullable(),
  assigned_to: z.string().uuid("Invalid UUID").optional().nullable(),
  deal_value: z.number().nonnegative("Deal value must be non-negative").optional().nullable(),
  notes: z.string().optional().nullable(),
});

export type Lead = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  status: string;
  source: string | null;
  assigned_to: string | null;
  deal_value: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    try {
      const { status, source, search, page = "1", limit = "50" } = req.query;

      const conditions: string[] = [];
      const params: unknown[] = [];
      let paramIdx = 1;

      if (status && typeof status === "string") {
        conditions.push(`status = $${paramIdx++}`);
        params.push(status);
      }

      if (source && typeof source === "string") {
        conditions.push(`source = $${paramIdx++}`);
        params.push(source);
      }

      if (search && typeof search === "string") {
        conditions.push(
          `(name ILIKE $${paramIdx} OR email ILIKE $${paramIdx} OR company ILIKE $${paramIdx})`
        );
        params.push(`%${search}%`);
        paramIdx++;
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

      const pageNum = Math.max(1, parseInt(String(page), 10));
      const limitNum = Math.min(200, Math.max(1, parseInt(String(limit), 10)));
      const offset = (pageNum - 1) * limitNum;

      const countRows = await query<{ total: string }>(
        `SELECT COUNT(*) AS total FROM leads ${whereClause}`,
        params
      );
      const total = parseInt(countRows[0]?.total ?? "0", 10);

      const leads = await query<Lead>(
        `SELECT * FROM leads ${whereClause} ORDER BY created_at DESC LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
        [...params, limitNum, offset]
      );

      return res.status(200).json({
        leads,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum),
        },
      });
    } catch (err) {
      console.error("GET /api/leads error:", err);
      return res.status(500).json({ error: "Failed to fetch leads" });
    }
  }

  if (req.method === "POST") {
    try {
      const parsed = createLeadSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
      }

      const { name, email, phone, company, status, source, assigned_to, deal_value, notes } =
        parsed.data;

      const rows = await query<Lead>(
        `INSERT INTO leads (name, email, phone, company, status, source, assigned_to, deal_value, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [name, email ?? null, phone ?? null, company ?? null, status, source ?? null, assigned_to ?? null, deal_value ?? null, notes ?? null]
      );

      return res.status(201).json({ lead: rows[0] });
    } catch (err) {
      console.error("POST /api/leads error:", err);
      return res.status(500).json({ error: "Failed to create lead" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
