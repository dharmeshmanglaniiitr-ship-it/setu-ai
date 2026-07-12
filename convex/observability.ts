import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const step = v.object({
  agent: v.string(),
  name: v.string(),
  status: v.string(),
  startedAt: v.number(),
  endedAt: v.number(),
  input: v.optional(v.any()),
  output: v.optional(v.any()),
  error: v.optional(v.string()),
});

export const recordRun = mutation({
  args: {
    publicId: v.string(), task: v.string(), agent: v.string(), channel: v.string(), status: v.string(),
    startedAt: v.number(), endedAt: v.number(), input: v.optional(v.any()), output: v.optional(v.any()),
    error: v.optional(v.string()), steps: v.array(step), tokens: v.optional(v.number()), costUsd: v.optional(v.number()),
  },
  handler: async (ctx, args) => ctx.db.insert("runs", args),
});

export const listRuns = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const rows = await ctx.db.query("runs").withIndex("by_started_at").order("desc").take(Math.min(args.limit || 100, 200));
    return rows.map(row => ({
      publicId: row.publicId || String(row._id), task: row.task || "legacy-run", agent: row.agent,
      channel: row.channel || "unknown", status: row.status || "unknown", startedAt: row.startedAt,
      endedAt: row.endedAt || row.startedAt, durationMs: (row.endedAt || row.startedAt) - row.startedAt,
      input: row.input, output: row.output, error: row.error, steps: row.steps || [], tokens: row.tokens, costUsd: row.costUsd,
    }));
  },
});

export const getRun = query({
  args: { publicId: v.string() },
  handler: async (ctx, args) => ctx.db.query("runs").withIndex("by_public_id", q => q.eq("publicId", args.publicId)).unique(),
});
