import { cn } from "@/lib/utils"

/**
 * Markenzeichen Secure4You AG.
 * Geometrisch statt Klischee-Schild: ein Siegel aus zwei Hälften –
 * die gefüllte Hälfte steht für den abgesicherten Teil, die Linie für die Zusage.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("size-8 shrink-0", className)}
    >
      <rect width="32" height="32" rx="8" fill="var(--emerald-bright)" />
      <path
        d="M16 6.5 24.5 9.6v6.6c0 5-3.6 8.6-8.5 10.3-4.9-1.7-8.5-5.3-8.5-10.3V9.6L16 6.5Z"
        fill="none"
        stroke="var(--navy)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M16 6.5v20c-4.9-1.7-8.5-5.3-8.5-10.3V9.6L16 6.5Z"
        fill="var(--navy)"
      />
    </svg>
  )
}

export function Logo({
  className,
  tone = "light",
}: {
  className?: string
  tone?: "light" | "dark"
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span
        className={cn(
          "text-[1.0625rem] leading-none font-semibold tracking-[-0.015em]",
          tone === "light" ? "text-white" : "text-ink"
        )}
      >
        Secure4You
        <span
          className={cn(
            "ml-1 text-[0.8125rem] font-medium tracking-normal",
            tone === "light" ? "text-slate-on-navy" : "text-slate"
          )}
        >
          AG
        </span>
      </span>
    </span>
  )
}
