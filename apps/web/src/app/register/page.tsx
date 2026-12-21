"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { registerRequestSchema } from "@rentlens/shared";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const passwordChecks = useMemo(
    () => [
      { label: "8+ characters", ok: password.length >= 8 },
      { label: "A letter", ok: /[A-Za-z]/.test(password) },
      { label: "A number", ok: /\d/.test(password) },
    ],
    [password],
  );

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    const parsed = registerRequestSchema.safeParse({ name, email, password });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "_root");
        if (!errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      return;
    }
    setSubmitting(true);
    try {
      await api.register(parsed.data);
      await refresh();
      router.replace("/dashboard?welcome=1");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fields) {
          const errors: Record<string, string> = {};
          for (const [key, messages] of Object.entries(err.fields)) {
            if (messages[0]) errors[key] = messages[0];
          }
          setFieldErrors(errors);
        }
      } else {
        setError("Something went wrong. Please try again.");
      }
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Create your account"
      title="Let's find your next home"
      subtitle="Set up a RentLens account to turn a messy rental brief into clear, persistent search criteria."
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error ? (
          <div
            className="rounded-2xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
            role="alert"
          >
            {error}
          </div>
        ) : null}

        <Field label="Full name" htmlFor="name" error={fieldErrors.name}>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              id="name"
              name="name"
              autoComplete="name"
              placeholder="Thandi Mokoena"
              className="pl-10"
              value={name}
              onChange={(e) => setName(e.target.value)}
              invalid={Boolean(fieldErrors.name)}
              required
            />
          </div>
        </Field>

        <Field label="Email address" htmlFor="email" error={fieldErrors.email}>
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
              invalid={Boolean(fieldErrors.email)}
              required
            />
          </div>
        </Field>

        <Field label="Password" htmlFor="password" error={fieldErrors.password}>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a password"
              className="pl-10 pr-11"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              invalid={Boolean(fieldErrors.password)}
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

        <div className="flex flex-wrap gap-2">
          {passwordChecks.map((check) => (
            <span
              key={check.label}
              className={
                check.ok
                  ? "inline-flex items-center gap-1.5 rounded-full bg-sage px-2.5 py-1 text-[11px] font-semibold text-forest"
                  : "inline-flex items-center gap-1.5 rounded-full bg-forest/[0.05] px-2.5 py-1 text-[11px] font-semibold text-muted"
              }
            >
              <span
                className={check.ok ? "h-1.5 w-1.5 rounded-full bg-moss" : "h-1.5 w-1.5 rounded-full bg-muted/40"}
              />
              {check.label}
            </span>
          ))}
        </div>

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          Create account
          <ArrowRight className="h-4 w-4" />
        </Button>

        <p className="text-center text-xs leading-relaxed text-muted">
          By creating an account you agree that RentLens stores your search profiles and preferences to run your rental
          search. Your private notes and messages stay yours.
        </p>
      </form>

      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-forest underline decoration-ochre/60 decoration-2 underline-offset-4 transition hover:text-pine"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
