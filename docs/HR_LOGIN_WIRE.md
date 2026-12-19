# Store → HR

```
HR_API_URL=https://YOUR-HR.vercel.app
ADMIN_SERVICE_KEY=...
```

On admin login success:
```ts
import { reportLoginToHr } from "@/lib/report-hr-login";
await reportLoginToHr({ email, userLabel: name, role: "ADMIN" });
```
