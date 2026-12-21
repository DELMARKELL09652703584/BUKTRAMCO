import { Badge } from '@/components/ui/badge';
import { cn, statusLabel, statusTone } from '@/lib/utils';

export default function StatusBadge({ status, className, children }: { status?: string; className?: string; children?: React.ReactNode }) {
  return (
    <Badge
      variant="outline"
      className={cn('border-0 ring-1 ring-inset', statusTone(status), className)}
    >
      {children ?? statusLabel(status)}
    </Badge>
  );
}
