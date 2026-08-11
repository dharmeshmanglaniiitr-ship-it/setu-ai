import { ConvexHttpClient } from "convex/browser";
import { Webhook } from "standardwebhooks";
import { api } from "../convex/_generated/api";
import { createApp, type ObservedRun, type TraceStep } from "./app";
import { fetchApifyPlace, hasPlaceGaps, mergePlaceSources, scorePublicProfile } from "./audit-service";
import { resolveGooglePlace } from "./places-service";
import { createCheckout } from "./dodo";
import { askReportAssistant, type ChatTurn } from "./report-chat";
import { runFixCrew } from "./fix-plan";

interface Env {
  APIFY_API_TOKEN: string;
  GOOGLE_PLACES_API_KEY?: string;
  CONVEX_URL: string;
  DODO_PAYMENTS_API_KEY: string;
  DODO_PAYMENTS_WEBHOOK_KEY: string;
  DODO_PRODUCT_ID: string;
  DODO_MODE?: "test" | "live";
  TELEGRAM_BOT_USERNAME?: string;
  SETU_INTERNAL_API_TOKEN: string;
  HERMES_WEBHOOK_URL?: string;
  HERMES_WEBHOOK_SECRET?: string;
  OPENAI_API_KEY?: string;
  OPENAI_CHAT_MODEL?: string;
}

function bearer(request: Request) {
  return request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
}

