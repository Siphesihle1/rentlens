import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";

const controlBase =
  "w-full rounded-xl border bg-surface text-[15px] text-ink placeholder:text-muted/55 shadow-[inset_0_1px_2px_rgba(20,35,28,0.03)] transition focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60";

export const inputClass = (error?: boolean) =>
  cn(
    controlBase,
    "h-12 px-4",
    error
      ? "border-danger/60 focus:border-danger focus:ring-danger/10"
      : "border-line-strong hover:border-line-strong focus:border-moss focus:ring-moss/10",
  );

export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional,
  children,
  className,
  action,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="flex items-center gap-2 text-sm font-semibold text-ink">
          {label}
          {optional ? <span className="text-xs font-medium text-muted">Optional</span> : null}
        </label>
        {action}
      </div>
      {children}
      {error ? (
        <p className="flex items-start gap-1.5 text-[13px] font-medium text-danger" role="alert">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="text-[13px] leading-relaxed text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...props }, ref) {
    return (
      <input ref={ref} className={cn(inputClass(invalid), className)} aria-invalid={invalid || undefined} {...props} />
    );
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(
  function Select({ className, invalid, children, ...props }, ref) {
    return (
      <select
        ref={ref}
        className={cn(inputClass(invalid), "appearance-none bg-[length:0] pr-9", className)}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2367746d' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "right 0.9rem center",
        }}
        aria-invalid={invalid || undefined}
        {...props}
      >
        {children}
      </select>
    );
  },
);

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ className, invalid, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(inputClass(invalid), "h-auto min-h-28 resize-y px-4 py-3 leading-relaxed", className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
});
