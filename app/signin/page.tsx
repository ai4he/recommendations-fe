"use client"

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useAppStore } from "@/hooks/useAppStore";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export default function SigninPage() {
  const router = useRouter();
  const [prolificId, setProlificId] = useState("");
  const [error, setError] = useState("");
  const [target, setTarget] = useState<string>("/sites/1");

  useEffect(() => {
    // Determine redirect target from `stage` query param (preferred) or document.referrer
    // Use window.location search params here so we don't need a Suspense boundary
    // during prerender. This runs only on the client because the component is
    // a client component ("use client").
    let stageParam: string | null = null;
    try {
      if (typeof window !== "undefined") {
        const usp = new URLSearchParams(window.location.search);
        stageParam = usp.get("stage");
      }
    } catch {
      stageParam = null;
    }
    let t = "";

    function pickSiteFromPath(pathname: string | null) {
      if (!pathname) return "";
      if (pathname.startsWith("/sites/1")) return "/sites/1";
      if (pathname.startsWith("/sites/2")) return "/sites/2";
      if (pathname.startsWith("/sites/3")) return "/sites/3";
      return "";
    }

    if (stageParam) {
      // accept simple values like `1`, `2`, `3` or a full path
      if (/^[123]$/.test(stageParam)) {
        t = `/sites/${stageParam}`;
      } else if (stageParam.startsWith("/")) {
        t = pickSiteFromPath(stageParam) || stageParam;
      } else {
        // try to parse as full URL
        try {
          const u = new URL(stageParam);
          t = pickSiteFromPath(u.pathname) || u.pathname || "";
        } catch {
          // fallback: numeric id or default to site 1
          if (/^[0-9]+$/.test(stageParam)) t = `/sites/${stageParam}`;
          else t = "/sites/1";
        }
      }
    } else if (typeof document !== "undefined" && document.referrer) {
      try {
        const r = new URL(document.referrer);
        t = pickSiteFromPath(r.pathname);
      } catch {
        t = "";
      }
    }

    if (!t) t = "/sites/1";
    setTarget(t);
  }, []);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const id = prolificId.trim();
    if (!id) {
      // simple client validation (inline)
      setError("Please enter your Prolific ID");
      return;
    }
    setError("");

    try {
      localStorage.setItem("prolificId", id);
    } catch {
      // ignore storage errors
    }

    // Update the global store's current user so per-user data is selected
    try {
      useAppStore.getState().setCurrentUserId(id);
    } catch {
      // non-fatal if store access fails
    }

    // Redirect to detected target (site 1/2/3)
    router.push(target);
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-md">
            <div className="rounded-lg border bg-background/50 p-6 shadow-sm">
              {/* visually-hidden heading for screen readers */}
              <h2 className="sr-only">Prolific sign in</h2>
              <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                <div className="flex flex-col items-center gap-2 text-center">
                  <p className="text-muted-foreground text-base font-medium">
                    Enter your Prolific ID to continue.
                  </p>
                </div>

                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="prolific" className="sr-only">
                      Prolific ID
                    </Label>
                    <Input
                      id="prolific"
                      type="text"
                      value={prolificId}
                      onChange={(e) => setProlificId(e.target.value)}
                      required
                    />
                    <p className="text-sm text-muted-foreground">
                      Provide the same ID across all stages.
                    </p>
                    {error && (
                      <p className="text-sm text-destructive">{error}</p>
                    )}
                  </div>

                  <Button type="submit" className="w-full">
                    Continue
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-muted relative hidden lg:block">
        <Image
          src="/baner.png"
          alt="Banner"
          fill
          className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
        />
      </div>
    </div>
  );
}
