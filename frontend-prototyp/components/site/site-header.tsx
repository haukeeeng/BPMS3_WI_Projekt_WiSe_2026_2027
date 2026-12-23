"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  LifeBuoyIcon,
  MailIcon,
  MenuIcon,
  ShieldAlertIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Logo } from "@/components/brand/logo"
import { CustomerAuthControls } from "@/components/site/customer-auth-controls"
import { RoleSwitcher } from "@/components/site/role-switcher"
import { ThemeToggle } from "@/components/site/theme-toggle"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { BACKEND_SLOTS } from "@/lib/backend-slots"
import { NAV_ITEMS, isActivePath } from "@/lib/nav"
import type { OpenUserTaskItem, PrototypMailItem, PrototypVertragItem } from "@/lib/prototyp-types"
import { openSupportModal } from "@/lib/support-modal-bus"
import { cn } from "@/lib/utils"

export function SiteHeader() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [openApprovalCount, setOpenApprovalCount] = useState(0)
  const [unreadMailsCount, setUnreadMailsCount] = useState(0)
  const prevStatusMap = useRef<Map<number, string>>(new Map())
  const initialized = useRef(false)

  const pollNotifications = useCallback(async () => {
    try {
      const [vRes, tRes, mRes] = await Promise.all([
        fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}`, { cache: "no-store" }),
        fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.tasksPath}`, { cache: "no-store" }),
        fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.mailsPath}`, { cache: "no-store" }),
      ])

      if (tRes.ok) {
        const tasks = (await tRes.json()) as OpenUserTaskItem[]
        const approvals = tasks.filter((t) => t.elementId === "Activity_01d20g3").length
        setOpenApprovalCount(approvals)
      }

      if (mRes.ok) {
        const mails = (await mRes.json()) as PrototypMailItem[]
        setUnreadMailsCount(mails.filter((m) => !m.gelesen).length)
      }

      if (vRes.ok) {
        const contracts = (await vRes.json()) as PrototypVertragItem[]
        contracts.forEach((c) => {
          const prev = prevStatusMap.current.get(c.vertragsId)
          if (initialized.current && prev && prev !== c.vertragsstatus) {
            if (c.vertragsstatus === "AKTIVIERT") {
              toast.success(`Vertrag S4Y-${c.vertragsId} aktiviert`, {
                description: "Police und Aktivierungs-E-Mail liegen im Postfach bereit.",
              })
            } else if (c.vertragsstatus === "ABGELEHNT") {
              toast.warning(`Antrag S4Y-${c.vertragsId} abgelehnt`, {
                description: c.ablehnungsgrund || "Begründung im Postfach einsehbar.",
              })
            } else if (c.vertragsstatus === "DEAKTIVIERT") {
              toast.info(`Vertrag S4Y-${c.vertragsId} deaktiviert`, {
                description: "Stornierungs- bzw. Kündigungsbestätigung im Postfach.",
              })
            }
          }
          prevStatusMap.current.set(c.vertragsId, c.vertragsstatus)
        })
        initialized.current = true
      }
    } catch {
      // Backend noch nicht gestartet – still ignorieren
    }
  }, [])

  useEffect(() => {
    const first = setTimeout(() => {
      void pollNotifications()
    }, 200)
    const timer = setInterval(() => {
      void pollNotifications()
    }, 4000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [pollNotifications])

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-md">
      <div className="wrap flex h-[67px] items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 outline-none">
            <Logo tone="dark" />
            <span className="hidden rounded-full bg-emerald-tint px-2 py-0.5 font-mono text-[0.65rem] font-semibold tracking-wider text-emerald-tint-fg uppercase xl:inline-block">
              BPMS 3
            </span>
          </Link>

          <nav aria-label="Hauptnavigation" className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map((item) => {
              const active = isActivePath(pathname, item.href)
              const badge =
                item.href === "/dashboard" && openApprovalCount > 0
                  ? openApprovalCount
                  : item.href === "/postfach" && unreadMailsCount > 0
                    ? unreadMailsCount
                    : null
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-emerald-tint text-emerald-tint-fg"
                      : "text-slate hover:bg-tint hover:text-ink"
                  )}
                >
                  <span>{item.label}</span>
                  {badge !== null && (
                    <span
                      className={cn(
                        "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[0.6875rem] leading-none font-semibold",
                        item.href === "/dashboard"
                          ? "bg-risk-amber-tint text-ink"
                          : "bg-emerald text-white"
                      )}
                    >
                      {badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => openSupportModal()}
            className="hidden gap-1.5 text-slate hover:text-ink md:inline-flex"
          >
            <LifeBuoyIcon className="size-4" />
            <span>Support</span>
          </Button>

          <div className="hidden sm:block">
            <RoleSwitcher />
          </div>

          <ThemeToggle />

          <div className="hidden sm:block">
            <CustomerAuthControls surface="header" />
          </div>

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  className="lg:hidden"
                  aria-label="Menü öffnen"
                />
              }
            >
              <MenuIcon className="size-4" />
            </SheetTrigger>
            <SheetContent side="right" className="w-80 p-5">
              <SheetHeader className="pb-4 text-left">
                <SheetTitle>Secure4You BPMS 3 Prototyp</SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-2">
                {NAV_ITEMS.map((item) => {
                  const active = isActivePath(pathname, item.href)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium",
                        active ? "bg-emerald-tint text-emerald-tint-fg" : "text-ink hover:bg-tint"
                      )}
                    >
                      <span>{item.label}</span>
                      {item.href === "/dashboard" && openApprovalCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-risk-amber-tint px-2 py-0.5 font-mono text-xs">
                          <ShieldAlertIcon className="size-3" />
                          {openApprovalCount}
                        </span>
                      )}
                      {item.href === "/postfach" && unreadMailsCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-tint px-2 py-0.5 font-mono text-xs text-emerald-tint-fg">
                          <MailIcon className="size-3" />
                          {unreadMailsCount}
                        </span>
                      )}
                    </Link>
                  )
                })}
                <Button
                  type="button"
                  variant="outline"
                  className="mt-3 justify-start gap-2"
                  onClick={() => {
                    setMenuOpen(false)
                    openSupportModal()
                  }}
                >
                  <LifeBuoyIcon className="size-4" />
                  Support-Ticket starten
                </Button>
                <div className="mt-3 border-t border-line pt-3">
                  <RoleSwitcher />
                </div>
                <div className="mt-2">
                  <CustomerAuthControls surface="sheet" onAction={() => setMenuOpen(false)} />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
