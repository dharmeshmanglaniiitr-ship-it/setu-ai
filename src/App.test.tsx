// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("Setu AI landing page", () => {
  const auditPayload = {
    auditToken: "audit_12345678", score: 72, biz: "Peacock Salon", category: "Beauty salon", source: "apify",
    findings: Array.from({ length: 10 }, (_, i) => ({ factor: `f${i}`, label: `Check ${i + 1}`, weight: 10, status: i < 3 ? "bad" : "ok", finding: `Finding ${i + 1}`, fix: `Fix ${i + 1}`, impact: "+ trust" })),
  };

  it("presents the outcome and honest price", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: /get your business found on google/i })).toBeInTheDocument();
    expect(screen.getAllByText(/₹999/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/pinpoint/i)).not.toBeInTheDocument();
  });

  it("runs an audit and shows the lead gate", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify(auditPayload), { status: 200, headers: { "content-type": "application/json" } }));
    render(<App />);
    fireEvent.change(screen.getByLabelText(/business name or google maps link/i), { target: { value: "Peacock Salon Mumbai" } });
    fireEvent.click(screen.getByRole("button", { name: /run my free audit/i }));
    expect(await screen.findByText("72/100")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /unlock your full report/i })).toBeInTheDocument();
  });

  it("shows the complete on-page report after contact capture while keeping Telegram optional", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify(auditPayload), { status: 200, headers: { "content-type": "application/json" } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ leadId: "lead_12345678", telegramUrl: "https://t.me/firstdsmbot?start=lead_12345678" }), { status: 200, headers: { "content-type": "application/json" } }));
    render(<App />);
    fireEvent.change(screen.getByLabelText(/business name or google maps link/i), { target: { value: "Peacock Salon Mumbai" } });
    fireEvent.click(screen.getByRole("button", { name: /run my free audit/i }));
    await screen.findByRole("heading", { name: /unlock your full report/i });
    fireEvent.change(screen.getByLabelText(/your name/i), { target: { value: "Asha Shah" } });
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: "+919876543210" } });
    fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: "asha@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: /get my full report/i }));

    expect(await screen.findByRole("heading", { name: /your complete google profile report/i })).toBeInTheDocument();
    expect(screen.getAllByText("Finding 10").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /continue on telegram/i })).toHaveAttribute("href", "https://t.me/firstdsmbot?start=lead_12345678");
  });

  it("never reuses a previous Telegram lead after a new audit", async () => {
    const latestAudit = { ...auditPayload, auditToken: "audit_latest_123", biz: "Latest Clinic" };
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify(auditPayload), { status: 200, headers: { "content-type": "application/json" } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ leadId: "lead_old_123", telegramUrl: "https://t.me/firstdsmbot?start=lead_old_123" }), { status: 200, headers: { "content-type": "application/json" } }))
      .mockResolvedValueOnce(new Response(JSON.stringify(latestAudit), { status: 200, headers: { "content-type": "application/json" } }));
    render(<App />);

    fireEvent.change(screen.getByLabelText(/business name or google maps link/i), { target: { value: "Old Clinic" } });
    fireEvent.click(screen.getByRole("button", { name: /run my free audit/i }));
    await screen.findByRole("heading", { name: /unlock your full report/i });
    fireEvent.change(screen.getByLabelText(/your name/i), { target: { value: "Asha Shah" } });
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: "+919876543210" } });
    fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: "asha@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: /get my full report/i }));
    await screen.findByRole("heading", { name: /your complete google profile report/i });

    fireEvent.change(screen.getByLabelText(/business name or google maps link/i), { target: { value: "Latest Clinic" } });
    fireEvent.click(screen.getByRole("button", { name: /run my free audit/i }));

    expect(await screen.findByText(/Latest Clinic can be easier to find/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /unlock your full report/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /continue on telegram/i })).not.toBeInTheDocument();
  });
});
