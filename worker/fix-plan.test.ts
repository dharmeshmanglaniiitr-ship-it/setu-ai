import { describe, expect, it, vi } from "vitest";
import { buildManagerPlan, runFixCrew, type FixReport } from "./fix-plan";

const report: FixReport = {
  business: { name: "Peacock Salon", category: "Beauty salon", city: "Mumbai" },
  audit: {
    score: 48,
    findings: [
      { factor: "posts", label: "Google Posts", weight: 12, status: "bad", finding: "No recent post was visible.", fix: "Publish one useful update every week.", impact: "More discovery" },
      { factor: "photos", label: "Photos", weight: 10, status: "warn", finding: "Only 5 public photos were visible.", fix: "Add 15 varied photos.", impact: "More trust" },
      { factor: "reviews", label: "Reviews", weight: 14, status: "warn", finding: "Review count is below the category benchmark.", fix: "Ask real customers for honest reviews.", impact: "More trust" },
      { factor: "hours", label: "Opening hours", weight: 7, status: "ok", finding: "Hours are complete.", fix: "Keep hours current.", impact: "Fewer missed visits" },
    ],
  },
};

describe("Fix my listing agent crew", () => {
  it("turns every fixable gap into a prioritized specialist task", () => {
    const plan = buildManagerPlan(report);
    expect(plan.map(task => task.factor)).toEqual(["posts", "reviews", "photos"]);
    expect(plan.map(task => task.specialist)).toEqual(["post_writing", "review_generation", "owner_prompt"]);
    expect(plan.every(task => task.approvalRequired)).toBe(true);
    expect(plan.some(task => task.factor === "hours")).toBe(false);
  });

  it("runs each assigned specialist and returns approval-gated solutions", async () => {
    const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const request = JSON.parse(String(init?.body));
      const system = request.messages[0].content as string;
      const specialist = ["post_writing", "review_generation", "owner_prompt"].find(name => system.includes(name));
      const tasks = JSON.parse(request.messages[1].content).tasks;
      return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ solutions: tasks.map((task: any) => ({ factor: task.factor, title: `Fix ${task.label}`, action: task.recommendedFix, readyToUse: specialist === "post_writing" ? "A fresh weekly update for Peacock Salon." : "", ownerInput: specialist === "owner_prompt" ? "Upload recent team and service photos." : "", notes: "Prepared from the public report." })) }) } }] }), { status: 200, headers: { "content-type": "application/json" } });
    });

    const result = await runFixCrew(fetcher as typeof fetch, "test-key", report);
    expect(result.plan).toHaveLength(3);
    expect(result.solutions).toHaveLength(3);
    expect(result.solutions.every(solution => solution.approval.status === "pending")).toBe(true);
    expect(result.solutions.find(solution => solution.factor === "posts")?.readyToUse).toContain("Peacock Salon");
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it("never presents placeholder words as a ready-to-use solution", async () => {
    const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const request = JSON.parse(String(init?.body));
      const tasks = JSON.parse(request.messages[1].content).tasks;
      return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ solutions: tasks.map((task: any) => ({ factor: task.factor, title: `Improve ${task.label}`, action: task.recommendedFix, readyToUse: "draft", ownerInput: "", notes: "" })) }) } }] }), { status: 200, headers: { "content-type": "application/json" } });
    });
    const result = await runFixCrew(fetcher as typeof fetch, "test-key", report);
    expect(result.solutions.every(solution => solution.readyToUse !== "draft" && solution.readyToUse !== "copy")).toBe(true);
  });
});
