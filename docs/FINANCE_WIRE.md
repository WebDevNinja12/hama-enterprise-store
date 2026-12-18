# Store → Finance

Set on Vercel (Store project):

```
HAMA_FINANCE_URL=https://hama-finance-app.vercel.app
HAMA_FINANCE_KEY_ID=<from Finance Connected sites>
HAMA_FINANCE_SECRET=<shown once when creating integration>
```

Call after successful payment:

```ts
import { notifyPaymentConfirmed } from "@/lib/hama-finance";
await notifyPaymentConfirmed({
  paymentId: order.id,
  amount: Number(order.total),
  description: `Store order ${order.id}`,
});
```
