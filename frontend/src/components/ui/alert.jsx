import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils.js';

const alertVariants = cva(
  'relative w-full rounded-xl border px-4 py-3 text-xs leading-relaxed flex items-start gap-3',
  {
    variants: {
      variant: {
        default: 'border-slate-200 bg-slate-50/80 text-slate-600',
        mint: 'border-blue-200 bg-[#eff6ff] text-[#1d4ed8]',
        warning: 'border-amber-200 bg-amber-50 text-amber-900',
        destructive: 'border-rose-200 bg-rose-50 text-rose-800',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

const Alert = React.forwardRef(({ className, variant, ...props }, ref) => (
  <div ref={ref} role="alert" className={cn(alertVariants({ variant }), className)} {...props} />
));
Alert.displayName = 'Alert';

const AlertTitle = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} data-slot="alert-title" className={cn('font-bold leading-snug tracking-tight', className)} {...props} />
));
AlertTitle.displayName = 'AlertTitle';

const AlertDescription = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('mt-0 [[data-slot=alert-title]+&]:mt-1 text-xs leading-relaxed opacity-95', className)} {...props} />
));
AlertDescription.displayName = 'AlertDescription';

export { Alert, AlertTitle, AlertDescription };
