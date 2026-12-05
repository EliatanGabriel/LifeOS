import { HardDrive } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { getBackups, getLastBackup } from "@/features/backup";
import { getBackupDir, listTableNames } from "@/features/backup/service";
import { getBackupLocation } from "@/features/settings/prefs";
import { BackupManager } from "@/features/backup/components/backup-manager";

export default async function BackupPage() {
  const [backups, last, tables] = await Promise.all([getBackups(50), getLastBackup(), Promise.resolve(listTableNames())]);
  const dir = getBackupDir(getBackupLocation() ?? undefined);

  return (
    <div className="space-y-6">
      <PageHeader title="Backup e restauração" description="Backup confiável dos seus dados. Sistema local: backups salvos em disco." action={<HardDrive className="size-5 text-muted-foreground" />} />
      <BackupManager backups={backups} lastBackupAt={last?.createdAt ?? null} defaultLocation={dir} tables={tables} />
    </div>
  );
}
