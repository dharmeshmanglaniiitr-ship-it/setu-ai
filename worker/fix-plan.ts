export type FixSpecialist = "post_writing" | "review_response" | "review_generation" | "owner_prompt";

export type FixFinding = {
  factor: string;
  label: string;
  weight: number;
  status: "ok" | "warn" | "bad";
  finding: string;
  fix: string;
  impact: string;
};

export type FixReport = {
  business?: { name?: string; category?: string; city?: string } | null;
  audit?: { score?: number; findings?: FixFinding[] } | null;
};

export type FixTask = {
  factor: string;
  label: string;
  priority: number;
  specialist: FixSpecialist;
  evidence: string;
  recommendedFix: string;
  why: string;
  approvalRequired: true;
};

export type FixSolution = {
  factor: string;
  label: string;
  specialist: FixSpecialist;
  title: string;
  action: string;
  readyToUse: string;
  ownerInput: string;
  notes: string;
  approval: { required: true; status: "pending" };
};

function specialistFor(finding: FixFinding): FixSpecialist {
  const key = `${finding.factor} ${finding.label}`.toLowerCase();
  if (/response|reply/.test(key)) return "review_response";
  if (/review/.test(key)) return "review_generation";
  if (/post|update/.test(key)) return "post_writing";
  return "owner_prompt";
}

export function buildManagerPlan(report: FixReport): FixTask[] {
  const rank = { bad: 0, warn: 1, ok: 2 } as const;
  return (report.audit?.findings || [])
    .filter(finding => finding.status !== "ok")
    .sort((a, b) => rank[a.status] - rank[b.status] || b.weight - a.weight)
    .map((finding, index) => ({
      factor: finding.factor,
      label: finding.label,
      priority: index + 1,
      specialist: specialistFor(finding),
      evidence: finding.finding,
      recommendedFix: finding.fix,
      why: finding.impact,
      approvalRequired: true as const,
    }));
}

const specialistPrompts: Record<FixSpecialist, string> = {
  post_writing: "Draft a factual, ready-to-review Google Business Profile update. Use real report facts only, keep it local and specific, include one clear customer action, and make no guarantees.",
  review_response: "Prepare natural review-response guidance and a reusable reply pattern. Never invent a reviewer or review text. Negative reviews must be marked for human handling.",
  review_generation: "Prepare an honest review-request message and a practical request process. Never fabricate, buy, incentivize, or ask specifically for positive reviews.",
  owner_prompt: "Turn each gap into one precise action for the owner. When information or photos are needed, ask for one specific thing and explain why it helps customers choose the business.",
};

function usefulText(value: unknown, minimumLength = 12): string {
  const text = String(value || "").trim();
  if (/^(draft|copy|text|checklist|template|n\/a|none)$/i.test(text)) return "";
  return text.length >= minimumLength ? text : "";
}

async function runSpecialist(
  fetcher: typeof fetch,
  apiKey: string,
  model: string,
  specialist: FixSpecialist,
  report: FixReport,
  tasks: FixTask[],
): Promise<{ solutions: FixSolution[]; tokens: number }> {
  const system = `You are the Setu AI ${specialist} specialist. ${specialistPrompts[specialist]} Work only from the supplied public audit. Do not claim to have changed or published anything. Every output requires owner approval. "readyToUse" must contain complete, usable copy or a complete checklist; otherwise return an empty string. Never return placeholder words such as draft, copy, text, or template. Return strict JSON: {"solutions":[{"factor":"...","title":"...","action":"...","readyToUse":"complete copy/checklist or empty","ownerInput":"specific item needed from owner, or empty","notes":"short factual note"}]}.`;
  const response = await fetcher("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      max_tokens: 1200,
      messages: [
        { role: "system", content: system },
        { role: "user", content: JSON.stringify({ business: report.business, score: report.audit?.score, tasks }) },
      ],
    }),
  });
  if (!response.ok) throw new Error(`${specialist} failed with HTTP ${response.status}`);
  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }>; usage?: { total_tokens?: number } };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error(`${specialist} returned no work`);
  const parsed = JSON.parse(content) as { solutions?: Array<Partial<FixSolution>> };
  const byFactor = new Map((parsed.solutions || []).map(solution => [solution.factor, solution]));
  return {
    solutions: tasks.map(task => {
      const generated = byFactor.get(task.factor) || {};
      return {
        factor: task.factor,
        label: task.label,
        specialist,
        title: String(generated.title || `Improve ${task.label}`),
        action: String(generated.action || task.recommendedFix),
        readyToUse: usefulText(generated.readyToUse, 20),
        ownerInput: usefulText(generated.ownerInput, 12),
        notes: String(generated.notes || `Based on the public finding: ${task.evidence}`),
        approval: { required: true, status: "pending" },
      };
    }),
    tokens: Number(data.usage?.total_tokens || 0),
  };
}

export async function runFixCrew(
  fetcher: typeof fetch,
  apiKey: string,
  report: FixReport,
  model = "gpt-4.1-mini",
): Promise<{ plan: FixTask[]; solutions: FixSolution[]; tokens: number; specialists: FixSpecialist[] }> {
  const plan = buildManagerPlan(report);
  const specialists = [...new Set(plan.map(task => task.specialist))];
  const batches = await Promise.all(specialists.map(specialist => runSpecialist(
    fetcher,
    apiKey,
    model,
    specialist,
    report,
    plan.filter(task => task.specialist === specialist),
  )));
  const solutions = batches.flatMap(batch => batch.solutions).sort((a, b) => {
    const aPriority = plan.find(task => task.factor === a.factor)?.priority || 999;
    const bPriority = plan.find(task => task.factor === b.factor)?.priority || 999;
    return aPriority - bPriority;
  });
  return { plan, solutions, tokens: batches.reduce((sum, batch) => sum + batch.tokens, 0), specialists };
}
