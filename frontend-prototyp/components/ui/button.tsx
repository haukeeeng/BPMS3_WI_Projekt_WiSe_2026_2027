import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

/*
 * CBS Design System v2.0.1 Button (Kapsel-Form, Touch-Mindesthoehe 44px unter 64em):
 * - Kapsel-Radius (rounded-full) fuer alle Aktionen
 * - spot-Variante fuer die eine zentrale Hauptaktion pro Ansicht
 * - deaktivierte Buttons ohne Opacity-Verlust (gestrichelter Rahmen, >= 4.5:1 Kontrast)
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap outline-none select-none transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-out-strong focus-visible:ring-3 focus-visible:ring-ring/40 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-px active:not-aria-[haspopup]:scale-[0.97] disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-dashed disabled:border-line-strong disabled:bg-tint disabled:text-slate aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-rest hover:bg-emerald-deep",
        spot:
          "bg-spot text-spot-ink shadow-rest hover:shadow-raised",
        outline:
          "border-line-strong bg-surface text-ink hover:bg-tint aria-expanded:bg-tint",
        secondary:
          "bg-emerald-tint text-emerald-tint-fg hover:bg-[color-mix(in_oklab,var(--emerald-tint),var(--surface)_18%)] aria-expanded:bg-emerald-tint",
        bright:
          "bg-emerald-bright text-[var(--accent-secondary-ink)] shadow-rest hover:bg-[color-mix(in_oklab,var(--emerald-bright),var(--tile-deep-fg)_18%)]",
        ghost:
          "text-ink hover:bg-tint aria-expanded:bg-tint",
        inverse:
          "border-white/30 bg-transparent text-white hover:border-white/55 hover:bg-white/10",
        destructive:
          "bg-risk-red-tint text-risk-red hover:bg-[color-mix(in_oklab,var(--risk-red-tint),var(--risk-red)_12%)] focus-visible:ring-destructive/20",
        link: "text-emerald underline-offset-4 hover:underline",
      },
      size: {
        default:
          "min-h-11 gap-2 px-4 lg:min-h-10 lg:h-10 has-data-[icon=inline-end]:pr-3.5 has-data-[icon=inline-start]:pl-3.5",
        xs: "min-h-11 gap-1 px-2.5 text-xs lg:min-h-6 lg:h-6 [&_svg:not([class*='size-'])]:size-3",
        sm: "min-h-11 gap-1.5 px-3.5 text-[0.8125rem] lg:min-h-8 lg:h-8 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "min-h-11 h-12 gap-2 px-6 text-[0.9375rem] has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5",
        icon: "min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 lg:size-9",
        "icon-xs": "min-h-11 min-w-11 lg:min-h-6 lg:min-w-6 lg:size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "min-h-11 min-w-11 lg:min-h-8 lg:min-w-8 lg:size-8",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
