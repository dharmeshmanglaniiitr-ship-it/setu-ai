export interface CheckoutInput {
  productId: string;
  leadId: string;
  name: string;
  email: string;
  phone: string;
  origin: string;
}

export function buildCheckoutPayload(input: CheckoutInput) {
  return {
    product_cart: [{ product_id: input.productId, quantity: 1 }],
    subscription_data: { trial_period_days: 30 },
    customer: { email: input.email, name: input.name, phone_number: input.phone },
    billing_address: { country: "IN" },
    billing_currency: "INR",
    allowed_payment_method_types: ["upi_collect", "credit", "debit"],
    return_url: `${input.origin}/?checkout=success`,
    cancel_url: `${input.origin}/?checkout=cancelled#pricing`,
    metadata: { lead_id: input.leadId },
  };
}

export async function createCheckout(
  fetcher: typeof fetch,
  apiKey: string,
  mode: "test" | "live",
  input: CheckoutInput,
): Promise<{ sessionId: string; checkoutUrl: string }> {
  const response = await fetcher(`https://${mode}.dodopayments.com/checkouts`, {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify(buildCheckoutPayload(input)),
  });
  if (!response.ok) throw new Error(`Dodo checkout failed with ${response.status}`);
  const data = await response.json() as { session_id?: string; checkout_url?: string | null };
  if (!data.session_id || !data.checkout_url) throw new Error("Dodo did not return a checkout URL");
  return { sessionId: data.session_id, checkoutUrl: data.checkout_url };
}
