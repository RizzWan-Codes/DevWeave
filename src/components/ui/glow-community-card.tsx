import * as React from "react";
import { cn } from "@/lib/utils";

export interface GlowCommunityCardProps {
  index: number;
  name: string;
  topic: string;
  tagline: string;
  technologies: readonly string[];
  accentHex?: string;
  className?: string;
}

/**
 * Reproduces the signature dark-middle, glowing-bottom-rim card aesthetic from
 * PeakChart using GPU-accelerated CSS gradients and masked grid lines so 12+
 * community cards render smoothly at 60fps.
 */
export function GlowCommunityCard({
  index,
  name,
  topic,
  tagline,
  technologies,
  accentHex = "#4f8ef7",
  className,
}: GlowCommunityCardProps) {
  return (
    <div
      className={cn(
        "group relative flex min-h-[248px] flex-col justify-between overflow-hidden rounded-[26px] p-6 transition-transform duration-200 hover:-translate-y-1",
        className
      )}
      style={{
        backgroundColor: "#06080c",
        border: `1px solid color-mix(in srgb, ${accentHex} 24%, rgba(255,255,255,0.08))`,
        boxShadow: [
          `0 18px 42px -18px color-mix(in srgb, ${accentHex} 38%, transparent)`,
          `inset 0 -28px 46px -22px color-mix(in srgb, ${accentHex} 45%, transparent)`,
          `inset 0 -8px 16px -6px color-mix(in srgb, ${accentHex} 78%, transparent)`,
          `inset 0 -1.5px 3px 0px color-mix(in srgb, ${accentHex} 60%, #eaffff)`,
        ].join(", "),
      }}
    >
      {/* Top atmospheric tint + bottom luminous bloom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: [
            `radial-gradient(95% 55% at 50% 108%, color-mix(in srgb, ${accentHex} 34%, transparent) 0%, transparent 70%)`,
            `radial-gradient(75% 45% at 75% -10%, color-mix(in srgb, ${accentHex} 18%, transparent) 0%, transparent 65%)`,
          ].join(", "),
        }}
      />

      {/* Subtle fading lower-center grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-36 opacity-40"
        style={{
          backgroundImage: [
            `linear-gradient(to right, color-mix(in srgb, ${accentHex} 24%, transparent) 1px, transparent 1px)`,
            `linear-gradient(to bottom, color-mix(in srgb, ${accentHex} 24%, transparent) 1px, transparent 1px)`,
          ].join(", "),
          backgroundSize: "26px 26px",
          maskImage:
            "radial-gradient(85% 95% at 50% 95%, rgba(0,0,0,0.95) 0%, transparent 78%)",
          WebkitMaskImage:
            "radial-gradient(85% 95% at 50% 95%, rgba(0,0,0,0.95) 0%, transparent 78%)",
        }}
      />

      {/* Top row: subtle index + topic */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-medium text-ink-muted">
          /{String(index + 1).padStart(2, "0")}
        </span>
        <span
          className="rounded-full px-2.5 py-1 font-mono text-[10px] font-medium tracking-wide"
          style={{
            backgroundColor: "rgba(255,255,255,0.08)",
            color: `color-mix(in srgb, ${accentHex} 35%, #e8eefc)`,
          }}
        >
          {topic}
        </span>
      </div>

      {/* Center: Community Name + Tagline */}
      <div className="relative z-10 my-5">
        <h3 className="font-display text-xl font-semibold tracking-tight text-ink">
          {name}
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
          {tagline}
        </p>
      </div>

      {/* Bottom: Tech stack pills */}
      <div className="relative z-10 flex flex-wrap gap-1.5">
        {technologies.map((tech) => (
          <span
            key={tech}
            className="rounded-md border border-white/10 bg-black/45 px-2.5 py-1 font-mono text-[10px] text-ink-secondary backdrop-blur-sm"
          >
            {tech}
          </span>
        ))}
      </div>
    </div>
  );
}
