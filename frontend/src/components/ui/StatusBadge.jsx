import { Badge } from '@/components/ui/badge.jsx';
import { cn, statusLabel, statusTone } from '@/lib/utils.js';

export default function StatusBadge({ status, className, children }) {
  return (
    <Badge
      variant="outline"
      className={cn('border-0 ring-1 ring-inset', statusTone(status), className)}
    >
      {children ?? statusLabel(status)}
    </Badge>
  );
}
