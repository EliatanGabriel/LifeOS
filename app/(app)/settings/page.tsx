import { PageHeader } from "@/components/shared/page-header";
import { getPreferences } from "@/features/settings/prefs";
import { SettingsForm } from "@/features/settings/components/settings-form";

export default async function SettingsPage() {
  const preferences = getPreferences();
  return (
    <div className="space-y-6">
      <PageHeader title="Configurações" description="Área completa de personalização. O sistema é local e pessoal." />
      <SettingsForm preferences={preferences} />
    </div>
  );
}
