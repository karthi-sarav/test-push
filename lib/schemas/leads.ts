import { z } from "zod";

export const LEAD_STATUSES = ["new", "contacted", "qualified", "proposal", "won", "lost"] as const;
export const LEAD_SOURCES = [
  "website",
  "referral",
  "cold_call",
  "email",
  "social_media",
  "event",
  "other",
] as const;

export const leadSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email").optional().nullable().or(z.literal("")),
  phone: z.string().optional().nullable(),
  company: z.string().optional().nullable(),
  status: z.enum(LEAD_STATUSES).default("new"),
  source: z.enum(LEAD_SOURCES).optional().nullable(),
  assigned_to: z.string().optional().nullable(),
  deal_value: z
    .union([z.number().nonnegative(), z.string().transform((v) => (v === "" ? null : Number(v)))])
    .optional()
    .nullable(),
  notes: z.string().optional().nullable(),
});

export type LeadFormValues = z.infer<typeof leadSchema>;
