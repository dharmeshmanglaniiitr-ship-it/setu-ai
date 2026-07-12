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

export interface TraceStep {
  agent: string;
  name: string;
  status: "success" | "error";
  startedAt: number;
  endedAt: number;
  input?: unknown;
  output?: unknown;
  error?: string;
}

export interface ObservedRun {
  publicId: string;
  task: string;
  agent: string;
  channel: string;
  status: "success" | "error";
  startedAt: number;
  endedAt: number;
  input?: unknown;
  output?: unknown;
  error?: string;
  tokens?: number;
  costUsd?: number;
  steps: TraceStep[];
}

export interface AppDependencies {
  audit(query: string, city?: string): Promise<Omit<AuditResult, "auditToken">>;
  saveAudit(result: Omit<AuditResult, "auditToken">, query: string): Promise<string>;
  saveLead(input: z.infer<typeof leadRequest>): Promise<string>;
  recordRun?(run: ObservedRun): Promise<void>;
  botUsername: string;
}

export function createApp(deps: AppDependencies) {
  const app = new Hono();
  app.get("/api/health", (c) => c.json({ ok: true, service: "setu-ai" }));

  app.post("/api/audit", async (c) => {
    const startedAt = Date.now();
    const publicId = `run_${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`;
    const steps: TraceStep[] = [];
    const validationStartedAt = Date.now();
    const parsed = auditRequest.safeParse(await c.req.json().catch(() => null));
    steps.push({ agent: "audit-intake", name: "Validate audit request", status: parsed.success ? "success" : "error", startedAt: validationStartedAt, endedAt: Date.now(), output: { valid: parsed.success } });
    if (!parsed.success) return c.json({ error: "Enter a business name or Google Maps link." }, 400);
    try {
      const auditStartedAt = Date.now();
      const result = await deps.audit(parsed.data.query, parsed.data.city);
      steps.push({ agent: "maps-researcher", name: "Fetch and score public Google profile", status: "success", startedAt: auditStartedAt, endedAt: Date.now(), input: { query: parsed.data.query, city: parsed.data.city }, output: { business: result.biz, category: result.category, score: result.score, findings: result.findings.length } });
      const persistStartedAt = Date.now();
      const auditToken = await deps.saveAudit(result, parsed.data.query);
      steps.push({ agent: "state-manager", name: "Persist audit and business state", status: "success", startedAt: persistStartedAt, endedAt: Date.now(), output: { auditToken } });
      await deps.recordRun?.({ publicId, task: "google-profile-audit", agent: "audit-manager", channel: "web", status: "success", startedAt, endedAt: Date.now(), input: { query: parsed.data.query, city: parsed.data.city }, output: { business: result.biz, score: result.score, auditToken }, steps });
      return c.json({ ...result, auditToken });
    } catch (error) {
      const message = error instanceof Error ? error.message : "unknown";
      steps.push({ agent: "audit-manager", name: "Handle audit failure", status: "error", startedAt: Date.now(), endedAt: Date.now(), error: message });
      await deps.recordRun?.({ publicId, task: "google-profile-audit", agent: "audit-manager", channel: "web", status: "error", startedAt, endedAt: Date.now(), input: { query: parsed.data.query }, error: message, steps });
      console.error("audit_failed", message);
      return c.json({ error: "We couldn't read that listing right now. Please try again." }, 502);
    }
  });

  app.post("/api/leads", async (c) => {
    const startedAt = Date.now();
    const publicId = `run_${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`;
    const parsed = leadRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "Please check your name, phone number and email." }, 400);
    try {
      const leadId = await deps.saveLead(parsed.data);
      await deps.recordRun?.({ publicId, task: "lead-capture", agent: "lead-manager", channel: "web", status: "success", startedAt, endedAt: Date.now(), input: { auditToken: parsed.data.auditToken }, output: { leadId, telegramReady: true }, steps: [
        { agent: "lead-validator", name: "Validate contact details", status: "success", startedAt, endedAt: Date.now(), output: { namePresent: true, phonePresent: true, emailPresent: true } },
        { agent: "state-manager", name: "Persist lead and Telegram session", status: "success", startedAt, endedAt: Date.now(), output: { leadId } },
      ] });
      return c.json({ leadId, telegramUrl: `https://t.me/${deps.botUsername}?start=${leadId}` });
    } catch (error) {
      const message = error instanceof Error ? error.message : "unknown";
      await deps.recordRun?.({ publicId, task: "lead-capture", agent: "lead-manager", channel: "web", status: "error", startedAt, endedAt: Date.now(), error: message, steps: [{ agent: "lead-manager", name: "Capture lead", status: "error", startedAt, endedAt: Date.now(), error: message }] });
      console.error("lead_failed", message);
      return c.json({ error: "We couldn't save your report. Please try again." }, 502);
    }
  });

  return app;
}
