
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AuthShell from "@/components/AuthShell";
import { FormField } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to continue tracking your cases.">
      <form onSubmit={handleLogin} className="space-y-4">
        <FormField label="Email address">
          <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="field" />
        </FormField>
        <FormField label="Password">
          <input required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className="field" />
        </FormField>
        {message && <p role="alert" className="enter rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-3 text-sm text-[var(--danger)]">{message}</p>}
        <button type="submit" disabled={loading} className="btn btn-primary min-h-[46px] w-full">{loading ? "Signing in..." : "Sign in"}</button>
      </form>
      <p className="meta mt-6 text-center">
        New to CivicTrack? <Link href="/register" className="link">Create account</Link>
      </p>
    </AuthShell>
  );
}
