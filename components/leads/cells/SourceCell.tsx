"use client";

import type { Lead } from "@/pages/api/leads/index";

const sourceLabels: Record<string, string> = {
  website: "Website",
  referral: "Referral",
  cold_call: "Cold Call",
  email: "Email",
  social_media: "Social Media",
  event: "Event",
  other: "Other",
};

export function SourceCell({ row }: { row: Lead; value: unknown }) {
  const source = row.source;
  if (!source) return <span className="text-muted-foreground text-xs">—</span>;
  return <span className="text-sm">{sourceLabels[source] ?? source}</span>;
}
