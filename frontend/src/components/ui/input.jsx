import * as React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils.js';

const Input = React.forwardRef(({ className, type, ...props }, ref) => (
  <input
    type={type}
    className={cn(
      'flex h-10 w-full rounded-xl border border-[#d2e2db] bg-white px-3 py-2 text-sm text-[#102924] shadow-xs transition placeholder:text-[#92aba3] hover:border-[#b8d1c6] focus-visible:border-[#184a3a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184a3a]/15 disabled:cursor-not-allowed disabled:bg-[#f5f8f7] disabled:opacity-60',
      className,
    )}
    ref={ref}
    {...props}
  />
));
Input.displayName = 'Input';

const PasswordInput = React.forwardRef(({ className, wrapperClassName, icon: Icon, ...props }, ref) => {
  const [visible, setVisible] = React.useState(false);
  return (
    <div className={cn('relative', wrapperClassName)}>
      {Icon && (
        <Icon size={15} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b8b82]" />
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
        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#6b8b82] transition hover:bg-[#edf6f1] hover:text-[#184a3a] cursor-pointer"
      >
        {visible ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  );
});
PasswordInput.displayName = 'PasswordInput';

const Textarea = React.forwardRef(({ className, ...props }, ref) => (
  <textarea
    className={cn(
      'flex min-h-[84px] w-full rounded-xl border border-[#d2e2db] bg-white px-3 py-2.5 text-sm leading-relaxed text-[#102924] shadow-xs transition placeholder:text-[#92aba3] hover:border-[#b8d1c6] focus-visible:border-[#184a3a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184a3a]/15 disabled:cursor-not-allowed disabled:bg-[#f5f8f7] disabled:opacity-60',
      className,
    )}
    ref={ref}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export { Input, PasswordInput, Textarea };
