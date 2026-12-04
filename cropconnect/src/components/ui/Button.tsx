import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "harvest" | "danger" | "white";
type Size = "sm" | "md" | "lg" | "icon";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-forest text-white shadow-[0_10px_24px_-14px_rgba(23,77,43,0.8)] hover:bg-[#123d22] active:translate-y-px",
  secondary:
    "border border-forest/20 bg-white text-forest hover:border-leaf/50 hover:bg-mist/50 active:translate-y-px",
  ghost: "text-forest hover:bg-forest/5 active:translate-y-px",
  harvest:
    "bg-harvest text-[#3a2b00] shadow-[0_10px_24px_-14px_rgba(244,197,66,0.9)] hover:bg-[#e8b72e] active:translate-y-px",
  danger: "bg-red-600 text-white hover:bg-red-700 active:translate-y-px",
  white: "bg-white text-forest shadow-card hover:bg-mist/60 active:translate-y-px"
};

const SIZES: Record<Size, string> = {
  sm: "h-9 px-3.5 text-xs",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-[15px]",
  icon: "h-10 w-10"
};

type ButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  full?: boolean;
  className?: string;
  href?: string;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  full = false,
  className,
  href,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const classes = cn(
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-leaf/20 disabled:cursor-not-allowed disabled:opacity-60",
    VARIANTS[variant],
    SIZES[size],
    full && "w-full",
    className
  );

  const content = (
    <>
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={classes} aria-busy={loading || undefined}>
        {content}
      </Link>
    );
  }

  return (
    <button className={classes} disabled={disabled || loading} {...props}>
      {content}
    </button>
  );
}
