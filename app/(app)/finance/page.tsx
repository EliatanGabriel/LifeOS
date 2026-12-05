import { Wallet } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export default function FinancePage() {
  return (
    <ModulePlaceholder
      title="Finanças"
      description="Controle receitas, despesas, contas e orçamento com visão clara."
      icon={Wallet}
    />
  );
}
