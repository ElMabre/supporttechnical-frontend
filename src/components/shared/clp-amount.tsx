import { cn } from "@/lib/utils";
import { formatClp } from "@/lib/formatters/clp";

interface ClpAmountProps {
  amount: number;
  withCurrency?: boolean;
  className?: string;
}

export function ClpAmount({
  amount,
  withCurrency = false,
  className,
}: ClpAmountProps) {
  return (
    <span className={cn("font-mono tabular-clp whitespace-nowrap", className)}>
      {formatClp(amount, { withCurrency })}
    </span>
  );
}
