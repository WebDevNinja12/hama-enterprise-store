"use client";

import Link from "next/link";
import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import PasswordInput from "@/components/PasswordInput";
import { Shield } from "lucide-react";

function AdminLoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const reason = search.get("reason");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetDevices, setResetDevices] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");

    const em = email.trim().toLowerCase();

    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
      /* */
    }

    let sessionId = "";
    try {
      const pre = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: em,
          password,
          resetDevices: resetDevices === true,
        }),
      });
      const data = await pre.json();
      if (!pre.ok) {
        if (data.code === "LOCKED") {
          setError("Too many failed attempts. Wait 5 minutes.");
        } else {
          setError(data.error || "Invalid admin credentials.");
        }
        setLoading(false);
        return;
      }
      sessionId = data.sessionId || "";
      setInfo(resetDevices ? "Other devices reset. Signing in…" : "Signing in…");
    } catch {
      setInfo("Signing in…");
    }

    const res = await signIn("credentials", {
      email: em,
      password,
      adminSessionId: sessionId || "fresh",
      resetDevices: resetDevices ? "true" : "false",
      redirect: false,
    });

    if (res?.error) {
      setError("Sign-in failed. Check password or clear cookies.");
      setLoading(false);
      return;
    }

    try {
      const me = await fetch("/api/auth/session", { credentials: "include" });
      const data = await me.json();
      if (data?.user?.role !== "ADMIN") {
        setError("This account is not an administrator.");
        await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
        setLoading(false);
        return;
      }
    } catch {
      setError("Could not verify admin access.");
      setLoading(false);
      return;
    }

    try {
      const pw = await fetch("/api/admin/set-password", { credentials: "include" });
      const pwData = await pw.json();
      if (pwData.mustChangePassword) {
        router.replace("/admin/set-password");
        router.refresh();
        return;
      }
    } catch {
      /* */
    }

    router.replace("/admin");
    router.refresh();
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#c9a227] to-[#a88620] text-[#0b1220] shadow-lg shadow-amber-900/30">
          <Shield className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--heading)]">Admin sign-in</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">HAMA ENTERPRISE NG · secure workspace</p>
      </div>

      {reason === "idle" && (
        <p className="mb-4 rounded-xl bg-amber-500/10 px-3 py-2 text-center text-xs text-amber-200 ring-1 ring-amber-500/20">
          Session expired after inactivity. Sign in again.
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow)] backdrop-blur">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Email</label>
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--heading)] outline-none ring-[var(--accent)] focus:ring-2" placeholder="admin@…" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Password</label>
          <PasswordInput value={password} onChange={setPassword} autoComplete="current-password" required />
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3">
          <input type="checkbox" checked={resetDevices} onChange={(e) => setResetDevices(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-[var(--border)] accent-[#c9a227]" />
          <span className="text-xs leading-relaxed text-[var(--muted)]">
            <span className="font-medium text-[var(--heading)]">Reset other devices</span>
            <br />
            Sign out every other admin session on this account. Leave unchecked to keep existing sessions.
          </span>
        </label>

        {error && (
          <p className="rounded-xl bg-red-500/10 px-3 py-2 text-center text-xs text-red-300 ring-1 ring-red-500/20">{error}</p>
        )}
        {info && !error && (
          <p className="text-center text-xs text-[var(--muted)]">{info}</p>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 text-sm disabled:opacity-60">
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-[var(--muted)]">
        <Link href="/" className="underline-offset-2 hover:underline">← Back to storefront</Link>
      </p>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[50vh] items-center justify-center text-sm text-[var(--muted)]">Loading…</div>}>
      <AdminLoginForm />
    </Suspense>
  );
}
