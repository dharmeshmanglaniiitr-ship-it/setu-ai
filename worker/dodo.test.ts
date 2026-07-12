import { describe, expect, it, vi } from "vitest";
import { buildCheckoutPayload, createCheckout } from "./dodo";

describe("Dodo checkout", () => {
  it("creates a 30-day trial checkout tied to the Setu lead", () => {
    expect(buildCheckoutPayload({
      productId: "pdt_123", leadId: "lead_123", name: "Asha Shah",
      email: "asha@example.com", phone: "+919876543210", origin: "https://setu.example",
    })).toMatchObject({
      product_cart: [{ product_id: "pdt_123", quantity: 1 }],
      subscription_data: { trial_period_days: 30 },
      billing_currency: "INR",
      metadata: { lead_id: "lead_123" },
    });
  });

  it("returns the hosted checkout URL", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ session_id: "cs_123", checkout_url: "https://checkout.dodopayments.com/cs_123" }), { status: 200 }));
    const checkout = await createCheckout(fetcher, "key", "test", {
      productId: "pdt_123", leadId: "lead_123", name: "Asha Shah",
      email: "asha@example.com", phone: "+919876543210", origin: "https://setu.example",
    });
    expect(checkout).toEqual({ sessionId: "cs_123", checkoutUrl: "https://checkout.dodopayments.com/cs_123" });
    expect(fetcher).toHaveBeenCalledWith("https://test.dodopayments.com/checkouts", expect.objectContaining({ method: "POST" }));
  });
});
