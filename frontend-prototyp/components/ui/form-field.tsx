"use client"

import { useEffect, useId, useRef } from "react"
import { AlertCircleIcon, CircleXIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export function focusControl(id: string): HTMLElement | null {
  const target = document.getElementById(id)
  if (!target) return null
  target.focus({ preventScroll: true })
  const container = target.closest<HTMLElement>(".s4y-field") ?? target
  container.scrollIntoView({ behavior: "smooth", block: "start" })
  return target
}

export interface FormFieldControlProps {
  id: string
  describedBy?: string
  invalid: boolean
  className: string
}

interface FormFieldProps {
  id: string
  label: string
  required?: boolean
  hint?: string
  error?: string
  className?: string
  children: (control: FormFieldControlProps) => React.ReactNode
}

export const FIELD_INPUT_BASE_CLASS =
  "min-h-11 w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink placeholder:text-slate/75 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"

/**
 * CBS-konformer Formularfeld-Wrapper:
 * Statisches Label mit Pflichtfeld-Stern (*) oben, optionaler Hilfetext
 * direkt ueber dem Eingabefeld und Fehlermeldung mit Icon darunter.
 */
export function FormField({
  id,
  label,
  required = false,
  hint,
  error,
  className,
  children,
}: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy =
    [hintId, errorId].filter(Boolean).join(" ") || undefined
  const invalid = Boolean(error)

  const controlClassName = cn(
    FIELD_INPUT_BASE_CLASS,
    invalid
      ? "border-[var(--status-danger)]"
      : "border-[var(--border-control)]"
  )

  return (
    <div className={cn("s4y-field flex flex-col gap-1.5 scroll-mt-24", className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
        {required && (
          <span
            className="ml-0.5 text-[var(--status-danger)]"
            aria-hidden="true"
          >
            *
          </span>
        )}
      </label>

      {hint && (
        <p id={hintId} className="text-xs leading-relaxed text-slate">
          {hint}
        </p>
      )}

      <div>
        {children({
          id,
          describedBy,
          invalid,
          className: controlClassName,
        })}
      </div>

      {error && (
        <p
          id={errorId}
          className="flex items-start gap-1.5 text-xs leading-relaxed font-medium text-risk-red"
        >
          <CircleXIcon
            className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
            aria-hidden="true"
          />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}

export interface ErrorSummaryItem {
  id: string
  message: string
}

export function ErrorSummary({
  errors,
  focusSignal = 0,
  title = "Bitte prüfen Sie Ihre Eingaben",
  className,
}: {
  errors: ErrorSummaryItem[]
  focusSignal?: number
  title?: string
  className?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const count = errors.length

  useEffect(() => {
    if (count > 0 && focusSignal > 0) {
      containerRef.current?.focus({ preventScroll: false })
    }
  }, [count, focusSignal])

  if (count === 0) return null

  return (
    <div
      ref={containerRef}
      role="region"
      aria-labelledby={titleId}
      tabIndex={-1}
      className={cn(
        "rounded-lg border border-[var(--status-danger)] bg-risk-red-tint/60 p-5 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircleIcon
          className="mt-0.5 size-5 shrink-0 text-[var(--status-danger)]"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-sm font-semibold text-ink">
            {title}
          </h2>
          <ul className="mt-2.5 flex list-disc flex-col gap-1.5 pl-4">
            {errors.map((item) => (
              <li key={`${item.id}-${item.message}`}>
                <a
                  href={`#${item.id}`}
                  onClick={(event) => {
                    event.preventDefault()
                    focusControl(item.id)
                  }}
                  className="text-xs font-medium text-ink underline decoration-1 underline-offset-2 hover:no-underline"
                >
                  {item.message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
