# Pendências identificadas (Fase 6)

- **Autenticação**: `lib/auth.ts` prepara `getCurrentUser`/`requireAuth`/`requireAdmin`, mas o LifeOS segue como
  sistema pessoal local sem login. Implementar sessão + proteção de rotas quando houver multiusuário.
- **Cron real**: automações temporais são avaliadas sob demanda (render + `/api/automations/run`). Sem serviço externo
  pago. Para execução garantida em background, apontar um cron do SO para `POST /api/automations/run`.
- **Notificações push**: suporte a Web Notifications no navegador + polling de 45s; não há push server→client nem
  service worker.
- **Mobile**: responsividade reforçada (sheet, touch targets, grades, `overflow-x-auto`), mas não foi possível
  testar em dispositivos físicos. Calendário/formulários complexos merecem validação manual em telas pequenas.
- **Paginação**: componente `Pagination` + aplicado na central de notificações; demais listas usam `limit`.
  Páginas legadas ainda listam tudo (adequado ao uso pessoal); expandir onde volume crescer.
- **Moeda**: `formatCurrencyBRL` legado em módulos antigos; novas telas usam `useMoney`/`formatCurrency` com a moeda
  configurada. Migrar páginas antigas gradualmente. Padrão continua BRL.
- **Insights de IA**: arquitetura `InsightProvider` pronta; apenas `localInsightProvider` implementado. Sem IA externa.
- **update_stats**: hábitos/metas são calculados ao vivo; `update_stats` persiste snapshot em `stat_snapshots`.
- **Restauração**: após restaurar no mesmo processo, recomenda-se recarregar; em caso de inconsistência, reiniciar
  o servidor (conexão reaberta + checkpoint). Ver `docs/BACKUP.md`.
