"use client";

import { Suspense } from "react";
import { GoogleSignIn } from "@/components/GoogleSignIn";

export default function LoginPage() {
  return (
    <Suspense>
      <GoogleSignIn />
    </Suspense>
  );
}
