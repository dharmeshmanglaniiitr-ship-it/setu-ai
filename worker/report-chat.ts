export type ChatTurn = { role: "user" | "assistant"; content: string };
export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

type ReportFinding = { label: string; status: string; finding: string; fix: string; impact?: string };
type Report = {
  business?: { name?: string; category?: string } | null;
  audit?: { score?: number; findings?: ReportFinding[] } | null;
};

export function buildReportChatMessages(report: Report, history: ChatTurn[], question: string): ChatMessage[] {
  const business = report.business?.name || "this business";
  const category = report.business?.category || "local business";
  const score = Number(report.audit?.score ?? 0);
  const findings = (report.audit?.findings || []).map((finding, index) => ({
    priority: index + 1,
    label: finding.label,
    status: finding.status,
    evidence: finding.finding,
    recommendedAction: finding.fix,
    likelyOutcome: finding.impact,
  }));
  const system = `You are Setu, a warm and practical growth adviser speaking to an established Indian business owner. Discuss only the supplied public Google business report. Never invent facts, private metrics, guarantees, or customer activity. If the report cannot answer something, say so plainly. Use simple English, respect the owner's experience, and connect advice to more presence, more customers, more revenue, or stronger word of mouth. Give short, prioritised, actionable answers.\n\nBusiness: ${business}\nCategory: ${category}\nSetu public presence score: ${score}/100\nPublic report findings:\n${JSON.stringify(findings, null, 2)}`;
  const safeHistory = history.slice(-8).filter(turn => turn && (turn.role === "user" || turn.role === "assistant") && typeof turn.content === "string").map(turn => ({ role: turn.role, content: turn.content.slice(0, 1200) }));
  return [{ role: "system", content: system }, ...safeHistory, { role: "user", content: question.trim().slice(0, 1200) }];
}

export async function askReportAssistant(
  fetcher: typeof fetch,
  apiKey: string,
  report: Report,
  history: ChatTurn[],
  question: string,
  model = "gpt-4.1-mini",
): Promise<string> {
  const response = await fetcher("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, temperature: 0.25, max_tokens: 450, messages: buildReportChatMessages(report, history, question) }),
  });
  if (!response.ok) throw new Error(`Report assistant failed with HTTP ${response.status}`);
  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const answer = data.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new Error("Report assistant returned an empty answer");
  return answer;
}
