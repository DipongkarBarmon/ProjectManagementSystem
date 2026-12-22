"use client";

import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { ArrowRight, Eye, EyeOff, Loader2, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { api } from "@/lib/api-client";
import { useAuthStore } from "@/lib/store/auth-store";

function GoogleSignIn({ onError, onSuccess }: { onError: (message: string) => void; onSuccess: (token: string) => void }) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId) return <button type="button" onClick={() => onError("Google sign-in is not configured yet. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID to frontend/.env.local.")} className="mt-4 flex h-11 w-full items-center justify-center gap-3 rounded-lg border bg-card text-sm font-semibold hover:bg-muted"><span className="text-base font-bold text-red-500">G</span>Continue with Google</button>;
  return <GoogleOAuthProvider clientId={clientId}><div className="mt-4 flex justify-center"><GoogleLogin onSuccess={(response) => response.credential ? onSuccess(response.credential) : onError("Google did not return an identity token.")} onError={() => onError("Google sign-in could not be completed.")} /></div></GoogleOAuthProvider>;
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isLogin = mode === "login";
  const demoAccounts = [
    { role: "Organization admin", email: process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL, password: process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD },
    { role: "Project manager", email: process.env.NEXT_PUBLIC_DEMO_PROJECT_MANAGER_EMAIL, password: process.env.NEXT_PUBLIC_DEMO_PROJECT_MANAGER_PASSWORD },
    { role: "Team leader", email: process.env.NEXT_PUBLIC_DEMO_TEAM_LEADER_EMAIL, password: process.env.NEXT_PUBLIC_DEMO_TEAM_LEADER_PASSWORD },
    { role: "Member", email: process.env.NEXT_PUBLIC_DEMO_MEMBER_EMAIL, password: process.env.NEXT_PUBLIC_DEMO_MEMBER_PASSWORD },
  ].filter((account): account is { role: string; email: string; password: string } => Boolean(account.email && account.password));

  const setAuthUser = useAuthStore((state) => state.login);

  async function completeAuth() {
    try {
      const res = await api.auth.me();
      if (res.success && res.data) {
        const userData = res.data.user || res.data;
        setAuthUser(userData);
        
        // Default to /dashboard (or /admin for super admins) instead of landing page
        let target = userData.platformRole === "SUPER_ADMIN" ? "/admin" : "/dashboard";
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          const callbackUrl = params.get("callbackUrl");
          if (callbackUrl && callbackUrl.startsWith("/") && callbackUrl !== "/login" && callbackUrl !== "/register") {
            target = callbackUrl;
          }
        }
        
        router.replace(target);
      } else {
        throw new Error("Failed to fetch user profile after login.");
      }
    } catch {
      setError("Failed to initialize session.");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries()) as Record<string, string>;
    try {
      if (isLogin) {
        await api.auth.login(payload);
        await completeAuth();
      } else {
        await api.auth.register(formData);
        router.push(`/verify-email?email=${encodeURIComponent(payload.email)}`);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle(token: string) {
    setLoading(true);
    setError("");
    try { await api.auth.google(token); await completeAuth(); } catch (requestError) { setError(requestError instanceof Error ? requestError.message : "Google sign-in failed."); } finally { setLoading(false); }
  }

  function fillDemoAccount(email: string, password: string) {
    const form = document.querySelector("form");
    if (!form) return;
    const emailInput = form.elements.namedItem("email");
    const passwordInput = form.elements.namedItem("password");
    if (emailInput instanceof HTMLInputElement && passwordInput instanceof HTMLInputElement) {
      emailInput.value = email;
      passwordInput.value = password;
      emailInput.dispatchEvent(new Event("input", { bubbles: true }));
      passwordInput.dispatchEvent(new Event("input", { bubbles: true }));
      setError("");
    }
  }

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[1fr_1.1fr]">
      <aside className="hidden flex-col justify-between bg-ink p-12 text-white lg:flex">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-semibold">
          <span className="flex size-9 items-center justify-center rounded-lg bg-signal text-ink"><Zap size={18} fill="currentColor" /></span>
          TaskFlow
        </Link>
        <div>
          <h1 className="max-w-md text-6xl font-semibold leading-[1.02]">From to do to done, in plain sight.</h1>
          <ol className="mt-10 grid grid-cols-4 gap-2 text-sm text-blue-200">
            {[["To do", "bg-slate-400"], ["In progress", "bg-blue-400"], ["In review", "bg-amber-400"], ["Done", "bg-emerald-400"]].map(([label, color]) => (
              <li key={label}><span className={`mb-3 block h-1.5 rounded-full ${color}`} />{label}</li>
            ))}
          </ol>
        </div>
        <p className="text-sm text-blue-300">Projects, sprints and teams in one workspace.</p>
      </aside>
      <div className="flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2 text-xl font-semibold lg:hidden">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Zap size={17} fill="currentColor" /></span>
          TaskFlow
        </Link>
        <div>
          <h2 className="text-3xl font-semibold">{isLogin ? "Sign in to your workspace" : "Create your workspace account"}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{isLogin ? "Continue where your team left off." : "Start organizing your work in minutes."}</p>
          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <label className="block text-sm font-medium">{isLogin ? "Email address" : "Name"}<input required name={isLogin ? "email" : "name"} type={isLogin ? "email" : "text"} autoComplete={isLogin ? "email" : "name"} className="mt-2 h-11 w-full rounded-lg border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" placeholder={isLogin ? "you@company.com" : "Your name"} /></label>
            {!isLogin && <label className="block text-sm font-medium">Email address<input required name="email" type="email" autoComplete="email" className="mt-2 h-11 w-full rounded-lg border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" placeholder="you@company.com" /></label>}
            {!isLogin && <label className="block text-sm font-medium">Avatar<input name="avatar" type="file" accept="image/*" className="mt-2 w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 bg-background" /></label>}
            <label className="block text-sm font-medium">Password<div className="relative mt-2"><input required name="password" type={showPassword ? "text" : "password"} autoComplete={isLogin ? "current-password" : "new-password"} className="h-11 w-full rounded-lg border bg-card px-3 pr-10 text-sm outline-none focus:ring-2 focus:ring-primary/30" placeholder="Use 8+ characters" /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
            {isLogin && <div className="flex justify-end"><Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">Forgot password?</Link></div>}
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-xs text-red-700 dark:bg-red-400/10 dark:text-red-300">{error}</p>}
            <button disabled={loading} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-blue-700 disabled:opacity-60">{loading && <Loader2 size={16} className="animate-spin" />}{isLogin ? "Sign in" : "Create account"}<ArrowRight size={16} /></button>
          </form>
          {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && <div className="my-5 flex items-center gap-3 text-[11px] text-muted-foreground"><span className="h-px flex-1 bg-border" />or continue with Google<span className="h-px flex-1 bg-border" /></div>}
          <GoogleSignIn onError={setError} onSuccess={handleGoogle} />
          {isLogin && demoAccounts.length > 0 && (
            <div className="mt-6 rounded-xl border border-dashed bg-muted/30 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Demo access</p>
              <p className="mt-1 text-xs text-muted-foreground">Choose a seeded role to fill the login form.</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {demoAccounts.map((account) => (
                  <button key={account.role} type="button" onClick={() => fillDemoAccount(account.email, account.password)} className="rounded-lg border bg-background px-3 py-2 text-left text-xs hover:bg-muted">
                    <span className="block font-semibold">{account.role}</span>
                    <span className="mt-0.5 block truncate text-muted-foreground">{account.email}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <p className="mt-7 text-center text-sm text-muted-foreground">{isLogin ? "New to TaskFlow?" : "Already have an account?"} <Link href={isLogin ? "/register" : "/login"} className="font-semibold text-primary hover:underline">{isLogin ? "Create an account" : "Sign in"}</Link></p>
        </div>
      </div>
      </div>
    </main>
  );
}