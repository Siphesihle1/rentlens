"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Sparkles } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  async function signIn(credentials: { email: string; password: string }) {
    setError(null);
    try {
      await api.login(credentials);
      await refresh();
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setSubmitting(true);
    await signIn({ email: email.trim(), password });
    setSubmitting(false);
  }

  async function handleDemo() {
    setDemoLoading(true);
    setEmail("demo@rentlens.co.za");
    setPassword("RentLens2026");
    await signIn({ email: "demo@rentlens.co.za", password: "RentLens2026" });
    setDemoLoading(false);
  }

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to RentLens"
      subtitle="Pick up your search profiles, criteria and rental pipeline where you left off."
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error ? (
          <div
            className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
            role="alert"
          >
            {error}
          </div>
        ) : null}

        <Field label="Email address" htmlFor="email">
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.co.za"
              className="pl-10"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </Field>

        <Field
          label="Password"
          htmlFor="password"
          action={<span className="text-xs text-muted">At least 8 characters</span>}
        >
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Your password"
              className="pl-10 pr-11"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted transition hover:bg-forest/5 hover:text-ink"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <Button type="submit" size="lg" className="w-full" loading={submitting} disabled={demoLoading}>
          Sign in
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <span className="text-xs font-medium uppercase tracking-wider text-muted">or</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <Button
        variant="outline"
        size="lg"
        className="w-full"
        onClick={handleDemo}
        loading={demoLoading}
        disabled={submitting}
      >
        <Sparkles className="h-4 w-4 text-ochre" />
        Explore with the demo account
      </Button>
      <p className="mt-3 text-center text-xs text-muted">
        Demo tenant with a ready-made Midrand search profile. Password:{" "}
        <span className="font-semibold text-ink-soft">RentLens2026</span>
      </p>

      <p className="mt-8 text-center text-sm text-muted">
        New to RentLens?{" "}
        <Link
          href="/register"
          className="font-semibold text-forest underline decoration-ochre/60 decoration-2 underline-offset-4 transition hover:text-pine"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
