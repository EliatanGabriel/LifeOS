import Link from "next/link";
import { CheckSquare } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { ensureDefaultAreasAction } from "@/features/areas/actions";
import { getDashboardData, getDashboardLayout } from "@/features/dashboard/queries";
import { DashboardWidgets } from "@/features/dashboard/components/dashboard-widgets";
import { ensureDefaultAutomations } from "@/features/automations/seed";
import { scanScheduledEvents } from "@/features/automations/scheduler";

function getGreeting() { const hour = new Date().getHours(); if (hour < 12) return "Bom dia"; if (hour < 18) return "Boa tarde"; return "Boa noite"; }
function formatLongDate() { return new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()); }

export default async function DashboardPage() {
  await ensureDefaultAreasAction();
  ensureDefaultAutomations();
  // dispara verificação de automações temporais (sem cron externo); não bloqueia render
  try { scanScheduledEvents(); } catch { /* noop */ }

  const [data, layout] = await Promise.all([getDashboardData(), getDashboardLayout()]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${getGreeting()}.`}
        description={`Hoje é ${formatLongDate()}. Aqui está o panorama do seu dia.`}
        action={<Link href="/tasks" className={buttonVariants()}><CheckSquare className="size-4" />Ver tarefas</Link>}
      />
      <DashboardWidgets data={data} initialLayout={layout} />
    </div>
  );
}
