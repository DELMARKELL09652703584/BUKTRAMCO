import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-[#2c63ea] text-white shadow-xs hover:bg-[#1f51cf] active:scale-[0.99]',
        destructive: 'bg-destructive text-destructive-foreground shadow-xs hover:bg-rose-700 active:scale-[0.99]',
        outline: 'border border-slate-200 bg-white text-[#0b1f3a] shadow-xs hover:bg-slate-50 hover:border-slate-300 active:scale-[0.99]',
        secondary: 'bg-[#eff6ff] text-[#1f51cf] hover:bg-[#dbeafe] active:scale-[0.99]',
        ghost: 'text-slate-600 hover:bg-slate-100 hover:text-[#0b1f3a]',
        link: 'text-[#2c63ea] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-11 rounded-xl px-6 text-[15px]',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

const Button = React.forwardRef<any, any>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...props}
    />
  );
});
Button.displayName = 'Button';

export { Button };
