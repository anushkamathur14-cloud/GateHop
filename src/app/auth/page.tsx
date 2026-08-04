"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Login removed — demo uses personas at /demo */
export default function AuthRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/demo");
  }, [router]);
  return (
    <p className="p-6 text-sm text-slate-600" role="status">
      Redirecting to demo personas…
    </p>
  );
}
