import { describe, expect, it } from "vitest";
import { AUDIT_FACTORS, computeAuditScore, rankIssues } from "./audit";

describe("audit rubric", () => {
  it("contains ten unique factors whose weights total 100", () => {
    expect(AUDIT_FACTORS).toHaveLength(10);
    expect(new Set(AUDIT_FACTORS.map((factor) => factor.key)).size).toBe(10);
    expect(AUDIT_FACTORS.reduce((sum, factor) => sum + factor.weight, 0)).toBe(100);
  });

  it("computes deterministic weighted scores", () => {
    const findings = AUDIT_FACTORS.map((factor, index) => ({
      factor: factor.key,
      label: factor.label,
      weight: factor.weight,
      status: index === 0 ? "bad" as const : index === 1 ? "warn" as const : "ok" as const,
      finding: "Public signal checked.",
      fix: "Improve this signal.",
      impact: "+ trust",
    }));
    expect(computeAuditScore(findings)).toBe(86);
  });

  it("ranks bad, high-weight issues first", () => {
    const findings = AUDIT_FACTORS.map((factor) => ({
      factor: factor.key,
      label: factor.label,
      weight: factor.weight,
      status: factor.key === "photos" ? "bad" as const : factor.key === "description" ? "warn" as const : "ok" as const,
      finding: "Finding",
      fix: "Fix",
      impact: "+ trust",
    }));
    expect(rankIssues(findings, 2).map((finding) => finding.factor)).toEqual(["photos", "description"]);
  });
});
