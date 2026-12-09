"use client";

import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { formatCountEs } from "@/lib/admin/hito5-cms-helpers";

interface ListPaginationProps {
  currentPage: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  total: number;
  singularLabel: string;
  pluralLabel: string;
  onPageChange: (nextPage: number) => void;
}

export function ListPagination({
  currentPage,
  totalPages,
  startIndex,
  endIndex,
  total,
  singularLabel,
  pluralLabel,
  onPageChange,
}: ListPaginationProps) {
  if (total === 0 || totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label={`Paginación de ${pluralLabel}`}
      className="flex flex-col gap-2.5 border-t border-border bg-muted/25 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="font-mono text-xs text-muted-foreground tabular-clp">
        Mostrando {startIndex}–{endIndex} de{" "}
        {formatCountEs(total, singularLabel, pluralLabel)}
      </p>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 md:min-h-8"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          <CaretLeftIcon size={14} aria-hidden="true" />
          Anterior
        </Button>

        <span className="min-w-[84px] text-center font-mono text-xs font-medium text-foreground tabular-clp">
          Pág. {currentPage} / {totalPages}
        </span>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 md:min-h-8"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Siguiente
          <CaretRightIcon size={14} aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
