"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  FlagIcon,
  GridIcon,
  HistoryIcon,
  LayersIcon,
  LogoutIcon,
  MenuIcon,
  SlidersIcon,
  TerminalIcon,
  CloseIcon,
} from "@/components/Icons";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: GridIcon },
  { href: "/projects", label: "Projects", icon: LayersIcon },
  { href: "/flags", label: "Feature flags", icon: SlidersIcon },
  { href: "/audit", label: "Audit trail", icon: HistoryIcon },
  { href: "/playground", label: "Evaluator", icon: TerminalIcon },
];

type AppShellProps = {
  user: { name: string; email: string };
  children: ReactNode;
};

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      setSigningOut(false);
    }
  }

  const links = (
    <nav aria-label="Primary" className="space-y-1">
      {navItems.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMenuOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition ${
              active
                ? "bg-[#e5f0ec] font-semibold text-[#0b5f59]"
                : "text-[#4d5a54] hover:bg-[#eef1ee] hover:text-[#16211d]"
            }`}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            <span>{item.label}</span>
            {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#0f766e]" />}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#f5f6f3] text-[#16211d]">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-[#e2e6e2] bg-white/95 px-4 backdrop-blur sm:px-6 lg:hidden">
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          className="rounded-md p-2 text-[#4d5a54] hover:bg-[#eef1ee]"
        >
          {menuOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0f766e] text-white">
            <FlagIcon className="h-4 w-4" />
          </span>
          <span className="font-semibold tracking-tight">Flagship</span>
        </Link>
        <span className="ml-auto font-mono text-[10px] uppercase tracking-widest text-[#7b8881]">
          Local
        </span>
      </header>

      {menuOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-30 bg-[#16211d]/30 lg:hidden"
        />
      )}

      <div className="flex">
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-[252px] flex-col border-r border-[#e2e6e2] bg-white px-4 py-6 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <Link href="/dashboard" className="mb-9 flex items-center gap-2.5 px-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0f766e] text-white">
              <FlagIcon className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-base font-semibold leading-tight tracking-tight">
                Flagship
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7b8881]">
                Decision control
              </span>
            </span>
          </Link>

          <p className="mb-2 px-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#9aa59f]">
            Workspace
          </p>
          {links}

          <div className="mt-auto space-y-3">
            <div className="rounded-lg border border-dashed border-[#ccd6d0] bg-[#f8faf8] px-3 py-3">
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#0f766e]">
                Local adapter
              </p>
              <p className="mt-1 text-xs leading-5 text-[#66736d]">
                Evaluation runs on a deterministic local hash. No external flag
                service is contacted.
              </p>
            </div>
            <div className="flex items-center gap-2.5 border-t border-[#eef1ee] px-1 pt-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#dcebe5] text-xs font-semibold text-[#0b5f59]">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium">{user.name}</span>
                <span className="block truncate text-[11px] text-[#7b8881]">{user.email}</span>
              </span>
              <button
                type="button"
                onClick={signOut}
                disabled={signingOut}
                aria-label="Sign out"
                title="Sign out"
                className="rounded-md p-1.5 text-[#66736d] hover:bg-[#eef1ee] hover:text-[#16211d] disabled:opacity-50"
              >
                <LogoutIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-7 sm:px-7 lg:px-10 lg:py-9">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
