"use client";

import { useState, useTransition } from "react";

type Result = { ok: boolean; message: string };

// Runs one server action at a time and keeps its message for the page.
export function useAdminAction() {
  const [result, setResult] = useState<Result | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<Result>, onSuccess?: () => void) {
    setResult(null);
    startTransition(async () => {
      let next: Result;
      try {
        next = await action();
      } catch {
        next = { ok: false, message: "Server tidak dapat dihubungi. Coba lagi." };
      }
      // Show the message together with the refreshed data, not before it.
      startTransition(() => {
        setResult(next);
        if (next.ok) onSuccess?.();
      });
    });
  }

  return { result, setResult, pending, run };
}
