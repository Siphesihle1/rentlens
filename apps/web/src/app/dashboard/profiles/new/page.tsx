"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CircleDot,
  ClipboardList,
  HelpCircle,
  Lightbulb,
  Lock,
  MessageSquareQuote,
  RotateCcw,
  Sparkles,
  Wand2,
} from "lucide-react";
import {
  draftToFormValues,
  emptyProfileFormValues,
  type ParseDescriptionResponse,
  type ProfileFormValues,
  type SearchProfileInput,
} from "@rentlens/shared";
import { ProfileForm } from "@/components/profile/profile-form";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { ApiError, api } from "@/lib/api";
import { useToast } from "@/lib/toast";
import { useQueryParam } from "@/lib/use-query-param";
import { notifyProfilesChanged } from "@/lib/use-profiles";
import { cn } from "@/lib/cn";

const EXAMPLES = [
  {
    label: "Midrand · 2-bed · R11 000",
    text: "Find me a two-bedroom apartment or townhouse within 10 km of Midrand, below R11,000 per month. It must have a balcony or private garden and good security. Avoid complexes with recurring maintenance or water-supply complaints.",
  },
  {
    label: "Rosebank / Sandton · R14 000",
    text: "I'm looking for a pet-friendly two-bedroom apartment in Rosebank or Sandton for around R14 000 a month. Secure parking and backup power are essential, and a pool would be nice. I'd like to move in on 1 March.",
  },
  {
    label: "Bloemfontein family home · R16 500",
    text: "We need a three-bedroom family home in Bloemfontein or nearby towns, with at least two bathrooms, for no more than R16 500 per month. It must be pet friendly with a private garden. Fibre ready would be ideal.",
  },
];

const PARSING_STEPS = [
  { icon: MessageSquareQuote, label: "Reading your brief" },
  { icon: CircleDot, label: "Mapping South African locations" },
  { icon: Lock, label: "Separating must-haves from nice-to-haves" },
];

const FIELD_LABELS: Record<string, string> = {
  areas: "a search location",
  budgetMaxZar: "a maximum monthly budget",
};

