"use client";

import { Badge } from "@/components/ui/badge";
import type { Lead } from "@/pages/api/leads/index";

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  new: { label: "New", variant: "default" },
  contacted: { label: "Contacted", variant: "secondary" },
  qualified: { label: "Qualified", variant: "outline" },
  proposal: { label: "Proposal", variant: "outline" },
  won: { label: "Won", variant: "default" },
  lost: { label: "Lost", variant: "destructive" },
};

const statusColors: Record<string, string> = {
  new: "bg-blue-100 text-blue-700 border-blue-200",
  contacted: "bg-amber-100 text-amber-700 border-amber-200",
  qualified: "bg-purple-100 text-purple-700 border-purple-200",
  proposal: "bg-orange-100 text-orange-700 border-orange-200",
  won: "bg-green-100 text-green-700 border-green-200",
  lost: "bg-red-100 text-red-700 border-red-200",
};

export function StatusCell({ row }: { row: Lead; value: unknown }) {
  const status = row.status ?? "new";
  const config = statusConfig[status] ?? { label: status, variant: "outline" as const };
  const colorClass = statusColors[status] ?? "";

  return (
    <Badge
      variant={config.variant}
      className={`capitalize text-xs font-medium ${colorClass}`}
    >
      {config.label}
    </Badge>
  );
}
