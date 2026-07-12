import { describe, expect, it } from "vitest";
import { createApp, type AppDependencies } from "./app";
import { AUDIT_FACTORS } from "../src/lib/audit";

const findings = AUDIT_FACTORS.map((factor) => ({
  factor: factor.key,
  label: factor.label,
  weight: factor.weight,
  status: factor.key === "photos" ? "bad" as const : "ok" as const,
  finding: factor.key === "photos" ? "Only four public photos were found." : "This public signal looks complete.",
  fix: factor.key === "photos" ? "Add fresh photos every week." : "Keep this information current.",
  impact: "+ trust",
}));

function deps(overrides: Partial<AppDependencies> = {}): AppDependencies {
  return {
    audit: async () => ({ score: 86, biz: "Peacock Salon", category: "Beauty salon", source: "apify" as const, findings }),
    saveAudit: async () => "audit_public_123",
    saveLead: async () => "lead_public_123",
    botUsername: "firstdsmbot",
    ...overrides,
  };
}

describe("Setu API", () => {
  it("returns health", async () => {
    const response = await createApp(deps()).request("/api/health");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, service: "setu-ai" });
  });

  it("runs and persists an audit", async () => {
    const response = await createApp(deps()).request("/api/audit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: "https://maps.google.com/example" }),
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ auditToken: "audit_public_123", score: 86, biz: "Peacock Salon" });
  });

  it("rejects an empty audit query", async () => {
    const response = await createApp(deps()).request("/api/audit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: "" }),
    });
    expect(response.status).toBe(400);
  });

  it("captures a lead and returns the exact Telegram handoff", async () => {
    const response = await createApp(deps()).request("/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ auditToken: "audit_public_123", name: "Asha Shah", phone: "+919876543210", email: "asha@example.com" }),
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      leadId: "lead_public_123",
      telegramUrl: "https://t.me/firstdsmbot?start=lead_public_123",
    });
  });

  it("records an ordered multi-agent trace for an audit", async () => {
    const observed: any[] = [];
    const response = await createApp(deps({ recordRun: async run => { observed.push(run); } })).request("/api/audit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: "Peacock Salon Mumbai" }),
    });
    expect(response.status).toBe(200);
    expect(observed).toHaveLength(1);
    expect(observed[0]).toMatchObject({ task: "google-profile-audit", status: "success" });
    expect(observed[0].steps.map((step: any) => step.agent)).toEqual(["audit-intake", "maps-researcher", "state-manager"]);
    expect(observed[0].steps.every((step: any) => step.endedAt >= step.startedAt)).toBe(true);
  });
});
