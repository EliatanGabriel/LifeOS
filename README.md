# LifeOS

Sistema pessoal integrado de gestão de vida: produtividade, planejamento, desenvolvimento pessoal,
conhecimento e finanças em uma única plataforma local.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · SQLite (better-sqlite3) · Drizzle ORM ·
shadcn/ui · Tailwind CSS 4 · Recharts · next-themes · zod. **Sem serviços externos pagos.**

## Fases

- Fases 1–5: módulos (tarefas, projetos, metas, hábitos, rotinas, calendário, finanças, investimentos,
  patrimônio, notas, conhecimento, diário, documentos, links, áreas, planejamento, Roda da Vida, busca global...).
- **Fase 6 — Inteligência, Automação e Refinamento:** ver `docs/PHASE6.md`.
  - Dashboard inteligente personalizável (widgets persistidos).
  - Automações locais (QUANDO → EXECUTAR) com histórico + anti-duplicação.
  - Central de notificações + lembretes + notificações do navegador (permissão explícita).
  - Estatísticas & relatórios + comparação temporal; Insights (regras locais; pronto para IA).
  - Personalização completa (tema, cor, formato, moeda pt-BR/R$, fuso America/Sao_Paulo, pt-BR).
  - Backup & restauração confiáveis + exportação JSON/CSV. Ver `docs/BACKUP.md`.
  - Segurança & privacidade reforçadas; atalhos de teclado; captura rápida; performance (índices).

## Getting started

```bash
npm install
npm run dev          # http://localhost:3000  → /dashboard
```

Dados em `data/lifeos.db`. Migrations aplicam automaticamente. Backups em `backups/`.

## Scripts

```bash
npm run build
npm run lint
npm run db:generate   # drizzle-kit generate
npm run db:migrate    # drizzle-kit migrate
npm run db:push
npm run db:studio
```

## Docs

- `docs/PHASE6.md`, `docs/BACKUP.md`, `docs/PENDING.md`.
