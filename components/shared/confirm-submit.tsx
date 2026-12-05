"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ConfirmDeleteButton({
  action,
  id,
  label = "Excluir",
  className,
  size = "icon",
}: {
  action: (id: string) => Promise<unknown>;
  id: string;
  label?: string;
  className?: string;
  size?: "icon" | "sm" | "default";
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="ghost"
      size={size}
      disabled={pending}
      className={className}
      aria-label={label}
      title={label}
      onClick={() => {
        if (!confirm("Tem certeza que deseja excluir este item?")) return;
        startTransition(async () => { await action(id); });
      }}
    >
      <Trash2 className="size-4" />
      {size !== "icon" ? <span>{pending ? "Excluindo..." : label}</span> : null}
    </Button>
  );
}
