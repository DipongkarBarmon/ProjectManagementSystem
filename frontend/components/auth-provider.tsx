"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/lib/store/auth-store";
import { Loader2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { user, initialize, isInitialized } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    // Only initialize if not already initialized
    if (!isInitialized) {
      initialize();
    }
  }, [initialize, isInitialized]);

  const publicRoutes = ["/login", "/register", "/verify-email", "/forgot-password", "/reset-password", "/invitation/accept", "/unauthorized", "/forbidden"];
  const isPublicRoute = pathname === "/" || publicRoutes.some((route) => pathname.startsWith(route));

  // Where a signed-in user should be sent instead of this page, if anywhere.
  // Decided during render; the navigation itself happens in the effect below.
  let redirectTo: string | null = null;
  if (isInitialized && user) {
    const home = user.platformRole === "SUPER_ADMIN" ? "/admin" : "/dashboard";
    const signedOutRoutes = ["/login", "/register", "/verify-email", "/forgot-password", "/reset-password"];
    const workspaceRoutes = ["/dashboard", "/projects", "/tasks", "/teams", "/sprints", "/labels", "/activity", "/members", "/settings"];

    if (pathname.startsWith("/admin") && user.platformRole !== "SUPER_ADMIN") {
      redirectTo = "/forbidden";
    } else if (signedOutRoutes.some((route) => pathname.startsWith(route))) {
      redirectTo = home;
    } else if (user.platformRole === "SUPER_ADMIN" && workspaceRoutes.some((route) => pathname.startsWith(route))) {
      redirectTo = "/admin";
    }
  }

  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
  }, [redirectTo, router]);

  // Wait on protected pages until we know who the user is, and while redirecting.
  if ((!isInitialized && !isPublicRoute) || redirectTo) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return <>{children}</>;
}