function ParsingProgress() {
  return (
    <div className="rounded-3xl border border-moss/25 bg-mist p-6" role="status" aria-live="polite">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest text-ochre">
          <Sparkles className="h-5 w-5 animate-pulse" />
        </span>
        <div>
          <p className="font-display text-xl font-medium text-ink">Interpreting your brief…</p>
          <p className="text-[13px] text-muted">This usually takes about 10 seconds.</p>
        </div>
      </div>
      <ul className="mt-5 space-y-2.5">
        {PARSING_STEPS.map((step, index) => (
          <li key={step.label} className="flex items-center gap-3 text-sm font-medium text-ink-soft">
            <span
              className="grid h-7 w-7 place-items-center rounded-lg bg-surface text-moss shadow-card"
              style={{ animation: `fade-in 0.5s ease ${index * 0.5}s both` }}
            >
              <step.icon className="h-3.5 w-3.5" />
            </span>
            <span className="flex-1">{step.label}</span>
            <span className="flex gap-1">
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="h-1.5 w-1.5 animate-pulse rounded-full bg-moss/60"
                  style={{ animationDelay: `${index * 0.4 + dot * 0.15}s` }}
                />
              ))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function InterpretationCard({ result, description }: { result: ParseDescriptionResponse; description: string }) {
  const { draft, meta } = result;
  const unresolved = draft.areas.filter((a) => a.kind !== "map_area" && !a.provinceCode);
  const missingLabels = draft.missingRequiredFields.map((f) => FIELD_LABELS[f] ?? f);

  return (
    <section className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
      <div className="relative overflow-hidden bg-forest px-5 py-6 text-cream sm:px-7">
        <div className="pointer-events-none absolute inset-0 bg-dots opacity-[0.14]" />
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-ochre/20 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-ochre/20 text-ochre">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ochre">AI interpretation</p>
              <h2 className="mt-1 font-display text-[1.7rem] font-medium leading-tight text-cream">
                Here&apos;s what we understood
              </h2>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span className="rounded-full bg-cream/10 px-2.5 py-1 text-sage/80">{meta.model.split("/").pop()}</span>
            <span className="rounded-full bg-cream/10 px-2.5 py-1 text-sage/80">
              {(meta.durationMs / 1000).toFixed(1)}s
            </span>
          </div>
        </div>
        <p className="relative mt-4 max-w-3xl text-[15px] leading-relaxed text-sage/90">{draft.summary}</p>
        <blockquote className="relative mt-4 max-w-3xl border-l-2 border-ochre/60 pl-3.5 text-[13px] italic leading-relaxed text-sage/65">
          &ldquo;{description}&rdquo;
        </blockquote>
      </div>

      <div className="space-y-4 p-5 sm:p-7">
        {missingLabels.length > 0 || unresolved.length > 0 ? (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-ink/20 bg-amber-soft px-4 py-3.5 text-[13.5px] leading-relaxed text-amber-ink">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">A few things still need your input before saving</p>
              <ul className="mt-1 list-inside list-disc space-y-0.5">
                {draft.areas.length === 0 ? <li>Add at least one search area below.</li> : null}
                {draft.budgetMaxZar == null ? <li>Set your maximum monthly budget below.</li> : null}
                {unresolved.map((area) => (
                  <li key={area.label}>
                    We couldn&apos;t match <span className="font-semibold">&ldquo;{area.label}&rdquo;</span> to a South
                    African province — remove it or add the place from the list below.
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 rounded-2xl border border-moss/20 bg-mist px-4 py-3 text-[13.5px] font-medium text-forest">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-moss" />
            All required fields were found. Review everything below — nothing is saved until you confirm.
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-line bg-cream/70 p-5">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
              <Lightbulb className="h-3.5 w-3.5 text-ochre" /> Assumptions to check
            </p>
            {draft.assumptions.length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {draft.assumptions.slice(0, 5).map((assumption) => (
                  <li key={assumption} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-ink-soft">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ochre" />
                    {assumption}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
                No assumptions — everything came directly from your brief.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-line bg-cream/70 p-5">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
              <HelpCircle className="h-3.5 w-3.5 text-moss" /> Questions to confirm
            </p>
            {draft.questions.length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {draft.questions.slice(0, 5).map((q, index) => (
                  <li
                    key={`${q.field}-${index}`}
                    className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-ink-soft"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
                    <span>{q.question}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[13.5px] leading-relaxed text-muted">No open questions — the brief was clear.</p>
            )}
          </div>
        </div>

        <p className="text-[13px] leading-relaxed text-muted">
          <span className="font-semibold text-ink-soft">Edit anything below.</span> Mandatory criteria are marked and
          never relaxed automatically — if the brief was ambiguous, check that must-haves landed in the right section
          before confirming.
        </p>
      </div>
    </section>
  );
}

export default function NewProfilePage() {
  const router = useRouter();
  const { toast } = useToast();
  const modeParam = useQueryParam("mode");
  const [mode, setMode] = useState<"describe" | "form">("describe");
  const [description, setDescription] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [result, setResult] = useState<ParseDescriptionResponse | null>(null);
  const [formValues, setFormValues] = useState<ProfileFormValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (modeParam === "form" && !result) {
      setMode("form");
      setFormValues((current) => current ?? emptyProfileFormValues());
    }
  }, [modeParam, result]);

  const initialFormValues = useMemo<ProfileFormValues | null>(() => {
    if (mode === "form") return formValues ?? emptyProfileFormValues();
    return formValues;
  }, [mode, formValues]);

  function switchToForm() {
    setMode("form");
    setParseError(null);
    setFormValues(
      (current) =>
        current ?? {
          ...emptyProfileFormValues(),
          description: description.trim() ? description.trim() : null,
        },
    );
  }

  function switchToDescribe() {
    setMode("describe");
    setSaveError(null);
  }

  async function handleInterpret(event?: FormEvent) {
    event?.preventDefault();
    const text = description.trim();
    if (text.length < 15) {
      setParseError("Tell us a little more — at least 15 characters so the AI has something to work with.");
      return;
    }
    setParsing(true);
    setParseError(null);
    try {
      const data = await api.parseDescription(text);
      setResult(data);
      setFormValues({ ...draftToFormValues(data.draft), description: text });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          router.replace("/login");
          return;
        }
        setParseError(err.message);
      } else {
        setParseError("Something went wrong while interpreting your brief. Please try again or use the form.");
      }
    } finally {
      setParsing(false);
    }
  }

  async function handleSave(input: SearchProfileInput) {
    setSaving(true);
    setSaveError(null);
    try {
      const created = await api.createProfile(input);
      notifyProfilesChanged();
      toast({ title: "Search profile saved", description: `“${created.name}” is ready in your dashboard.` });
      router.push(`/dashboard?created=${created.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          router.replace("/login");
          return;
        }
        setSaveError(err.message);
        toast({ title: "Could not save profile", description: err.message, variant: "error" });
      } else {
        setSaveError("Could not save your profile. Please try again.");
      }
      setSaving(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function startOver() {
    setResult(null);
    setFormValues(null);
    setParseError(null);
    setSaveError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="space-y-7">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted transition hover:text-forest"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to overview
        </Link>
        <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-moss">New search profile</p>
            <h1 className="mt-2 font-display text-4xl font-medium leading-tight text-ink sm:text-[2.6rem]">
              {result ? "Review & confirm your profile" : "What are you looking for?"}
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
              {result
                ? "Check the interpretation, adjust anything that isn't quite right, then save. Nothing is persisted until you confirm."
                : "Describe your ideal rental in your own words and let AI structure it — or switch to the form and set every criterion yourself."}
            </p>
          </div>
        </div>
      </div>

      {/* Step indicator */}
      <ol className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-muted" aria-label="Progress">
        {[
          { label: "1. Describe or fill in", active: !result, done: Boolean(result) },
          { label: "2. Review & confirm", active: Boolean(result), done: false },
          { label: "3. Saved to dashboard", active: false, done: false },
        ].map((step, index) => (
          <li key={step.label} className="flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5",
                step.active && "border-forest bg-forest text-cream",
                step.done && "border-moss/30 bg-mist text-forest",
                !step.active && !step.done && "border-line bg-surface text-muted",
              )}
            >
              {step.done ? <CheckCircle2 className="h-3.5 w-3.5 text-moss" /> : null}
              {step.label}
            </span>
            {index < 2 ? <span className="h-px w-4 bg-line-strong sm:w-7" /> : null}
          </li>
        ))}
      </ol>

      {saveError ? (
        <div
          className="flex items-start gap-3 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3.5 text-sm font-medium text-danger"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">We couldn&apos;t save your profile</p>
            <p className="mt-0.5 text-[13px]">{saveError}</p>
          </div>
        </div>
      ) : null}

      {/* Review state */}
      {result && initialFormValues ? (
        <>
          <InterpretationCard result={result} description={description.trim()} />
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13px] font-semibold text-ink-soft">Your editable profile</p>
            <button
              type="button"
              onClick={startOver}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted transition hover:text-forest"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Start over with a new description
            </button>
          </div>
          <ProfileForm
            initialValues={initialFormValues}
            mode="create"
            submitting={saving}
            submitLabel="Confirm & save profile"
            onSubmit={handleSave}
            onCancel={startOver}
          />
        </>
      ) : mode === "describe" ? (
        <div className="space-y-5">
          {/* Mode tabs */}
          <div
            className="inline-flex rounded-full border border-line bg-surface p-1 shadow-card"
            role="tablist"
            aria-label="How to create your profile"
          >
            <button
              type="button"
              role="tab"
              aria-selected="true"
              className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-[13px] font-semibold text-cream"
            >
              <Wand2 className="h-3.5 w-3.5 text-ochre" /> Describe it
            </button>
            <button
              type="button"
              role="tab"
              aria-selected="false"
              onClick={switchToForm}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold text-ink-soft transition hover:text-forest"
            >
              <ClipboardList className="h-3.5 w-3.5" /> Use the form
            </button>
          </div>

          <form
            onSubmit={handleInterpret}
            className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-7"
            noValidate
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <label htmlFor="brief" className="font-display text-[1.45rem] font-medium text-ink">
                  Tell us about your ideal rental
                </label>
                <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
                  Include where you want to live, your monthly budget, bedrooms, must-haves and anything you want to
                  avoid. Plain language is perfect.
                </p>
              </div>
              <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-2xl bg-amber-soft text-amber-ink sm:grid">
                <MessageSquareQuote className="h-5 w-5" />
              </span>
            </div>

            <div className="mt-4">
              <Textarea
                id="brief"
                name="description"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value.slice(0, 4000));
                  if (parseError) setParseError(null);
                }}
                rows={6}
                maxLength={4000}
                placeholder="e.g. Find me a two-bedroom apartment or townhouse within 10 km of Midrand, below R11,000 per month. It must have a balcony or private garden and good security. Avoid complexes with recurring maintenance or water-supply complaints."
                invalid={Boolean(parseError)}
                disabled={parsing}
                className="min-h-44 text-[15.5px]"
              />
              <div className="mt-2 flex items-center justify-between text-xs text-muted">
                <span>Works for any of South Africa&apos;s nine provinces.</span>
                <span>{description.length} / 4000</span>
              </div>
            </div>

            {parseError ? (
              <div
                className="mt-4 flex items-start gap-3 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3.5 text-sm text-danger"
                role="alert"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="flex-1">
                  <p className="font-semibold">We couldn&apos;t interpret that brief</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed">{parseError}</p>
                  <button
                    type="button"
                    onClick={switchToForm}
                    className="mt-2 text-[13px] font-semibold underline decoration-danger/40 underline-offset-4 hover:text-danger/80"
                  >
                    Build the profile with the form instead →
                  </button>
                </div>
              </div>
            ) : null}

            <div className="mt-5">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                Need inspiration? Try an example
              </p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((example) => (
                  <button
                    key={example.label}
                    type="button"
                    disabled={parsing}
                    onClick={() => {
                      setDescription(example.text);
                      setParseError(null);
                    }}
                    className="rounded-full border border-line-strong bg-cream/60 px-3.5 py-1.5 text-[12.5px] font-semibold text-ink-soft transition hover:border-moss/40 hover:bg-cream hover:text-ink disabled:opacity-50"
                  >
                    {example.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-line pt-5 sm:flex-row sm:items-center">
              <p className="max-w-md text-xs leading-relaxed text-muted">
                Your brief is sent to our AI provider only to structure your requirements. Nothing is saved until you
                review and confirm the profile.
              </p>
              <Button type="submit" size="lg" loading={parsing} disabled={parsing || description.trim().length === 0}>
                {parsing ? "Interpreting…" : "Interpret with AI"}
                {!parsing ? <Sparkles className="h-4 w-4 text-ochre" /> : null}
              </Button>
            </div>
          </form>

          {parsing ? <ParsingProgress /> : null}

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                icon: Lock,
                title: "Mandatory stays mandatory",
                body: "“Must have” criteria are stored separately and never quietly relaxed.",
              },
              {
                icon: Lightbulb,
                title: "See the reasoning",
                body: "Every assumption and ambiguity is surfaced for you to confirm.",
              },
              {
                icon: CircleDot,
                title: "You stay in control",
                body: "The AI drafts; you edit and confirm every field before saving.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-line bg-surface p-4 shadow-card">
                <item.icon className="h-4 w-4 text-moss" />
                <p className="mt-2.5 text-[13.5px] font-semibold text-ink">{item.title}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      ) : initialFormValues ? (
        <div className="space-y-5">
          <div
            className="inline-flex rounded-full border border-line bg-surface p-1 shadow-card"
            role="tablist"
            aria-label="How to create your profile"
          >
            <button
              type="button"
              role="tab"
              aria-selected="false"
              onClick={switchToDescribe}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold text-ink-soft transition hover:text-forest"
            >
              <Wand2 className="h-3.5 w-3.5" /> Describe it
            </button>
            <button
              type="button"
              role="tab"
              aria-selected="true"
              className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-[13px] font-semibold text-cream"
            >
              <ClipboardList className="h-3.5 w-3.5 text-ochre" /> Use the form
            </button>
          </div>
          {description.trim() ? (
            <div className="flex items-start gap-3 rounded-2xl border border-line bg-cream/70 px-4 py-3 text-[13px] leading-relaxed text-muted">
              <MessageSquareQuote className="mt-0.5 h-4 w-4 shrink-0 text-moss" />
              <span>Your description is kept as the original brief on this profile.</span>
            </div>
          ) : null}
          <ProfileForm
            initialValues={initialFormValues}
            mode="create"
            submitting={saving}
            submitLabel="Save search profile"
            onSubmit={handleSave}
            onCancel={() => router.push("/dashboard")}
          />
        </div>
      ) : null}
    </div>
  );
}
