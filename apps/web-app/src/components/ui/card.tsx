import * as React from 'react';
import { cn } from '@/lib/utils';

const Card = React.forwardRef<any, any>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'rounded-2xl border border-emerald-950/[0.08] bg-card text-card-foreground shadow-[0_1px_2px_rgba(15,42,36,0.04),0_8px_22px_-12px_rgba(15,42,36,0.1)]',
      className,
    )}
    {...props}
  />
));
Card.displayName = 'Card';

const CardHeader = React.forwardRef<any, any>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('flex flex-col space-y-1 p-5 sm:px-6 sm:py-5', className)} {...props} />
));
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<any, any>(({ className, ...props }, ref) => (
  <h3 ref={ref} className={cn('text-[15.5px] font-bold leading-snug tracking-tight text-[#0f2922]', className)} {...props} />
));
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<any, any>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn('text-[12.5px] leading-relaxed text-[#5b7a72]', className)} {...props} />
));
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<any, any>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('p-5 pt-0 sm:px-6 sm:pb-6', className)} {...props} />
));
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<any, any>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('flex items-center p-5 pt-0', className)} {...props} />
));
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
