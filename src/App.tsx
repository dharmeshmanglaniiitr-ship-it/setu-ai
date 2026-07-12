import { FormEvent, useMemo, useState } from "react";
import { rankIssues, type AuditResult } from "./lib/audit";
import "./styles.css";

type Stage = "idle" | "fetching" | "scoring" | "complete" | "error";

const checks = ["Category", "Description", "Photos", "Posts", "Reviews", "Replies", "Hours", "Services", "Q&A", "Contact details"];

export default function App() {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<Stage>("idle");
  const [audit, setAudit] = useState<AuditResult | null>(null);
  const [error, setError] = useState("");
  const [lead, setLead] = useState({ name: "", phone: "+91", email: "" });
  const [telegramUrl, setTelegramUrl] = useState("");
  const issues = useMemo(() => audit ? rankIssues(audit.findings) : [], [audit]);

  async function runAudit(event: FormEvent) {
    event.preventDefault();
    if (query.trim().length < 2) return;
    setError(""); setAudit(null); setTelegramUrl(""); setStage("fetching");
    const timer = window.setTimeout(() => setStage("scoring"), 700);
    try {
      const response = await fetch("/api/audit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: query.trim() }) });
      const data = await response.json() as AuditResult & { error?: string };
      if (!response.ok) throw new Error(data.error || "Audit failed");
      setAudit(data); setStage("complete");
      window.setTimeout(() => {
        const report = document.querySelector("#report");
        if (report && "scrollIntoView" in report) report.scrollIntoView({ behavior: "smooth" });
      }, 80);
    } catch (err) { setError(err instanceof Error ? err.message : "Please try again."); setStage("error"); }
    finally { window.clearTimeout(timer); }
  }

  async function captureLead(event: FormEvent) {
    event.preventDefault();
    if (!audit?.auditToken) return;
    setError("");
    const digits = lead.phone.replace(/\D/g, "");
    const phone = lead.phone.startsWith("+") ? `+${digits}` : `+91${digits}`;
    try {
      const response = await fetch("/api/leads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...lead, phone, auditToken: audit.auditToken }) });
      const data = await response.json() as { telegramUrl?: string; error?: string };
      if (!response.ok || !data.telegramUrl) throw new Error(data.error || "Could not save your report.");
      setTelegramUrl(data.telegramUrl);
      window.setTimeout(() => {
        const fullReport = document.querySelector("#full-report");
        if (fullReport && "scrollIntoView" in fullReport) fullReport.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch (err) { setError(err instanceof Error ? err.message : "Please try again."); }
  }

  return <>
    <header><a className="brand" href="#top"><span className="brand-mark">से</span><span>Setu AI</span></a><nav className="nav-links" aria-label="Main navigation"><a href="#how">How it works</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a><a href="/observability">Live traces</a></nav><a className="nav-cta" href="#audit">Run free audit <span>→</span></a></header>
    <main id="top">
      <section className="hero" id="audit">
        <div className="hero-copy">
          <span className="eyebrow">Your AI growth partner</span>
          <h1>Get your business <em>found on Google.</em></h1>
          <p className="hero-sub">Paste your Google listing. In 60 seconds, see what’s quietly costing you customers—and what to fix first.</p>
          <form className="audit-form" onSubmit={runAudit}>
            <label className="sr-only" htmlFor="business">Business name or Google Maps link</label>
            <input id="business" aria-label="Business name or Google Maps link" value={query} onChange={e => setQuery(e.target.value)} placeholder="Business name or Google Maps link" />
            <button type="submit" disabled={stage === "fetching" || stage === "scoring"}>{stage === "fetching" || stage === "scoring" ? "Checking…" : "Run my free audit"}</button>
          </form>
          <div className="trust-row"><span>✓ Free to check</span><span>✓ No login</span><span>✓ Real public Google data</span></div>
          {error && <p className="error" role="alert">{error}</p>}
        </div>
        <div className="audit-console" aria-live="polite">
          <div className="console-head"><span className="live-dot" />Setu is checking your profile <small>LIVE</small></div>
          <div className="score-wrap"><div className={`score ${stage}`}>{audit ? audit.score : stage === "idle" ? "—" : "••"}<small>/100</small></div><div><b>{audit?.biz || "Your business"}</b><p>{stage === "idle" ? "Ready when you are" : stage === "complete" ? "Audit complete" : stage === "error" ? "Couldn’t complete" : "Reading public signals…"}</p></div></div>
          <div className="check-list">{checks.map((check, i) => <div key={check} className={stage === "complete" ? "done" : stage === "fetching" || stage === "scoring" ? (i < (stage === "fetching" ? 4 : 8) ? "doing" : "") : ""}><span>{stage === "complete" ? "✓" : "○"}</span>{check}</div>)}</div>
        </div>
      </section>

      {audit && <section className="report" id="report">
        <div className="report-title"><span className="score-pill">{audit.score}/100</span><div><span className="eyebrow">Google health score</span><h2>{audit.biz} can be easier to find.</h2><p>These are the highest-impact public gaps we found.</p></div></div>
        <div className="issue-grid">{issues.map(issue => <article key={issue.factor}><span className={`status ${issue.status}`}>{issue.status === "bad" ? "Fix first" : "Improve"}</span><h3>{issue.label}</h3><p>{issue.finding}</p><div className="fix"><b>Do this:</b> {issue.fix}</div></article>)}</div>
        {!telegramUrl ? <div className="locked-report">
          <div className="blurred">{audit.findings.slice(3, 7).map(f => <div key={f.factor}><b>{f.label}</b><span>{f.finding}</span></div>)}</div>
          <form className="lead-gate" onSubmit={captureLead}>
            <span className="lock">↗</span><h2>Unlock your full report</h2><p>See all 10 checks and exact fixes here. Telegram is optional.</p>
            <input aria-label="Your name" required minLength={2} placeholder="Your name" value={lead.name} onChange={e => setLead({ ...lead, name: e.target.value })} />
            <input aria-label="Phone number" required placeholder="+91 98765 43210" value={lead.phone} onChange={e => setLead({ ...lead, phone: e.target.value })} />
            <input aria-label="Email" required type="email" placeholder="you@business.com" value={lead.email} onChange={e => setLead({ ...lead, email: e.target.value })} />
            <button type="submit">Get my full report</button><small>Free. We’ll only contact you about your audit.</small>
          </form>
        </div> : <div className="full-report" id="full-report">
          <div className="full-report-head">
            <div><span className="eyebrow">Public report unlocked</span><h2>Your complete Google profile report</h2><p>Every public signal we checked, what it means, and the clearest next action.</p><a className="telegram-inline" href={telegramUrl}>Send this report to Telegram →</a></div>
            <div className="report-summary" aria-label="Audit summary">
              <div><b>{audit.findings.filter(f => f.status === "bad").length}</b><span>Fix first</span></div>
              <div><b>{audit.findings.filter(f => f.status === "warn").length}</b><span>Improve</span></div>
              <div><b>{audit.findings.filter(f => f.status === "ok").length}</b><span>Looking good</span></div>
            </div>
          </div>
          <div className="priority-banner"><span>01</span><div><b>Start here</b><p>{issues[0]?.fix || "Keep every public detail accurate and fresh."}</p></div><strong>{issues[0]?.impact || "+ trust"}</strong></div>
          <div className="full-findings">{audit.findings.map((finding, index) => <article key={finding.factor} className={`full-finding ${finding.status}`}>
            <div className="finding-index">{String(index + 1).padStart(2, "0")}</div>
            <div className="finding-copy"><div className="finding-title"><h3>{finding.label}</h3><span className={`status ${finding.status}`}>{finding.status === "ok" ? "Good" : finding.status === "warn" ? "Improve" : "Fix first"}</span></div><p>{finding.finding}</p><div className="finding-action"><b>Recommended action</b><span>{finding.fix}</span></div></div>
            <div className="impact-tag">{finding.impact}</div>
          </article>)}</div>
          <div className="report-next">
            <div className="locked-insight"><span>🔒 Optional private insights</span><h3>Connect your profile to add customer actions</h3><p>Calls, clicks and direction requests are private to your Google profile. Connect it during your free month to unlock the real numbers—Setu never invents them.</p></div>
            <div className="telegram-card"><span className="telegram-icon">↗</span><div><h3>Take this report with you</h3><p>Continue on Telegram for the same report, quick questions and your next steps.</p></div><a className="telegram" href={telegramUrl}>Continue on Telegram →</a></div>
          </div>
        </div>}
      </section>}

      <section className="outcomes"><span className="eyebrow">One AI worker. Real weekly progress.</span><h2>More customers find you.<br />Setu handles the busywork.</h2><div className="cards">
        {[['01','Get found nearby','Improve the public signals customers see when they search “near me”.'],['02','Reviews handled','Never leave a customer waiting. Get thoughtful replies drafted quickly.'],['03','Weekly Google posts','Keep your profile active with useful updates, offers and proof.'],['04','Profile kept fresh','Photos, services, hours and details stay complete and current.']].map(c => <article key={c[0]}><span>{c[0]}</span><h3>{c[1]}</h3><p>{c[2]}</p></article>)}
      </div></section>

      <section className="pricing" id="pricing"><div><span className="eyebrow">Simple pricing</span><h2>An agency-sized outcome.<br />Not an agency-sized bill.</h2></div><div className="price-card"><span>Setu AI</span><div className="price"><b>₹999</b><small>/ month</small></div><strong>First month FREE</strong><ul><li>Full profile improvement plan</li><li>Weekly Google post drafts</li><li>Review reply assistance</li><li>Simple Telegram support</li></ul><a href="#audit">Start with a free audit</a><small>Cancel anytime. Trial terms confirmed at checkout.</small></div></section>

      <section className="steps" id="how"><span className="eyebrow">How it works</span><h2>From “not sure” to a clear plan.</h2><div>{[['1','Paste your listing','Share your business name or Google Maps link.'],['2','Get your full report','See every check and exact fix on this page, with Telegram as an optional companion.'],['3','Let Setu help','Start your free month and improve one thing at a time.']].map(s => <article key={s[0]}><b>{s[0]}</b><h3>{s[1]}</h3><p>{s[2]}</p></article>)}</div></section>

      <section className="faq" id="faq"><span className="eyebrow">Questions, answered</span><h2>No jargon. No surprises.</h2>{[['Is the audit really free?','Yes. The public Google profile check is free and needs no login.'],['Do I need technical knowledge?','No. Setu explains every issue in plain English and gives you the next step.'],['Which businesses can use Setu?','Any local business—clinics, salons, gyms, cafés, shops, studios and more.'],['What data can Setu see?','Only public profile information for the free audit. Calls, clicks and direction requests remain private until you connect your profile.']].map(q => <details key={q[0]}><summary>{q[0]}</summary><p>{q[1]}</p></details>)}</section>
    </main>
    <footer><div className="brand"><span className="brand-mark">से</span><span>Setu AI</span></div><p>Built for local businesses across India.</p><a href="#audit">Run a free check ↑</a></footer>
  </>;
}
