"use client";

import { useCallback, useState, useTransition } from "react";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "../actions";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

/** Estado de salvamento seguro + feedback visual + toast. */
export function usePlanSave() {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  const save = useCallback(
    (fn: () => Promise<ActionResult>, successMessage = "Planejamento salvo.") => {
      setStatus("saving");
      setError(null);
      startTransition(async () => {
        try {
          const result = await fn();
          if (result.ok) {
            setStatus("saved");
            setSavedAt(new Date());
            toast({ type: "success", title: successMessage });
          } else {
            setStatus("error");
            setError(result.error);
            toast({ type: "error", title: "Não foi possível salvar", description: result.error });
          }
        } catch {
          setStatus("error");
          setError("Ocorreu um erro. Tente novamente.");
          toast({ type: "error", title: "Não foi possível salvar", description: "Ocorreu um erro. Tente novamente." });
        }
      });
    },
    [toast],
  );

  const markDirty = useCallback(() => { setStatus("idle"); }, []);

  return { status, error, savedAt, pending: pending || status === "saving", save, markDirty };
}
