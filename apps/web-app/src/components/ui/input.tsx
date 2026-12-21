import * as React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef<any, any>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    className={cn(
      'flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0b1f3a] shadow-xs transition placeholder:text-slate-400 hover:border-slate-300 focus-visible:border-[#2c63ea] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2c63ea]/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60',
      className,
    )}
    ref={ref}
    {...props}
  />
));
Input.displayName = 'Input';

const PasswordInput = React.forwardRef<any, any>(({ className, wrapperClassName, icon: Icon, ...props }, ref) => {
  const [visible, setVisible] = React.useState(false);
  return (
    <div className={cn('relative', wrapperClassName)}>
      {Icon && (
        <Icon size={15} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      )}
      <Input
        ref={ref}
        type={visible ? 'text' : 'password'}
        className={cn(Icon ? 'pl-10 pr-10' : 'pr-10', className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible(v => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-[#0b1f3a] cursor-pointer"
      >
        {visible ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  );
});
PasswordInput.displayName = 'PasswordInput';

const Textarea = React.forwardRef<any, any>(({ className, ...props }, ref) => (
  <textarea
    className={cn(
      'flex min-h-[84px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm leading-relaxed text-[#0b1f3a] shadow-xs transition placeholder:text-slate-400 hover:border-slate-300 focus-visible:border-[#2c63ea] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2c63ea]/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60',
      className,
    )}
    ref={ref}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export { Input, PasswordInput, Textarea };
