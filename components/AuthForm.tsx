"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BoltIcon, ChartIcon, FlagIcon, SlidersIcon } from "@/components/Icons";

type AuthFormProps = { mode: "login" | "register" };

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isRegister = mode === "register";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const payload = isRegister
      ? {
          name: String(form.get("name") ?? ""),
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        }
      : {
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        };

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen bg-[#f5f6f3] text-[#16211d]">
      <section className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-[#123b36] px-12 py-12 text-[#e8f2ee] lg:flex">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#d8f0e6] text-[#123b36]">
            <FlagIcon className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Flagship</span>
        </div>

        <div className="max-w-md">
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.18em] text-[#8fc5b5]">
            Feature decision control
          </p>
          <h2 className="text-4xl font-semibold leading-[1.12] tracking-tight">
            Ship changes when you mean to, to who you mean to.
          </h2>
          <p className="mt-5 text-sm leading-6 text-[#b6d2c8]">
            One place for rollouts, targeting rules and the evidence behind every
            decision.
          </p>

          <ul className="mt-10 space-y-5">
            <li className="flex items-start gap-3">
              <SlidersIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#8fc5b5]" />
              <div>
                <p className="text-sm font-medium">Targeted by attribute</p>
                <p className="mt-0.5 text-xs leading-5 text-[#a9c8bd]">
                  Plan, country or email — in a precedence you control.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <BoltIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#8fc5b5]" />
              <div>
                <p className="text-sm font-medium">Deterministic rollouts</p>
                <p className="mt-0.5 text-xs leading-5 text-[#a9c8bd]">
                  The same user always lands in the same bucket.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <ChartIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#8fc5b5]" />
              <div>
                <p className="text-sm font-medium">Every change accounted for</p>
                <p className="mt-0.5 text-xs leading-5 text-[#a9c8bd]">
                  Evaluation counts and an audit trail, built in.
                </p>
              </div>
            </li>
          </ul>
        </div>

        <p className="font-mono text-[11px] uppercase tracking-widest text-[#7cae9e]">
          Reference implementation · local adapter
        </p>
      </section>

      <section className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0f766e] text-white">
              <FlagIcon className="h-4 w-4" />
            </span>
            <span className="font-semibold">Flagship</span>
          </div>

          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#0f766e]">
            {isRegister ? "New workspace" : "Welcome back"}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            {isRegister ? "Create your account" : "Sign in to Flagship"}
          </h1>
          <p className="mt-2 text-sm text-[#66736d]">
            {isRegister
              ? "Start managing feature decisions in minutes."
              : "Pick up where your team left off."}
          </p>

          <form
            onSubmit={submit}
            className="mt-8 space-y-5 rounded-xl border border-[#e2e6e2] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,32,0.04)]"
          >
            {isRegister && (
              <div>
                <label htmlFor="name" className="mb-1.5 block text-sm font-medium">
                  Full name
                </label>
                <input
                  id="name"
                  name="name"
                  required
                  minLength={2}
                  autoComplete="name"
                  className="w-full rounded-md border border-[#d5dcd7] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
                  placeholder="Your name"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
                Work email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                className="w-full rounded-md border border-[#d5dcd7] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
                placeholder="you@company.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={isRegister ? 8 : 1}
                autoComplete={isRegister ? "new-password" : "current-password"}
                className="w-full rounded-md border border-[#d5dcd7] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
                placeholder={isRegister ? "At least 8 characters" : "Your password"}
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-md border border-[#f0d3cb] bg-[#fdf3f0] px-3 py-2 text-sm text-[#9b3b24]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b5f59] disabled:opacity-60"
            >
              {loading
                ? "Please wait…"
                : isRegister
                  ? "Create account"
                  : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#66736d]">
            {isRegister ? "Already have an account? " : "New to Flagship? "}
            <Link
              href={isRegister ? "/login" : "/register"}
              className="font-semibold text-[#0f766e] hover:underline"
            >
              {isRegister ? "Sign in" : "Create an account"}
            </Link>
          </p>

          {!isRegister && (
            <div className="mt-8 rounded-lg border border-dashed border-[#ccd6d0] bg-white/60 px-4 py-3">
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#7b8881]">
                Demo accounts
              </p>
              <p className="mt-1.5 text-xs leading-5 text-[#4d5a54]">
                <strong>admin@flagship.dev</strong> or{" "}
                <strong>viewer@flagship.dev</strong> · password{" "}
                <strong>password123</strong>
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
