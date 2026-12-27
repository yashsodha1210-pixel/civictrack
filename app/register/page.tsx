
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AuthShell from "@/components/AuthShell";
import { FormField } from "@/components/ui";
import { Icon } from "@/components/Icons";

export default function RegisterPage() {
  const router = useRouter();
  const supabase = createClient();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [step, setStep] = useState(0);

  const stepValid = [name.trim().length > 0, /^[^\s@]+@[^\s@]+$/.test(email), password.length >= 8];
  const hints = ["Enter your full name.", "Enter a valid email address.", "Use at least 8 characters."];
  const values = [name, email, password];

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!stepValid[step]) {
      setMessage(hints[step]);
      return;
    }
    if (step < 2) {
      setMessage("");
      setStep(step + 1);
      return;
    }
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    if (data.session) {
      router.push("/");
      router.refresh();
      return;
    }

    setMessage("Registration successful. Check your email to verify your account.");
    setLoading(false);
  }

  const labels = ["Name", "Email", "Password"];
  const fields = [
    { label: "Full name", type: "text", autoComplete: "name", placeholder: "Enter your name", set: setName },
    { label: "Email address", type: "email", autoComplete: "email", placeholder: "you@example.com", set: setEmail },
    { label: "Password", type: "password", autoComplete: "new-password", placeholder: "At least 8 characters", set: setPassword },
  ];
  const field = fields[step];
  const success = message.startsWith("Registration successful");

  return (
    <AuthShell title="Create your account" subtitle="Your personal public-grievance follow-through workspace.">
      <ol className="mb-6 grid grid-cols-3 gap-2" aria-label="Registration steps">
        {labels.map((label, index) => (
          <li key={label} aria-current={step === index ? "step" : undefined}>
            <span className={`block h-1 rounded-full transition-colors ${index <= step ? "bg-[var(--ice)]" : "bg-white/10"}`} />
            <span className={`mt-2 block text-xs ${index === step ? "font-semibold text-[var(--ice-soft)]" : "text-[var(--faint)]"}`}>{index + 1}. {label}</span>
          </li>
        ))}
      </ol>

      <form onSubmit={handleRegister} noValidate className="space-y-4">
        <div key={step} className="enter">
          <FormField label={field.label}>
            <input autoFocus required type={field.type} autoComplete={field.autoComplete} value={values[step]} onChange={(e) => { field.set(e.target.value); setMessage(""); }} placeholder={field.placeholder} aria-describedby="step-hint" className="field" />
          </FormField>
          <p id="step-hint" className={`mt-2 flex items-center gap-2 text-xs ${stepValid[step] ? "text-[var(--resolved)]" : "text-[var(--faint)]"}`}>
            {stepValid[step] && <Icon name="check" size={14} />}
            {stepValid[step] ? "Looks good" : hints[step]}
          </p>
        </div>

        {message && <p role="alert" className="enter rounded-xl border border-[var(--line-strong)] bg-[var(--ice)]/10 p-3 text-sm text-[var(--ice-soft)]">{message}</p>}

        <div className="flex gap-3">
          {step > 0 && <button type="button" className="btn min-h-[46px]" onClick={() => { setStep(step - 1); setMessage(""); }}>Back</button>}
          <button type="submit" disabled={loading || success} className="btn btn-primary min-h-[46px] flex-1">
            {step < 2 ? "Continue" : loading ? "Creating account..." : "Create account"}
          </button>
        </div>
      </form>

      <p className="meta mt-6 text-center">
        Already have an account? <Link href="/login" className="link">Sign in</Link>
      </p>
    </AuthShell>
  );
}
