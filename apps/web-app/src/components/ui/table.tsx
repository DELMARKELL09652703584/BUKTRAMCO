import * as React from 'react';
import { cn } from '@/lib/utils';

const Table = React.forwardRef<any, any>(({ className, ...props }, ref) => (
  <div className="relative w-full overflow-x-auto rounded-xl border border-[#e3ece8] bg-white">
    <table ref={ref} className={cn('w-full caption-bottom text-[13px]', className)} {...props} />
  </div>
));
Table.displayName = 'Table';

const TableHeader = React.forwardRef<any, any>(({ className, ...props }, ref) => (
  <thead ref={ref} className={cn('bg-[#f4f8f6] [&_tr]:border-b [&_tr]:border-[#e0ebe6]', className)} {...props} />
));
TableHeader.displayName = 'TableHeader';

const TableBody = React.forwardRef<any, any>(({ className, ...props }, ref) => (
  <tbody ref={ref} className={cn('divide-y divide-[#edf3f0] bg-white [&_tr:last-child]:border-0', className)} {...props} />
));
TableBody.displayName = 'TableBody';

const TableRow = React.forwardRef<any, any>(({ className, ...props }, ref) => (
  <tr ref={ref} className={cn('transition-colors hover:bg-[#f6faf8]', className)} {...props} />
));
TableRow.displayName = 'TableRow';

const TableHead = React.forwardRef<any, any>(({ className, ...props }, ref) => (
  <th ref={ref} className={cn('h-10.5 px-4 text-left align-middle text-[11px] font-bold uppercase tracking-[0.08em] text-[#55746c] whitespace-nowrap', className)} {...props} />
));
TableHead.displayName = 'TableHead';

const TableCell = React.forwardRef<any, any>(({ className, ...props }, ref) => (
  <td ref={ref} className={cn('px-4 py-3.5 align-middle text-[#1d3e36]', className)} {...props} />
));
TableCell.displayName = 'TableCell';

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell };
