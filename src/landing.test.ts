import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const html = readFileSync(resolve(process.cwd(), "index.html"), "utf8");

describe("outcome-led standalone landing page", () => {
  it("is self-contained and leads with the promised business outcome", () => {
    expect(html).toContain("Be the business more customers find, choose, and recommend.");
    expect(html).toContain("Paste your Google Maps or Google share link");
    expect(html).toContain("https://maps.app.goo.gl/");
    expect(html).toContain("https://share.google/");
    expect(html).not.toContain("e.g. Sharma Dental Clinic, Jaipur");
    expect(html).toContain("What growing with Setu AI looks like");
    for (const outcome of ["More presence", "More revenue", "More customers", "Stronger word of mouth"]) expect(html).toContain(outcome);
    expect(html).not.toMatch(/<script[^>]+src=/i);
    expect(html).not.toMatch(/<link[^>]+stylesheet/i);
  });

  it("preserves the live audit, lead, report, and Telegram behavior", () => {
    expect(html).toContain('fetch("/api/audit"');
    expect(html).toContain('fetch("/api/leads"');
    expect(html).toContain("telegramUrl");
    expect(html).toContain("See your full report");
    expect(html).toContain("Send my full report on Telegram");
    expect(html).toContain('fetch("/api/report-chat"');
    expect(html).toContain('fetch("/api/fix-plan"');
    expect(html).toContain("Fix my listing");
    expect(html).toContain("Prepared for your approval");
    expect(html).toContain('fetch("/api/fix-plan/approval"');
    expect(html).toContain("Approve this solution");
    expect(html).toContain("Ask Setu about this report");
  });

  it("includes accessible mobile and reduced-motion behavior", () => {
    expect(html).toContain('class="mobile-cta"');
    expect(html).toContain("prefers-reduced-motion:reduce");
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain(":focus-visible");
  });

  it("provides quick access to the product demo and source code", () => {
    expect(html).toContain('id="demo"');
    expect(html).toContain('<iframe');
    expect(html).toContain('https://jam.dev/c/d7d161eb-1817-4c6e-bb27-c69a00587945');
    expect(html).toContain('https://customer-9o3ovno0sscvd4n0.cloudflarestream.com/4ce9924f735d01f32e8e60a6cc36c745/iframe');
    expect(html).toContain('https://github.com/dharmeshmanglaniiitr-ship-it/setu-ai');
    expect(html).toContain('title="Setu AI product demo"');
    expect(html).toContain('id="demo-play"');
    expect(html).toContain('id="demo-video"');
    expect(html).toContain("wireDemoPlayer");
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("makes the 30-second report wait explicit and shows progress", () => {
    expect(html).toContain("Usually ready in about 30 seconds");
    expect(html).toContain("Your score, top findings, and clear next steps will appear below on this page.");
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('id="audit-loader-time"');
    expect(html).toContain("startAuditLoader");
    expect(html).toContain("finishAuditLoader");
    expect(html).toContain("Your live score will appear when the check is complete.");
    expect(html).not.toContain("60-second");
  });

  it("shows quick observability summary statistics", () => {
    for (const id of ["obs-total", "obs-success", "obs-latency", "obs-roles", "obs-workflows", "obs-tokens"]) expect(html).toContain(`id="${id}"`);
    expect(html).toContain("renderObservabilityStats");
    expect(html).toContain("Success rate");
    expect(html).toContain("Average runtime");
  });

  it("uses respectful outcome-led language", () => {
    expect(html).not.toMatch(/shopkeeper|\bcheap\b|\btiny\b|\blittle\b|\bGBP\b|\bSEO\b|\bNAP\b/i);
    expect(html).toContain("the reputation you’ve earned");
    expect(html).toContain("More presence. More customers. More growth.");
  });
});
