import { cn } from "@/lib/utils";

interface TickMeterProps {
  total?: number;
  filled: number;
  tone?: "accent" | "warm" | "emerald" | "ink";
  className?: string;
}

export function TickMeter({
  total = 28,
  filled,
  tone = "accent",
  className,
}: TickMeterProps) {
  const clampedFilled = Math.max(0, Math.min(total, Math.round(filled)));

  const activeColor = {
    accent: "bg-accent",
    warm: "bg-accent-warm",
    emerald: "bg-accent-emerald",
    ink: "bg-ink",
  }[tone];

  return (
    <div
      className={cn("flex items-center gap-[3px] h-4", className)}
      aria-hidden="true"
    >
      {Array.from({ length: total }).map((_, idx) => (
        <span
          key={idx}
          className={cn(
            "w-[2.5px] h-full rounded-[1px] transition-colors",
            idx < clampedFilled ? activeColor : "bg-border"
          )}
        />
      ))}
    </div>
  );
}
