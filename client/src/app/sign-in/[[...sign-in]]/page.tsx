import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex h-screen items-center justify-center bg-[#111b21]">
      <Suspense fallback={<div className="text-gray-400">Loading sign-in...</div>}>
        <SignIn />
      </Suspense>
    </div>
  );
}
