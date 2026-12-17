import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatTodayLabel,
  greetingLabel,
} from "@/features/home/components/welcome-helpers";

export type WelcomeHeroProps = {
  firstName: string;
  isAdmin: boolean;
  canBookAppointment: boolean;
  canCreateClient: boolean;
  canRegisterCase: boolean;
  canAddPayment: boolean;
};

export function WelcomeHero({
  firstName,
  isAdmin,
  canBookAppointment,
  canCreateClient,
  canRegisterCase,
  canAddPayment,
}: WelcomeHeroProps) {
  const actions = [
    canBookAppointment && { href: "/appointments?new=1", label: "Book appointment" },
    canCreateClient && { href: "/clients?new=1", label: "New client" },
    canRegisterCase && { href: "/cases?new=1", label: "Register case" },
    canAddPayment && { href: "/accounts?new=1", label: "Add payment" },
  ].filter((a): a is { href: string; label: string } => Boolean(a));

  return (
    <div
      className="relative animate-rise-in overflow-hidden rounded-2xl border border-brand/30 text-brand-foreground shadow-md shadow-brand/15"
      style={{ backgroundColor: "var(--brand)" }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-gold/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-gold/60 to-transparent"
      />
      <div className="relative px-4 py-5 sm:px-6 sm:py-6 md:px-7 md:py-7">
        <div className="relative flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm text-white/70">{formatTodayLabel()}</p>
              <span className="rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white/90">
                {isAdmin ? "Admin office board" : "My day"}
              </span>
            </div>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl md:text-3xl">
              {greetingLabel()}
              {firstName ? `, ${firstName}` : ""}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/75">
              {isAdmin
                ? "Act on blockers, then scan today’s schedule and who’s in."
                : "Your schedule for today — appointments, hearings, and attendance."}
            </p>
          </div>

          {actions.length ? (
            <div className="grid w-full shrink-0 grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center lg:justify-end">
              {actions.map((a, i) => (
                <Button
                  key={a.href}
                  asChild
                  size="sm"
                  variant={i === 0 ? "on-brand-solid" : "on-brand"}
                  className={
                    i === 0 && actions.length % 2 === 1
                      ? "col-span-2 w-full sm:w-auto"
                      : "w-full sm:w-auto"
                  }
                >
                  <Link href={a.href}>
                    <Plus className="size-4" />
                    {a.label}
                  </Link>
                </Button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
