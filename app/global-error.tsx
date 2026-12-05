"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="pt-BR"><body className="min-h-screen bg-background p-8 text-foreground">
      <div className="mx-auto max-w-md rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center">
        <h2 className="text-lg font-semibold">Erro inesperado</h2>
        <p className="mt-1 text-sm text-muted-foreground">A aplicação encontrou um erro. Tente recarregar.</p>
        <button onClick={reset} className="mt-4 rounded-lg border px-4 py-2 text-sm hover:bg-accent">Tentar novamente</button>
      </div>
    </body></html>
  );
}
