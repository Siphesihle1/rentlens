"use client";

import { Check, Lock } from "lucide-react";
import { AMENITIES, AMENITY_GROUPS } from "@rentlens/shared";
import { cn } from "@/lib/cn";

export function AmenityPicker({
  selected,
  onToggle,
  lockedCodes,
  tone = "forest",
  lockedHint = "Already a mandatory requirement",
}: {
  selected: string[];
  onToggle: (code: string) => void;
  lockedCodes?: string[];
  tone?: "forest" | "amber";
  lockedHint?: string;
}) {
  const locked = new Set(lockedCodes ?? []);
  const selectedSet = new Set(selected);

  return (
    <div className="space-y-5">
      {AMENITY_GROUPS.map((group) => {
        const items = AMENITIES.filter((a) => a.group === group.code);
        return (
          <div key={group.code}>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{group.label}</p>
            <div className="flex flex-wrap gap-2">
              {items.map((amenity) => {
                const isSelected = selectedSet.has(amenity.code);
                const isLocked = !isSelected && locked.has(amenity.code);
                return (
                  <button
                    key={amenity.code}
                    type="button"
                    aria-pressed={isSelected}
                    disabled={isLocked}
                    title={isLocked ? lockedHint : undefined}
                    onClick={() => onToggle(amenity.code)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-all duration-150 active:scale-[0.97]",
                      isSelected &&
                        tone === "forest" &&
                        "border-forest bg-forest text-cream shadow-[0_6px_14px_-8px_rgba(18,58,44,0.8)]",
                      isSelected && tone === "amber" && "border-ochre/70 bg-amber-soft text-amber-ink",
                      !isSelected &&
                        !isLocked &&
                        "border-line-strong bg-surface text-ink-soft hover:border-moss/50 hover:bg-cream hover:text-ink",
                      isLocked && "cursor-not-allowed border-line bg-cream/60 text-muted/60",
                    )}
                  >
                    {isSelected ? (
                      <Check
                        className={cn("h-3.5 w-3.5", tone === "forest" ? "text-ochre" : "text-amber-ink")}
                        strokeWidth={3}
                      />
                    ) : isLocked ? (
                      <Lock className="h-3 w-3" />
                    ) : null}
                    {amenity.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
