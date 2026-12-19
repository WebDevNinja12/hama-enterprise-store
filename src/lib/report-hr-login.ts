export async function reportLoginToHr(opts: {
  email?: string;
  userLabel?: string;
  role?: string;
  event?: "LOGIN" | "LOGOUT";
}) {
  const base = (process.env.HR_API_URL || process.env.HAMA_HR_URL || "").replace(/\/$/, "");
  const key = process.env.ADMIN_SERVICE_KEY || "";
  if (!base || !key) return;
  try {
    await fetch(`${base}/api/sectors/login-events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-service-key": key,
      },
      body: JSON.stringify({
        sector: "PRODUCT_SALES",
        email: opts.email,
        userLabel: opts.userLabel,
        role: opts.role,
        event: opts.event || "LOGIN",
      }),
    });
  } catch (e) {
    console.warn("[hr-login]", e);
  }
}
