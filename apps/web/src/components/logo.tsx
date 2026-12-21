import Link from "next/link";
import { cn } from "@/lib/cn";

export function LensMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("h-9 w-9", className)} aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#123A2C" />
      <circle cx="18" cy="20.5" r="8.5" fill="none" stroke="#F5F1E8" strokeWidth="2.4" />
      <path d="M24.5 13.5c4.2 1.4 7.3 4.8 8.2 9" fill="none" stroke="#E0A13C" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="18" cy="20.5" r="3.1" fill="#E0A13C" />
    </svg>
  );
}

export function Logo({
  href = "/",
  variant = "dark",
  className,
  showTagline = false,
}: {
  href?: string;
  variant?: "dark" | "light";
  className?: string;
  showTagline?: boolean;
}) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5", className)} aria-label="RentLens home">
      <LensMark className="transition-transform duration-300 group-hover:-rotate-6" />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[1.35rem] font-semibold tracking-tight",
            variant === "light" ? "text-cream" : "text-ink",
          )}
        >
          Rent<span className={variant === "light" ? "text-ochre" : "text-moss"}>Lens</span>
        </span>
        {showTagline ? (
          <span
            className={cn(
              "mt-1 text-[10px] font-semibold uppercase tracking-[0.18em]",
              variant === "light" ? "text-sage/70" : "text-muted",
            )}
          >
            Rental intelligence
          </span>
        ) : null}
      </span>
    </Link>
  );
}
