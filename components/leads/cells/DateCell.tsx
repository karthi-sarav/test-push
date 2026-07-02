"use client";

import type { Lead } from "@/pages/api/leads/index";

export function DateCell({ row }: { row: Lead; value: unknown }) {
  const raw = row.created_at;
  if (!raw) return <span className="text-muted-foreground text-xs">—</span>;
  const date = new Date(raw);
  return (
    <span className="text-sm text-muted-foreground tabular-nums">
      {date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
    </span>
  );
}
