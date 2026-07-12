import { ConvexHttpClient } from "convex/browser";
import { Webhook } from "standardwebhooks";
import { api } from "../convex/_generated/api";
import { createApp } from "./app";
import { fetchApifyPlace, scorePublicProfile } from "./audit-service";
import { createCheckout } from "./dodo";

interface Env {
  APIFY_API_TOKEN: string;
  CONVEX_URL: string;
  DODO_PAYMENTS_API_KEY: string;
  DODO_PAYMENTS_WEBHOOK_KEY: string;
  DODO_PRODUCT_ID: string;
  DODO_MODE?: "test" | "live";
  TELEGRAM_BOT_USERNAME?: string;
  SETU_INTERNAL_API_TOKEN: string;
  HERMES_WEBHOOK_URL?: string;
  HERMES_WEBHOOK_SECRET?: string;
}

function bearer(request: Request) {
  return request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
}

export default {
  async fetch(request: Request, env: Env, execution: ExecutionContext): Promise<Response> {
    const convex = new ConvexHttpClient(env.CONVEX_URL);
    const app = createApp({
      botUsername: env.TELEGRAM_BOT_USERNAME || "firstdsmbot",
      audit: async (query, city) => {
        if (!env.APIFY_API_TOKEN) throw new Error("APIFY_API_TOKEN is not configured");
        const place = await fetchApifyPlace(env.APIFY_API_TOKEN, query, city);
        return scorePublicProfile(place);
      },
      saveAudit: async (result, query) => convex.mutation(api.setu.saveAudit, {
        query, biz: result.biz, category: result.category, score: result.score, findings: result.findings,
      }),
      saveLead: async (input) => convex.mutation(api.setu.saveLead, {
        auditPublicId: input.auditToken, name: input.name, phone: input.phone, email: input.email,
      }),
    });

    app.get("/api/internal/leads/:leadId/report", async (c) => {
      if (!env.SETU_INTERNAL_API_TOKEN || bearer(c.req.raw) !== env.SETU_INTERNAL_API_TOKEN) return c.json({ error: "Unauthorized" }, 401);
      const report = await convex.query(api.setu.getLeadReport, { leadPublicId: c.req.param("leadId") });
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
      const report = await convex.query(api.setu.getLeadReport, { leadPublicId: c.req.param("leadId") });
      if (!report?.lead) return c.json({ error: "Not found" }, 404);
      const checkout = await createCheckout(fetch, env.DODO_PAYMENTS_API_KEY, env.DODO_MODE || "test", {
        productId: env.DODO_PRODUCT_ID, leadId: c.req.param("leadId"), name: report.lead.name,
        email: report.lead.email, phone: report.lead.phone, origin: new URL(c.req.url).origin,
      });
      return c.json(checkout);
    });

    app.post("/api/webhooks/dodo", async (c) => {
      if (!env.DODO_PAYMENTS_WEBHOOK_KEY) return c.json({ error: "Webhook not configured" }, 503);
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
        return c.json({ received: true });
      } catch {
        return c.json({ error: "Invalid signature" }, 401);
      }
    });

    return app.fetch(request, env, execution);
  },
};
