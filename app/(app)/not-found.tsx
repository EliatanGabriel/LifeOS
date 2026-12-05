import Link from "next/link";
import { SearchX, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center">
      <SearchX className="mx-auto size-6 text-muted-foreground" />
      <h2 className="mt-3 text-lg font-semibold">Página não encontrada</h2>
      <p className="mt-1 text-sm text-muted-foreground">O conteúdo que você procura não existe ou foi movido.</p>
      <Link href="/dashboard" className="mt-4 inline-block"><Button variant="outline"><Home className="size-4" />Voltar ao dashboard</Button></Link>
    </div>
  );
}
