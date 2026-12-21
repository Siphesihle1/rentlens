"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Send } from "lucide-react";

export function EnquiryForm({ listingTitle, agentName }: { listingTitle: string; agentName: string }) {
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
        <p className="flex items-center gap-2 font-bold">
          <CheckCircle2 className="h-4 w-4" /> Enquiry sent (mock)
        </p>
        <p className="mt-1.5 leading-relaxed">
          {agentName} would normally reply about <span className="font-semibold">{listingTitle}</span> within a day.
          This portal is a mock, so nothing was actually sent.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="mt-3 text-xs font-bold text-emerald-800 underline"
        >
          Send another enquiry
        </button>
      </div>
    );
  }

  const inputClass =
    "h-11 w-full rounded-md border border-line bg-white px-3 text-sm font-medium text-ink placeholder:text-muted/70 focus:border-brand-mid focus:outline-none focus:ring-2 focus:ring-brand/10";

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="enquiry-name" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted">
            Your name
          </label>
          <input id="enquiry-name" name="name" required placeholder="Thandi Mokoena" className={inputClass} />
        </div>
        <div>
          <label htmlFor="enquiry-email" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted">
            Email
          </label>
          <input
            id="enquiry-email"
            name="email"
            type="email"
            required
            placeholder="you@example.co.za"
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label htmlFor="enquiry-message" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted">
          Message
        </label>
        <textarea
          id="enquiry-message"
          name="message"
          rows={3}
          defaultValue={`Hi ${agentName.split(" ")[0]}, is this property still available? I would like to arrange a viewing.`}
          className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm font-medium leading-relaxed text-ink focus:border-brand-mid focus:outline-none focus:ring-2 focus:ring-brand/10"
        />
      </div>
      <button
        type="submit"
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-accent text-sm font-bold text-white transition hover:bg-accent-dark active:scale-[0.98]"
      >
        <Send className="h-4 w-4" />
        Send enquiry (mock)
      </button>
      <p className="text-center text-[11px] leading-relaxed text-muted">
        Mock portal — enquiries are not delivered. RentLens will draft and send real enquiries in a later phase.
      </p>
    </form>
  );
}
