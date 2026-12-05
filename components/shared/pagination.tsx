"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export type PaginationProps = {
  page: number; pageSize: number; total: number;
  onPageChange: (page: number) => void; onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
};

export function totalPages(total: number, pageSize: number): number { return Math.max(1, Math.ceil(total / pageSize)); }
export function paginate<T>(items: T[], page: number, pageSize: number): T[] { const start = (page - 1) * pageSize; return items.slice(start, start + pageSize); }

export function Pagination({ page, pageSize, total, onPageChange, onPageSizeChange, pageSizeOptions = [10, 25, 50, 100] }: PaginationProps) {
  const pages = totalPages(total, pageSize);
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  if (total === 0) return null;
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-muted-foreground">{from}–{to} de {total}</p>
      <div className="flex items-center gap-1">
        {onPageSizeChange ? <select value={pageSize} onChange={(e) => { onPageSizeChange(Number(e.target.value)); onPageChange(1); }} className="rounded-lg border bg-background px-2 py-1 text-xs"><option value="" disabled>Por página</option>{pageSizeOptions.map((n) => <option key={n} value={n}>{n}</option>)}</select> : null}
        <Button variant="outline" size="icon-sm" disabled={page <= 1} onClick={() => onPageChange(1)} aria-label="Primeira página"><ChevronsLeft className="size-4" /></Button>
        <Button variant="outline" size="icon-sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Página anterior"><ChevronLeft className="size-4" /></Button>
        <span className="px-2 text-xs text-muted-foreground">Página {page} / {pages}</span>
        <Button variant="outline" size="icon-sm" disabled={page >= pages} onClick={() => onPageChange(page + 1)} aria-label="Próxima página"><ChevronRight className="size-4" /></Button>
        <Button variant="outline" size="icon-sm" disabled={page >= pages} onClick={() => onPageChange(pages)} aria-label="Última página"><ChevronsRight className="size-4" /></Button>
      </div>
    </div>
  );
}
