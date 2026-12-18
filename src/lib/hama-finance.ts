import crypto from "crypto";

/**
 * Push a signed event to Hama Finance.
 * Env: HAMA_FINANCE_URL, HAMA_FINANCE_KEY_ID, HAMA_FINANCE_SECRET
 */
export async function sendFinanceEvent(body: {
  eventType: string;
  externalId: string;
  amount?: number;
  description?: string;
  category?: string;
  occurredAt?: string;
  [key: string]: unknown;
}): Promise<{ ok: boolean; message?: string }> {
  const baseUrl = (process.env.HAMA_FINANCE_URL || "").replace(/\/$/, "");
  const keyId = process.env.HAMA_FINANCE_KEY_ID || "";
  const secret = process.env.HAMA_FINANCE_SECRET || "";

  if (!baseUrl || !keyId || !secret) {
    console.warn("[hama-finance] missing HAMA_FINANCE_* env — event skipped");
    return { ok: false, message: "Finance integration not configured" };
  }

  const payload = {
    ...body,
    occurredAt: body.occurredAt || new Date().toISOString(),
  };
  const rawBody = JSON.stringify(payload);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");

  try {
    const res = await fetch(`${baseUrl}/api/integrations/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Hama-Key-Id": keyId,
        "X-Hama-Timestamp": timestamp,
        "X-Hama-Signature": signature,
      },
      body: rawBody,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error("[hama-finance] event failed", res.status, data);
      return { ok: false, message: data.error || data.message || res.statusText };
    }
    return { ok: true, message: data.message };
  } catch (e) {
    console.error("[hama-finance] network error", e);
    return { ok: false, message: "Network error" };
  }
}

export async function notifyPaymentConfirmed(opts: {
  paymentId: string;
  amount: number;
  description: string;
  category?: string;
}) {
  return sendFinanceEvent({
    eventType: "payment_confirmed",
    externalId: opts.paymentId,
    amount: opts.amount,
    description: opts.description,
    category: opts.category || "Store sales",
  });
}
