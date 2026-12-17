import { Suspense } from "react";
import LoginForm from "@/app/modules/auth/loginform";

export default function LoginPage() {
  const demoCredentialsConfigured = {
    SUPER_ADMIN: Boolean(process.env.DEMO_SUPER_ADMIN_PASSWORD?.trim()),
    SCHOOL_ADMIN: Boolean(process.env.DEMO_SCHOOL_ADMIN_PASSWORD?.trim()),
  };

  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <LoginForm demoCredentialsConfigured={demoCredentialsConfigured} />
    </Suspense>
  );
}
