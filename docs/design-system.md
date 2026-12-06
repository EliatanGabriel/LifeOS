# LifeOS — Design System (consistência entre módulos)

Objetivo: **mesmo design "parecido" em todos os módulos**, sem mudar a **função** de nenhum. O módulo difere no que faz, não na linguagem visual.

## Princípios
- **Tema escuro consistente** (next-themes + `.dark`); **nunca** hardcode cores claras. Use tokens semânticos.
- Minimalista, profissional, sem excesso de cards/cores/decoração.
- Responsivo (mobile-first, breakpoints `sm/md/lg/xl`), `max-w-7xl` (app layout), `px-4 sm:px-6 lg:px-8`.
- Acessível: `aria-*`, foco visível, botões reais, `tabular-nums`, `truncate`, scroll em listas.

## Tokens (globals.css)
`bg-background`, `bg-card`, `bg-popover`, `bg-muted`, `bg-accent`, `text-foreground`, `text-muted-foreground`, `text-primary`, `bg-primary`, `text-primary-foreground`, `border-border`, `ring`, `text-destructive`, `bg-secondary`. `--radius`. Acentos pontuais só `emerald` (sucesso), `rose` (erro/atraso), `amber`, `blue`, `violet` com `dark:` — sempre sobre tokens.

## Estrutura de página
```tsx
<div className="space-y-6">
  <PageHeader title="..." description="..." action={...} />
  {/* indicadores opcionais */}
  {/* conteúdo */}
</div>
```
- Raiz sempre `space-y-6`. Header `PageHeader`. Loading `app/(app)/loading.tsx`, not-found, error. Vazio `EmptyState`. 

## Componentes compartilhados (components/shared + components/ui)
- `PageHeader` — título + descrição + ação.
- `StatCard` — indicador compacto (`icon`, `label`, `value`, `sub`, `accent`/`iconWrap`, `valueClassName`). **Use em vez de reimplementar `Stat`/`KpiCard`.**
- `CollapsibleSection` — seção expansível (`title`, `description`, `icon`, `defaultOpen`, `aside`) + `Field`. 
- `EmptyState`, `ConfirmSubmit`, `Pagination` (`paginate`, `totalPages`, `Pagination`), `ModulePlaceholder`.
- `Card/CardHeader/CardTitle/CardDescription/CardContent`, `Button`, `Badge`, `Input`, `Textarea`, `Label`, `Select`, `Dialog`, `Sheet`, `DropdownMenu`, `Separator`, `Skeleton`, `Tooltip`, `toast` (`useToast`).

## Tipografia
Título `text-2xl/3xl font-semibold tracking-tight`; seção `text-base/sm font-medium`; label `text-xs text-muted-foreground`; números `tabular-nums`, `text-2xl/3xl font-semibold`.

## Botões
`default` (ação principal), `outline`, `secondary`, `ghost`, `destructive`; `size` `sm/default/lg/icon*`. Discretos. 

## Padrões por módulo (funções preservadas)
- **Planejamento/Tarefas/Metas**: header + `StatCard`, `CollapsibleSection`, editores, histórico, integrações read-only. 
- **Dashboard**: KPI `KpiCard`, widgets. 
- Nada duplica regras de negócio nem dados reais; **sem dados fictícios**; persistência + revalidação; integrações entre módulos.
