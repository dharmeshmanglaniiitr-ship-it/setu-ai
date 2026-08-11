import { z } from "zod";

export const AUDIT_FACTORS = [
  { key: "category", label: "Primary category", weight: 10 },
  { key: "description", label: "Business description", weight: 8 },
  { key: "photos", label: "Photos", weight: 14 },
  { key: "posts", label: "Google Posts", weight: 12 },
  { key: "reviews", label: "Reviews", weight: 10 },
  { key: "responses", label: "Review responses", weight: 12 },
  { key: "hours", label: "Business hours", weight: 8 },
  { key: "services", label: "Services & menu", weight: 8 },
  { key: "qa", label: "Questions & answers", weight: 10 },
  { key: "nap", label: "Name, address, phone & website", weight: 8 },
] as const;

export const AuditStatusSchema = z.enum(["ok", "warn", "bad"]);
export type AuditStatus = z.infer<typeof AuditStatusSchema>;

export const FindingSchema = z.object({
  factor: z.string(),
  label: z.string(),
  weight: z.number(),
  status: AuditStatusSchema,
  finding: z.string().min(1),
  fix: z.string().min(1),
  impact: z.string().min(1),
});
export type Finding = z.infer<typeof FindingSchema>;

export const AuditResultSchema = z.object({
  auditToken: z.string().optional(),
  score: z.number().int().min(0).max(100),
  biz: z.string(),
  category: z.string(),
  source: z.literal("apify"),
  findings: z.array(FindingSchema).length(10),
  placeId: z.string().optional(),
});
export type AuditResult = z.infer<typeof AuditResultSchema>;

const multipliers: Record<AuditStatus, number> = { ok: 1, warn: 0.5, bad: 0 };

export function computeAuditScore(findings: Finding[]): number {
  return Math.round(findings.reduce((sum, finding) => sum + finding.weight * multipliers[finding.status], 0));
}

export function rankIssues(findings: Finding[], limit = 3): Finding[] {
  const severity: Record<AuditStatus, number> = { bad: 2, warn: 1, ok: 0 };
  return [...findings]
    .filter((finding) => finding.status !== "ok")
    .sort((a, b) => severity[b.status] - severity[a.status] || b.weight - a.weight)
    .slice(0, limit);
}