export default {
  async fetch(request: Request, env: Env, execution: ExecutionContext): Promise<Response> {
    const convex = new ConvexHttpClient(env.CONVEX_URL);
    const recordRun = async (run: ObservedRun) => {
      await convex.mutation(api.observability.recordRun, run);
    };
    const app = createApp({
      botUsername: env.TELEGRAM_BOT_USERNAME || "firstdsmbot",
      audit: async (query, city) => {
        if (!env.APIFY_API_TOKEN) throw new Error("APIFY_API_TOKEN is not configured");
        const place = await fetchApifyPlace(env.APIFY_API_TOKEN, query, city);
        let merged = place;
        if (env.GOOGLE_PLACES_API_KEY && hasPlaceGaps(place)) {
          try {
            const textQuery = city ? `${String(place.title || "")}, ${city}` : String(place.title || "");
            const match = await resolveGooglePlace(fetch, env.GOOGLE_PLACES_API_KEY, textQuery);
            merged = mergePlaceSources(place, match);
          } catch (error) {
            console.error("places_api_enrichment_failed", error instanceof Error ? error.message : "unknown");
          }
        }
        return scorePublicProfile(merged);
      },
      saveAudit: async (result, query) => convex.mutation(api.setu.saveAudit, {
        query, biz: result.biz, category: result.category, score: result.score, findings: result.findings, placeId: result.placeId,
      }),
      saveLead: async (input) => convex.mutation(api.setu.saveLead, {
        auditPublicId: input.auditToken, name: input.name, phone: input.phone, email: input.email,
      }),
      recordRun,
    });

    app.get("/api/observability/runs", async (c) => {
      const runs = await convex.query(api.observability.listRuns, { limit: Number(c.req.query("limit") || 100) });
      return c.json({ runs });
    });

    app.post("/api/fix-plan", async (c) => {
      if (!env.OPENAI_API_KEY) return c.json({ error: "Listing improvement crew is not configured" }, 503);
      const startedAt = Date.now();
      const body = await c.req.json<{ leadId?: string }>().catch(() => ({}) as { leadId?: string });
      const leadId = String(body.leadId || "").trim();
      if (!/^lead_[a-zA-Z0-9]+$/.test(leadId)) return c.json({ error: "A valid report is required." }, 400);
      const existing = await convex.query(api.setu.getFixPlan, { leadPublicId: leadId });
      if (existing?.tasks?.length) return c.json({
        plan: existing.tasks.map(task => task.input), solutions: existing.tasks.map(task => ({ ...task.output, approval: task.approval })),
        approvalRequired: true, reused: true,
      });
      const report = await convex.query(api.setu.getLeadReport, { leadPublicId: leadId });
      if (!report?.business || !report.audit) return c.json({ error: "Report not found" }, 404);
      try {
        const managerStartedAt = Date.now();
        const result = await runFixCrew(fetch, env.OPENAI_API_KEY, report, env.OPENAI_CHAT_MODEL || "gpt-4.1-mini");
        const specialistsEndedAt = Date.now();
        const saved = await convex.mutation(api.setu.saveFixPlan, { leadPublicId: leadId, plan: result.plan, solutions: result.solutions });
        const endedAt = Date.now();
        const steps: TraceStep[] = [
          { agent: "gmb-ops-manager", name: "Prioritize fixable audit gaps", status: "success", startedAt: managerStartedAt, endedAt: specialistsEndedAt, input: { score: report.audit.score, findings: report.audit.findings.length }, output: { tasks: result.plan.length, specialists: result.specialists } },
          ...result.specialists.map(specialist => ({ agent: specialist, name: `Prepare ${specialist.replaceAll("_", " ")} improvements`, status: "success" as const, startedAt: managerStartedAt, endedAt: specialistsEndedAt, input: { assigned: result.plan.filter(task => task.specialist === specialist).map(task => task.factor) }, output: { prepared: result.solutions.filter(solution => solution.specialist === specialist).length, approvalRequired: true } })),
          { agent: "state-manager", name: "Persist tasks, memory, and approval state", status: "success", startedAt: specialistsEndedAt, endedAt, output: { tasks: saved.tasks.length, memoryLayers: ["task", "history", "policy"], approval: "pending" } },
        ];
        execution.waitUntil(recordRun({ publicId: `run_${crypto.randomUUID().replaceAll("-", "").slice(0,20)}`, task: "fix-my-listing", agent: "gmb-ops-manager", channel: "web", status: "success", tokens: result.tokens, startedAt, endedAt, input: { leadId, score: report.audit.score }, output: { tasks: result.plan.length, specialists: result.specialists, approvalRequired: true }, steps }));
        return c.json({ ...result, approvalRequired: true, reused: false });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Listing improvement crew failed";
        execution.waitUntil(recordRun({ publicId: `run_${crypto.randomUUID().replaceAll("-", "").slice(0,20)}`, task: "fix-my-listing", agent: "gmb-ops-manager", channel: "web", status: "error", startedAt, endedAt: Date.now(), input: { leadId }, error: message, steps: [{ agent: "gmb-ops-manager", name: "Prepare listing improvement plan", status: "error", startedAt, endedAt: Date.now(), error: message }] }));
        return c.json({ error: "Setu could not prepare the improvements right now. Please try again." }, 502);
      }
    });

    app.post("/api/fix-plan/approval", async (c) => {
      const startedAt = Date.now();
      const body = await c.req.json<{ leadId?: string; factor?: string; status?: string }>().catch(() => ({}) as { leadId?: string; factor?: string; status?: string });
      const leadId = String(body.leadId || "").trim();
      const factor = String(body.factor || "").trim();
      const status = body.status === "approved" ? "approved" : body.status === "rejected" ? "rejected" : null;
      if (!/^lead_[a-zA-Z0-9]+$/.test(leadId) || !/^[a-zA-Z0-9_-]+$/.test(factor) || !status) return c.json({ error: "Invalid approval request" }, 400);
      try {
        const result = await convex.mutation(api.setu.setTaskApproval, { leadPublicId: leadId, factor, status });
        const endedAt = Date.now();
        execution.waitUntil(recordRun({ publicId: `run_${crypto.randomUUID().replaceAll("-", "").slice(0,20)}`, task: "listing-fix-approval", agent: "approval-manager", channel: "web", status: "success", startedAt, endedAt, input: { leadId, factor, requestedStatus: status }, output: { factor, status }, steps: [{ agent: "approval-manager", name: "Record owner decision", status: "success", startedAt, endedAt, input: { factor, requestedStatus: status }, output: { status } }] }));
        return c.json(result);
      } catch (error) {
        return c.json({ error: error instanceof Error ? error.message : "Approval could not be saved" }, 404);
      }
    });

    app.post("/api/report-chat", async (c) => {
      if (!env.OPENAI_API_KEY) return c.json({ error: "Report assistant is not configured" }, 503);
      const startedAt = Date.now();
      const body = await c.req.json<{ leadId?: string; question?: string; history?: ChatTurn[] }>().catch(() => ({}) as { leadId?: string; question?: string; history?: ChatTurn[] });
      const leadId = String(body.leadId || "").trim();
      const question = String(body.question || "").trim();
      if (!/^lead_[a-zA-Z0-9]+$/.test(leadId) || question.length < 2 || question.length > 1200) return c.json({ error: "Ask a short question about this report." }, 400);
      const report = await convex.query(api.setu.getLeadReport, { leadPublicId: leadId });
      if (!report) return c.json({ error: "Report not found" }, 404);
      try {
        const answer = await askReportAssistant(fetch, env.OPENAI_API_KEY, report, Array.isArray(body.history) ? body.history : [], question, env.OPENAI_CHAT_MODEL || "gpt-4.1-mini");
        execution.waitUntil(recordRun({ publicId: `run_${crypto.randomUUID().replaceAll("-", "").slice(0,20)}`, task: "report-conversation", agent: "growth-adviser", channel: "web", status: "success", startedAt, endedAt: Date.now(), input: { leadId, questionLength: question.length }, output: { answerLength: answer.length }, steps: [
          { agent: "report-context", name: "Load and ground the selected report", status: "success", startedAt, endedAt: Date.now(), input: { leadId }, output: { business: report.business?.name, score: report.audit?.score } },
          { agent: "growth-adviser", name: "Answer the owner's report question", status: "success", startedAt, endedAt: Date.now(), output: { answerLength: answer.length } },
        ] }));
        return c.json({ answer });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Report assistant failed";
        execution.waitUntil(recordRun({ publicId: `run_${crypto.randomUUID().replaceAll("-", "").slice(0,20)}`, task: "report-conversation", agent: "growth-adviser", channel: "web", status: "error", startedAt, endedAt: Date.now(), input: { leadId, questionLength: question.length }, error: message, steps: [{ agent: "growth-adviser", name: "Answer the owner's report question", status: "error", startedAt, endedAt: Date.now(), error: message }] }));
        return c.json({ error: "The report assistant is unavailable right now. Please try again." }, 502);
      }
    });

    app.get("/api/internal/leads/:leadId/report", async (c) => {
      if (!env.SETU_INTERNAL_API_TOKEN || bearer(c.req.raw) !== env.SETU_INTERNAL_API_TOKEN) return c.json({ error: "Unauthorized" }, 401);
      const startedAt = Date.now(); const leadId = c.req.param("leadId");
      const report = await convex.query(api.setu.getLeadReport, { leadPublicId: leadId });
      await recordRun({ publicId: `run_${crypto.randomUUID().replaceAll("-", "").slice(0,20)}`, task: "telegram-report-retrieval", agent: "telegram-manager", channel: "telegram", status: report ? "success" : "error", startedAt, endedAt: Date.now(), input: { leadId }, output: { found: !!report, business: report?.business?.name, score: report?.audit?.score }, steps: [
        { agent: "identity-resolver", name: "Resolve public lead", status: report ? "success" : "error", startedAt, endedAt: Date.now(), input: { leadId }, output: { found: !!report } },
        { agent: "report-specialist", name: "Assemble Telegram audit context", status: report ? "success" : "error", startedAt, endedAt: Date.now(), output: { business: report?.business?.name, findings: report?.audit?.findings?.length || 0 } },
      ] });
      return report ? c.json(report) : c.json({ error: "Not found" }, 404);
    });

    app.post("/api/internal/leads/:leadId/telegram", async (c) => {
      if (!env.SETU_INTERNAL_API_TOKEN || bearer(c.req.raw) !== env.SETU_INTERNAL_API_TOKEN) return c.json({ error: "Unauthorized" }, 401);
      const body = await c.req.json<{ tgUserId: string; chatId: string }>();
      await convex.mutation(api.setu.bindTelegram, { leadPublicId: c.req.param("leadId"), ...body });
      return c.json({ ok: true });
    });

    app.post("/api/internal/leads/:leadId/checkout", async (c) => {
      if (!env.SETU_INTERNAL_API_TOKEN || bearer(c.req.raw) !== env.SETU_INTERNAL_API_TOKEN) return c.json({ error: "Unauthorized" }, 401);
      if (!env.DODO_PRODUCT_ID || !env.DODO_PAYMENTS_API_KEY) return c.json({ error: "Payments are not configured" }, 503);
      const startedAt = Date.now(); const leadId = c.req.param("leadId");
      const lookupStartedAt = Date.now();
      const report = await convex.query(api.setu.getLeadReport, { leadPublicId: leadId });
      if (!report?.lead) return c.json({ error: "Not found" }, 404);
      const checkoutStartedAt = Date.now();
      const checkout = await createCheckout(fetch, env.DODO_PAYMENTS_API_KEY, env.DODO_MODE || "test", {
        productId: env.DODO_PRODUCT_ID, leadId, name: report.lead.name,
        email: report.lead.email, phone: report.lead.phone, origin: new URL(c.req.url).origin,
      });
      await recordRun({ publicId: `run_${crypto.randomUUID().replaceAll("-", "").slice(0,20)}`, task: "create-subscription-checkout", agent: "payment-manager", channel: "telegram", status: "success", startedAt, endedAt: Date.now(), input: { leadId, plan: "999-mo-1free" }, output: { sessionId: checkout.sessionId, checkoutCreated: true }, steps: [
        { agent: "identity-resolver", name: "Load lead and audit context", status: "success", startedAt: lookupStartedAt, endedAt: checkoutStartedAt, input: { leadId }, output: { found: true } },
        { agent: "payment-specialist", name: "Create Dodo 30-day trial checkout", status: "success", startedAt: checkoutStartedAt, endedAt: Date.now(), input: { plan: "999-mo-1free", mode: env.DODO_MODE || "test" }, output: { sessionId: checkout.sessionId } },
      ] });
      return c.json(checkout);
    });

    app.post("/api/webhooks/dodo", async (c) => {
      if (!env.DODO_PAYMENTS_WEBHOOK_KEY) return c.json({ error: "Webhook not configured" }, 503);
      const startedAt = Date.now();
      const raw = await c.req.text();
      const headers = {
        "webhook-id": c.req.header("webhook-id") || "",
        "webhook-timestamp": c.req.header("webhook-timestamp") || "",
        "webhook-signature": c.req.header("webhook-signature") || "",
      };
      try {
        const event = await new Webhook(env.DODO_PAYMENTS_WEBHOOK_KEY).verify(raw, headers) as any;
        const eventType = String(event.type || "");
        const leadId = event.data?.metadata?.lead_id || event.data?.subscription?.metadata?.lead_id || event.metadata?.lead_id;
        if (leadId && ["subscription.active", "subscription.renewed", "payment.succeeded"].includes(eventType)) {
          const status = eventType === "subscription.active" ? "paid" : "paid";
          const result = await convex.mutation(api.setu.recordPayment, {
            leadPublicId: leadId, dodoRef: String(event.data?.subscription_id || event.data?.payment_id || event.data?.id || "unknown"),
            providerEventId: headers["webhook-id"], status,
          });
          if (!result.duplicate && env.HERMES_WEBHOOK_URL) {
            execution.waitUntil(fetch(env.HERMES_WEBHOOK_URL, {
              method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${env.HERMES_WEBHOOK_SECRET || ""}` },
              body: JSON.stringify({ event: "setu.payment.active", leadId, providerEventId: headers["webhook-id"] }),
            }));
          }
        }
        await recordRun({ publicId: `run_${crypto.randomUUID().replaceAll("-", "").slice(0,20)}`, task: "payment-webhook", agent: "payment-manager", channel: "webhook", status: "success", startedAt, endedAt: Date.now(), input: { eventType, providerEventId: headers["webhook-id"] }, output: { leadResolved: !!leadId, processed: ["subscription.active", "subscription.renewed", "payment.succeeded"].includes(eventType) }, steps: [
          { agent: "webhook-verifier", name: "Verify Dodo Standard Webhook signature", status: "success", startedAt, endedAt: Date.now(), output: { eventType, verified: true } },
          { agent: "payment-specialist", name: "Reconcile payment lifecycle event", status: "success", startedAt, endedAt: Date.now(), input: { eventType }, output: { leadResolved: !!leadId } },
        ] });
        return c.json({ received: true });
      } catch {
        execution.waitUntil(recordRun({ publicId: `run_${crypto.randomUUID().replaceAll("-", "").slice(0,20)}`, task: "payment-webhook", agent: "payment-manager", channel: "webhook", status: "error", startedAt, endedAt: Date.now(), input: { providerEventId: headers["webhook-id"] }, error: "Invalid webhook signature", steps: [{ agent: "webhook-verifier", name: "Verify Dodo Standard Webhook signature", status: "error", startedAt, endedAt: Date.now(), error: "Invalid webhook signature" }] }));
        return c.json({ error: "Invalid signature" }, 401);
      }
    });

    return app.fetch(request, env, execution);
  },
};
