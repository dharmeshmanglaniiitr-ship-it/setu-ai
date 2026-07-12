// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("Setu AI landing page", () => {
  it("presents the outcome and honest price", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: /get your business found on google/i })).toBeInTheDocument();
    expect(screen.getAllByText(/₹999/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/pinpoint/i)).not.toBeInTheDocument();
  });

  it("runs an audit and shows the lead gate", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
      auditToken: "audit_12345678", score: 72, biz: "Peacock Salon", category: "Beauty salon", source: "apify",
      findings: Array.from({ length: 10 }, (_, i) => ({ factor: `f${i}`, label: `Check ${i + 1}`, weight: 10, status: i < 3 ? "bad" : "ok", finding: `Finding ${i + 1}`, fix: `Fix ${i + 1}`, impact: "+ trust" })),
    }), { status: 200, headers: { "content-type": "application/json" } }));
    render(<App />);
    fireEvent.change(screen.getByLabelText(/business name or google maps link/i), { target: { value: "Peacock Salon Mumbai" } });
    fireEvent.click(screen.getByRole("button", { name: /run my free audit/i }));
    expect(await screen.findByText("72/100")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /unlock your full report/i })).toBeInTheDocument();
  });
});
