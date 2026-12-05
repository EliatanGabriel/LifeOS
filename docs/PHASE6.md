# Fase 6 — Inteligência, Automação e Refinamento

## Arquitetura (resumo)

- **Next.js 16** App Router + React 19 + TypeScript; Server Components + Server Actions; nada sai da máquina.
- **SQLite** via `better-sqlite3` + **Drizzle ORM**; `data/lifeos.db`; migrations em `db/migrations/` aplicadas no boot.
- Padrão por feature: `features/<m>/{actions.ts,queries.ts,schemas.ts,components}`; `"use server"` + zod; `ActionResult`.
- Sem dependências pagas / sem integrações externas.

## Migrations da Fase 6

- `0007_concerned_nomad.sql` — novas tabelas: `notifications`, `reminders`, `automations`, `automation_runs`,
  `achievements`, `activity_log`, `insight_states`, `dashboard_layouts`, `backups`, `weekly_reviews`, `stat_snapshots`.
- `0008_performance_indexes.sql` — índices em tabelas existentes (status, datas, FKs, etc.).

## Eventos & automações (features/automations)

- `emitEvent(event, payload)` (`engine.ts`): registra **atividade** + despacha para regras; nunca quebra a operação.
- `scanScheduledEvents()` (`scheduler.ts`): gatilhos temporais a partir do estado real do banco
  (tarefas próximas/atrasadas, compromissos, projetos com prazo, contas a pagar, faturas, orçamento, hábitos pendentes,
  lembretes, `schedule.daily`, `schedule.weekly`, `week.end`). Sem cron externo: chamado no render do dashboard,
  `POST /api/automations/run`, e ação `runScheduledChecksAction`. **Sem serviços externos.**
- Gatilhos (`events.ts`): `task.due_soon`, `task.overdue`, `task.completed`, `goal.completed`, `habit.completed`,
  `habit.pending`, `payable.due_soon`, `card.invoice_due`, `budget.threshold`, `project.completed`, `project.due_soon`,
  `event.upcoming`, `schedule.daily`, `schedule.weekly`, `week.end`, `reminder.due`.
- Ações: `notify`, `create_reminder`, `record_achievement`, `highlight`, `update_stats`, `create_task`, `create_review`.
- Condições (JSON): `daysBefore`, `thresholdPercent`, `priority`, `categoryId`.
- **Evita duplicatas**: `UNIQUE(automation_id, dedup_key)` em `automation_runs` + `UNIQUE(dedup_key)` em `notifications`.
- Histórico + falhas em `automation_runs`; `runCount`/`lastRunAt`. 13 automações padrão semeadas (`ensureDefaultAutomations`).
- Emissão de eventos integrada a `tasks`, `goals`, `habits`, `projects`, `finance`.

## Notificações (features/notifications)

Centro unificado; tipos: tarefas próximas/atrasadas, compromissos, contas a pagar, faturas, metas, hábitos pendentes,
projetos com prazo, orçamento, backup, automações, lembretes, conquistas, sistema. Marcar lida/todas, excluir,
filtrar por categoria, preferências (`notifications.prefs`). **Internas** vs **externas** (Web Notifications API):
navegador só após `Notification.requestPermission()` explícito + pref `browser`. `/api/notifications`.

## Lembretes (features/reminders)

`reminders` com `remindAt`, status; `fireReminders()` cria notificação + marca `fired`. Página `/reminders`.

## Insights (features/insights)

Área `/insights`. `InsightProvider` + `localInsightProvider` (regras/cálculos locais; **sem IA externa**; preparado
para provedor de IA). Não inventa; exige dados mínimos; inclui `source`, `confidence`, `suggestion`, `estimate`;
ignorar/resolvido persistido em `insight_states`. Insights implementados (ver `local-provider.ts`).

## Relatórios (features/reports)

`/reports`. `resolvePeriod` (semana/mês/trimestre/ano/personalizado) + `previousPeriod` (comparação atual vs anterior).
Produtividade, desenvolvimento pessoal (metas, hábitos, rotinas, Roda da Vida + evolução, áreas que mais evoluíram,
notas/conhecimento), finanças (receitas, despesas, saldo, patrimônio + evolução, investimentos, orçamento, mensal,
categoria). Tudo de dados reais. Gráficos Recharts responsivos.

## Dashboard (features/dashboard)

Centro de controle consolidado. `WIDGET_REGISTRY` + `DEFAULT_LAYOUT`; `dashboard_layouts` persiste.
Adicionar/remover/reordenar/redimensionar (P/M/G/Total)/ocultar + restaurar padrão; salvar.
Widgets cobrindo produtividade, tarefas, projetos, metas, hábitos, rotinas, calendário, finanças, investimentos,
patrimônio, notas, conhecimento + atividades recentes + insights + conquistas + notificações.

## Personalização (features/settings)

`settings` key-value. `getPreferences()`. `/settings`. Aparência (claro/escuro/auto via next-themes, cor de destaque
aplicada em `--primary`, compacto, sidebar persistida). Geral: data, horário 12/24h, moeda (padrão **BRL/R$**),
primeiro dia da semana, fuso (padrão **America/Sao_Paulo**), **pt-BR**. Notificações + produtividade.
`PreferencesProvider`. `lib/time.ts` (tz) + `formatCurrency`. `useMoney`. Backup page `/settings/backup`.
Backwards-compat com `getSettings()`.

## Backup (features/backup + docs/BACKUP.md)

Ver `docs/BACKUP.md`. `/settings/backup` + APIs `/api/backup/{export,csv,create,restore}` + `/api/backup/csv`.
SQLite consistente + JSON + arquivos + manifest + checksum + integrity_check + validação + confirmação +
backup de segurança + restauração atômica + histórico + notificação. Exportação JSON + CSV.

## Segurança (lib/security.ts, lib/auth.ts)

Validação zod; proteção contra operações inválidas (id checks); erros seguros (`safeErrorMessage`, `error.tsx`,
`global-error.tsx`); controle de acesso a arquivos (`path.basename` + `assertPathInside` + `safeFileName`);
upload seguro (tipo/tamanho 25MB/extensão bloqueada/safeExt; `X-Content-Type-Options`, `CSP sandbox`,
SVG como download); sanitização (`sanitizeText`, `stripHtml`); `foreign_keys=ON`, queries parametrizadas (Drizzle),
WAL + busy_timeout; **sem dados sensíveis em logs** (`redactForLog`); `lib/auth.ts` (`getCurrentUser`,
`requireAuth`, `requireAdmin`) preparado para auth futura; sistema pessoal local.

## Produtividade (features/productivity)

`GlobalShortcuts`: Ctrl/⌘+K busca; Ctrl/⌘+N tarefa; Ctrl/⌘+Shift+N nota; Ctrl/⌘+Shift+C calendário;
Ctrl/⌘+Shift+I inbox; Ctrl/⌘+Shift+K captura; C; "/" busca; `g`+letra navega. **Captura rápida** global
(tarefa/nota/evento/despesa/receita/ideia/lembrete). **Toasts**. `loading.tsx`/`error.tsx`/`not-found.tsx`,
`Pagination`, responsividade mobile (sheet, touch targets), transições.

## Qualidade

`tsc --noEmit`, `eslint`, `next build`, migrações, runtime verificado. Ver pendências em PENDING.md.
