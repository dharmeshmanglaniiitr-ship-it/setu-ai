import { describe, expect, it, vi } from "vitest";
import { askReportAssistant, buildReportChatMessages } from "./report-chat";

const report = {
  business: { name: "Peacock Salon", category: "Beauty salon" },
  audit: {
    score: 48,
    findings: [
      { label: "Photos", status: "bad", finding: "2 public photos were found.", fix: "Add 15 varied photos.", impact: "+ trust" },
      { label: "Reviews", status: "ok", finding: "Strong review rating.", fix: "Keep asking honestly.", impact: "+ trust" },
    ],
  },
};

describe("report conversation assistant", () => {
  it("grounds every conversation in the selected business report", () => {
    const messages = buildReportChatMessages(report, [{ role: "assistant", content: "Welcome" }], "What should I fix first?");
    expect(messages[0].role).toBe("system");
    expect(messages[0].content).toContain("Peacock Salon");
    expect(messages[0].content).toContain("48/100");
    expect(messages[0].content).toContain("2 public photos were found");
    expect(messages.at(-1)).toEqual({ role: "user", content: "What should I fix first?" });
    expect(messages[0].content).toMatch(/never invent|public report/i);
  });

  it("returns the model answer from the OpenAI chat API", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: "Start with stronger photos because they are the clearest trust gap." } }] }), { status: 200, headers: { "content-type": "application/json" } }));
    const answer = await askReportAssistant(fetcher as typeof fetch, "test-key", report, [], "What comes first?");
    expect(answer).toContain("stronger photos");
    expect(fetcher).toHaveBeenCalledWith("https://api.openai.com/v1/chat/completions", expect.objectContaining({ method: "POST" }));
  });
});
