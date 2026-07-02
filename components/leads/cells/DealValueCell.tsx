"use client";

import type { Lead } from "@/pages/api/leads/index";

export function DealValueCell({ row }: { row: Lead; value: unknown }) {
  const val = row.deal_value;
  if (val === null || val === undefined) return <span className="text-muted-foreground text-xs">—</span>;
  const num = typeof val === "string" ? parseFloat(val) : Number(val);
  if (isNaN(num)) return <span className="text-muted-foreground text-xs">—</span>;
  return (
    <span className="text-sm font-medium tabular-nums">
      {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(num)}
    </span>
  );
}
