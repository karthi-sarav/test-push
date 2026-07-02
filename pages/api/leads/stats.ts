import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";

type StatusCount = { status: string; count: string };
type SourceCount = { source: string; count: string };
type TimeSeriesRow = { date: string; count: string };
type TotalRow = { total: string };

export type LeadsStats = {
  totalLeads: number;
  byStatus: { status: string; count: number }[];
  bySource: { source: string; count: number }[];
  overTime: { date: string; count: number }[];
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const [totalRows, statusRows, sourceRows, timeRows] = await Promise.all([
      query<TotalRow>("SELECT COUNT(*) AS total FROM leads"),

      query<StatusCount>(
        `SELECT status, COUNT(*) AS count
         FROM leads
         GROUP BY status
         ORDER BY count DESC`
      ),

      query<SourceCount>(
        `SELECT COALESCE(source, 'unknown') AS source, COUNT(*) AS count
         FROM leads
         GROUP BY source
         ORDER BY count DESC`
      ),

      query<TimeSeriesRow>(
        `SELECT
           DATE_TRUNC('day', created_at)::DATE::TEXT AS date,
           COUNT(*) AS count
         FROM leads
         WHERE created_at >= NOW() - INTERVAL '90 days'
         GROUP BY DATE_TRUNC('day', created_at)
         ORDER BY date ASC`
      ),
    ]);

    const stats: LeadsStats = {
      totalLeads: parseInt(totalRows[0]?.total ?? "0", 10),
      byStatus: statusRows.map((r) => ({ status: r.status, count: parseInt(r.count, 10) })),
      bySource: sourceRows.map((r) => ({ source: r.source, count: parseInt(r.count, 10) })),
      overTime: timeRows.map((r) => ({ date: r.date, count: parseInt(r.count, 10) })),
    };

    return res.status(200).json({ stats });
  } catch (err) {
    console.error("GET /api/leads/stats error:", err);
    return res.status(500).json({ error: "Failed to fetch lead stats" });
  }
}
