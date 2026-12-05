import { Settings } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getSettings } from "@/features/settings/queries";

export default async function SettingsPage() {
  const settings = await getSettings();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Configurações"
        description="Preferências do seu LifeOS. O sistema é local e pessoal."
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Perfil local</CardTitle>
            <CardDescription>Informações básicas usadas na experiência.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4 border-b pb-3">
              <span className="text-muted-foreground">Nome</span>
              <span className="font-medium">{settings.displayName}</span>
            </div>
            <div className="flex items-center justify-between gap-4 border-b pb-3">
              <span className="text-muted-foreground">Moeda</span>
              <span className="font-medium">{settings.currency}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Tema</span>
              <span className="font-medium">{settings.theme === "system" ? "Sistema" : settings.theme === "dark" ? "Escuro" : "Claro"}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Dados</CardTitle>
            <CardDescription>Persistência local com SQLite.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                <Settings className="size-4" />
              </div>
              <div>
                <p className="font-medium text-foreground">Banco local</p>
                <p>Seus dados ficam em <code className="rounded bg-muted px-1 py-0.5 text-xs">data/lifeos.db</code> dentro do projeto.</p>
              </div>
            </div>
            <p className="rounded-lg border border-dashed p-3">
              Backup/restauração e personalização avançada serão adicionados nas próximas fases.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
