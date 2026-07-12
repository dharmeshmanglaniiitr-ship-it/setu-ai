import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const finding = v.object({
  factor: v.string(), label: v.string(), weight: v.number(),
  status: v.union(v.literal("ok"), v.literal("warn"), v.literal("bad")),
  finding: v.string(), fix: v.string(), impact: v.string(),
});

function publicId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "").slice(0, 24)}`;
}

export const saveAudit = mutation({
  args: {
    query: v.string(), biz: v.string(), category: v.string(), score: v.number(),
    findings: v.array(finding), sourceSnapshot: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const businessPublicId = publicId("biz");
    const businessId = await ctx.db.insert("businesses", {
      publicId: businessPublicId, name: args.biz,
      mapsUrl: args.query.startsWith("http") ? args.query : undefined,
      category: args.category, createdAt: now,
    });
    const auditPublicId = publicId("audit");
    await ctx.db.insert("audits", {
      publicId: auditPublicId, businessId, score: args.score,
      findings: args.findings, source: "apify", sourceSnapshot: args.sourceSnapshot,
      createdAt: now,
    });
    return auditPublicId;
  },
});

export const saveLead = mutation({
  args: { auditPublicId: v.string(), name: v.string(), phone: v.string(), email: v.string() },
  handler: async (ctx, args) => {
    const audit = await ctx.db.query("audits").withIndex("by_public_id", q => q.eq("publicId", args.auditPublicId)).unique();
    if (!audit) throw new Error("Audit not found");
    const leadPublicId = publicId("lead");
    const leadId = await ctx.db.insert("leads", {
      publicId: leadPublicId, businessId: audit.businessId, auditId: audit._id,
      name: args.name, phone: args.phone, email: args.email, score: audit.score,
      channel: "telegram", createdAt: Date.now(),
    });
    await ctx.db.insert("telegram", { leadId, state: "report", updatedAt: Date.now() });
    return leadPublicId;
  },
});

export const getLeadReport = query({
  args: { leadPublicId: v.string() },
  handler: async (ctx, args) => {
    const lead = await ctx.db.query("leads").withIndex("by_public_id", q => q.eq("publicId", args.leadPublicId)).unique();
    if (!lead) return null;
    const [business, audit, telegram] = await Promise.all([
      ctx.db.get(lead.businessId), ctx.db.get(lead.auditId),
      ctx.db.query("telegram").withIndex("by_lead", q => q.eq("leadId", lead._id)).unique(),
    ]);
    return { lead, business, audit, telegram };
  },
});

export const bindTelegram = mutation({
  args: { leadPublicId: v.string(), tgUserId: v.string(), chatId: v.string() },
  handler: async (ctx, args) => {
    const lead = await ctx.db.query("leads").withIndex("by_public_id", q => q.eq("publicId", args.leadPublicId)).unique();
    if (!lead) throw new Error("Lead not found");
    const session = await ctx.db.query("telegram").withIndex("by_lead", q => q.eq("leadId", lead._id)).unique();
    if (!session) throw new Error("Telegram session not found");
    if (session.tgUserId && session.tgUserId !== args.tgUserId) throw new Error("Lead already claimed");
    await ctx.db.patch(session._id, { tgUserId: args.tgUserId, chatId: args.chatId, state: "selling", updatedAt: Date.now() });
    return true;
  },
});

export const recordPayment = mutation({
  args: { leadPublicId: v.string(), dodoRef: v.string(), providerEventId: v.string(), status: v.string() },
  handler: async (ctx, args) => {
    const duplicate = await ctx.db.query("payments").withIndex("by_event", q => q.eq("providerEventId", args.providerEventId)).unique();
    if (duplicate) return { duplicate: true };
    const lead = await ctx.db.query("leads").withIndex("by_public_id", q => q.eq("publicId", args.leadPublicId)).unique();
    if (!lead) throw new Error("Lead not found");
    const now = Date.now();
    await ctx.db.insert("payments", { leadId: lead._id, dodoRef: args.dodoRef, providerEventId: args.providerEventId, status: args.status, plan: "999-mo-1free", createdAt: now, updatedAt: now });
    if (args.status === "paid") {
      const session = await ctx.db.query("telegram").withIndex("by_lead", q => q.eq("leadId", lead._id)).unique();
      if (session) await ctx.db.patch(session._id, { state: "onboarding", updatedAt: now });
    }
    return { duplicate: false };
  },
});
