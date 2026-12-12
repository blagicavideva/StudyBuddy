"use client";
import { useState } from "react";
import type { ActionResult } from "@/lib/action-result";
export function useAsyncAction<Input, Output = undefined>(
  action: (input: Input) => Promise<ActionResult<Output>>,
  onSuccess?: (data: Output | undefined) => void,
) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ActionResult<Output>>({});
  async function run(input: Input) {
    setPending(true);
    setResult({});
    try {
      const next = await action(input);
      setResult(next);
      if (!next.error) onSuccess?.(next.data);
    } catch {
      setResult({ error: "failed" });
    } finally {
      setPending(false);
    }
  }
  return { run, pending, result };
}
