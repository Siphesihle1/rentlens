"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bookmark, CalendarDays, LayoutDashboard, LogOut, Menu, MessageSquare, Plus, Search, X } from "lucide-react";
import { formatZar } from "@rentlens/shared";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/cn";
import { useAuth } from "@/lib/auth-context";
import { useProfiles } from "@/lib/use-profiles";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/search", label: "Search results", icon: Search },
  { href: "/dashboard/shortlist", label: "Shortlist", icon: Bookmark },
  { href: "/dashboard/enquiries", label: "Enquiries", icon: MessageSquare },
  { href: "/dashboard/viewings", label: "Viewings", icon: CalendarDays },
];

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "RL";
  return `${parts[0]![0] ?? ""}${parts.length > 1 ? (parts[parts.length - 1]![0] ?? "") : ""}`.toUpperCase();
}

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper">
      <div className="flex flex-col items-center gap-4 animate-fade-in">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-forest">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-cream/25 border-t-ochre" />
        </div>
        <p className="text-sm font-medium text-muted">Opening your workspace…</p>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { profiles } = useProfiles();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  if (loading || !user) return <LoadingScreen />;

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    router.replace("/login");
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const sidebar = (
    <div className="flex h-full flex-col bg-pine text-cream">
      <div className="flex items-center justify-between px-5 pb-6 pt-5">
        <Logo variant="light" href="/dashboard" showTagline />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-full p-2 text-sage/70 transition hover:bg-cream/10 hover:text-cream lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4 scrollbar-thin" aria-label="Dashboard navigation">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-sage/45">Workspace</p>
        <ul className="space-y-1">
          {NAV.map((item) => {
            const active = isActive(item.href, item.exact);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                    active
                      ? "bg-cream/12 text-cream shadow-[inset_0_0_0_1px_rgba(251,248,242,0.08)]"
                      : "text-sage/75 hover:bg-cream/[0.07] hover:text-cream",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <item.icon
                    className={cn(
                      "h-[18px] w-[18px] shrink-0",
                      active ? "text-ochre" : "text-sage/55 group-hover:text-ochre",
                    )}
                  />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-7 flex items-center justify-between px-3 pb-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sage/45">Search profiles</p>
          <span className="rounded-full bg-cream/10 px-2 py-0.5 text-[10px] font-bold text-sage/70">
            {profiles?.length ?? 0}
          </span>
        </div>

        {profiles && profiles.length > 0 ? (
          <ul className="space-y-0.5">
            {profiles.map((profile) => {
              const active = pathname === `/dashboard/profiles/${profile.id}`;
              return (
                <li key={profile.id}>
                  <Link
                    href={`/dashboard/profiles/${profile.id}`}
                    className={cn(
                      "block rounded-xl px-3 py-2.5 transition",
                      active ? "bg-cream/12 text-cream" : "text-sage/75 hover:bg-cream/[0.07] hover:text-cream",
                    )}
                  >
                    <span className="block truncate text-[13px] font-semibold">{profile.name}</span>
                    <span className="mt-0.5 block text-[11px] font-medium text-sage/50">
                      {formatZar(profile.budgetMaxZar)} / month · {profile.areas.length} area
                      {profile.areas.length === 1 ? "" : "s"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-3 py-2 text-xs leading-relaxed text-sage/45">
            No profiles yet. Start with a brief in your own words.
          </p>
        )}

        <Link
          href="/dashboard/profiles/new"
          className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-dashed border-cream/20 px-3 py-2.5 text-[13px] font-semibold text-sage/80 transition hover:border-ochre/60 hover:bg-cream/[0.05] hover:text-cream"
        >
          <Plus className="h-4 w-4 text-ochre" />
          New search profile
        </Link>
      </nav>

      <div className="border-t border-cream/10 p-3">
        <div className="flex items-center gap-3 rounded-2xl bg-cream/[0.06] p-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ochre text-xs font-bold text-pine">
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-cream">{user.name}</p>
            <p className="truncate text-[11px] text-sage/55">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-full p-2 text-sage/60 transition hover:bg-cream/10 hover:text-cream disabled:opacity-50"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[17rem] lg:block">{sidebar}</aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/90 px-4 py-3 backdrop-blur lg:hidden">
        <Logo href="/dashboard" />
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="rounded-full border border-line-strong bg-surface p-2.5 text-ink transition hover:bg-cream"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-pine/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation overlay"
          />
          <div className="absolute inset-y-0 left-0 w-[18rem] max-w-[86vw] animate-fade-in shadow-pop">{sidebar}</div>
        </div>
      ) : null}

      <main className="lg:pl-[17rem]">
        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:px-10 lg:py-10">{children}</div>
      </main>
    </div>
  );
}
