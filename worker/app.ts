import { Hono } from "hono";
import { z } from "zod";
import type { AuditResult } from "../src/lib/audit";

const auditRequest = z.object({ query: z.string().trim().min(2).max(1000), city: z.string().trim().max(100).optional() });
const leadRequest = z.object({
  auditToken: z.string().min(8).max(100),
  name: z.string().trim().min(2).max(100),
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
  email: z.string().email().max(200),
});

export interface AppDependencies {
  audit(query: string, city?: string): Promise<Omit<AuditResult, "auditToken">>;
  saveAudit(result: Omit<AuditResult, "auditToken">, query: string): Promise<string>;
  saveLead(input: z.infer<typeof leadRequest>): Promise<string>;
  botUsername: string;
}

export function createApp(deps: AppDependencies) {
  const app = new Hono();
  app.get("/api/health", (c) => c.json({ ok: true, service: "setu-ai" }));

  app.post("/api/audit", async (c) => {
    const parsed = auditRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "Enter a business name or Google Maps link." }, 400);
    try {
      const result = await deps.audit(parsed.data.query, parsed.data.city);
      const auditToken = await deps.saveAudit(result, parsed.data.query);
      return c.json({ ...result, auditToken });
    } catch (error) {
      console.error("audit_failed", error instanceof Error ? error.message : "unknown");
      return c.json({ error: "We couldn't read that listing right now. Please try again." }, 502);
    }
  });

  app.post("/api/leads", async (c) => {
    const parsed = leadRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "Please check your name, phone number and email." }, 400);
    try {
      const leadId = await deps.saveLead(parsed.data);
      return c.json({ leadId, telegramUrl: `https://t.me/${deps.botUsername}?start=${leadId}` });
    } catch (error) {
      console.error("lead_failed", error instanceof Error ? error.message : "unknown");
      return c.json({ error: "We couldn't save your report. Please try again." }, 502);
    }
  });

  return app;
}
