import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "amber" | "dark";
type Size = "sm" | "md" | "lg" | "icon";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-forest text-cream hover:bg-pine shadow-[0_10px_24px_-14px_rgba(18,58,44,0.9)] disabled:hover:bg-forest",
  dark: "bg-pine text-cream hover:bg-forest shadow-[0_10px_24px_-14px_rgba(11,42,32,0.9)]",
  secondary: "bg-sage text-forest hover:bg-[#cde0d3]",
  outline: "border border-line-strong bg-surface text-ink hover:border-moss/50 hover:bg-cream",
  ghost: "text-ink-soft hover:bg-forest/[0.06] hover:text-forest",
  danger: "border border-danger/15 bg-danger-soft text-danger hover:bg-danger hover:text-white",
  amber: "bg-ochre text-pine hover:bg-[#d5932e] shadow-[0_10px_24px_-14px_rgba(224,161,60,0.9)]",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 gap-1.5 px-3.5 text-[13px]",
  md: "h-11 gap-2 px-5 text-sm",
  lg: "h-13 gap-2.5 px-7 text-[15px]",
  icon: "h-10 w-10 p-0",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", loading = false, disabled, children, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex select-none items-center justify-center whitespace-nowrap rounded-full font-semibold transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
});
