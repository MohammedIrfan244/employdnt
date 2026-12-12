import { Suspense } from "react";
import LoginView from "@/components/pages/auth/login-view";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-xs text-[var(--muted)]">
          Loading login...
        </div>
      }
    >
      <LoginView />
    </Suspense>
  );
}
