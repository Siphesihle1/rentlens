"use client";

import { useState, type KeyboardEvent } from "react";
import { Check, Plus, X } from "lucide-react";
import { DEALBREAKERS, DEALBREAKER_GROUPS, normalizeDealbreaker, type Dealbreaker } from "@rentlens/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/cn";

export function DealbreakersEditor({
  selected,
  onChange,
}: {
  selected: Dealbreaker[];
  onChange: (list: Dealbreaker[]) => void;
}) {
  const [customText, setCustomText] = useState("");
  const selectedByCode = new Map(selected.map((d) => [d.code, d]));

  function toggleCatalog(code: string) {
    if (selectedByCode.has(code)) {
      onChange(selected.filter((d) => d.code !== code));
    } else {
      const entry = DEALBREAKERS.find((d) => d.code === code);
      if (entry) onChange([...selected, { code: entry.code, label: entry.label, kind: entry.kind }]);
    }
  }

  function addCustom() {
    const label = customText.trim();
    if (!label) return;
    const dealbreaker = normalizeDealbreaker({ label });
    if (!dealbreaker) return;
    const exists = selected.some(
      (d) => d.label.toLowerCase() === dealbreaker.label.toLowerCase() || d.code === dealbreaker.code,
    );
    if (!exists) onChange([...selected, dealbreaker]);
    setCustomText("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      addCustom();
    }
  }

  const customSelected = selected.filter((d) => d.code.startsWith("custom:") || d.kind === "custom");

  return (
    <div className="space-y-5">
      {DEALBREAKER_GROUPS.map((group) => (
        <div key={group.kind}>
          <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{group.label}</p>
            <p className="text-xs text-muted/80">{group.description}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {DEALBREAKERS.filter((d) => d.kind === group.kind).map((item) => {
              const isSelected = selectedByCode.has(item.code);
              return (
                <button
                  key={item.code}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleCatalog(item.code)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-all duration-150 active:scale-[0.97]",
                    isSelected
                      ? "border-clay/60 bg-clay-soft text-clay shadow-[0_6px_14px_-8px_rgba(192,96,58,0.7)]"
                      : "border-line-strong bg-surface text-ink-soft hover:border-clay/40 hover:bg-cream hover:text-ink",
                  )}
                >
                  {isSelected ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Something else?</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g. No ground-floor units facing the street"
            maxLength={110}
            aria-label="Add your own dealbreaker"
          />
          <Button
            type="button"
            variant="outline"
            onClick={addCustom}
            disabled={!customText.trim()}
            className="shrink-0"
          >
            <Plus className="h-4 w-4" /> Add
          </Button>
        </div>
        {customSelected.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {customSelected.map((item) => (
              <span
                key={item.code}
                className="inline-flex items-center gap-1.5 rounded-full border border-clay/50 bg-clay-soft px-3 py-1.5 text-[13px] font-semibold text-clay"
              >
                {item.label}
                <button
                  type="button"
                  onClick={() => onChange(selected.filter((d) => d.code !== item.code))}
                  className="rounded-full p-0.5 transition hover:bg-clay/15"
                  aria-label={`Remove ${item.label}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
