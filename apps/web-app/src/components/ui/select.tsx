import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

function partitionSelectClasses(className = '') {
  const wrapper = [];
  const select = [];
  for (const token of String(className).split(/\s+/).filter(Boolean)) {
    if (/^(?:m[tblrxy]?-|w-full$)/.test(token)) {
      wrapper.push(token);
    } else {
      select.push(token);
    }
  }
  return { wrapperCls: wrapper.join(' '), selectCls: select.join(' ') };
}

/**
 * Consistent styled native select element with a vertically centered chevron across portals and mobile views.
 */
const Select = React.forwardRef<any, any>(({ className, wrapperClassName, children, ...props }, ref) => {
  const { wrapperCls, selectCls } = partitionSelectClasses(className);
  const isFullWidth = /\bw-full\b/.test(wrapperCls) || /\bw-full\b/.test(wrapperClassName || '');
  return (
    <div className={cn('relative items-center', isFullWidth ? 'flex' : 'inline-flex', wrapperCls, wrapperClassName)}>
      <select
        ref={ref}
        className={cn(
          'h-9.5 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-[12.5px] font-semibold text-[#0b1f3a] shadow-xs transition hover:border-slate-300 focus:border-[#2c63ea] focus:outline-none focus:ring-2 focus:ring-[#2c63ea]/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-65 cursor-pointer',
          selectCls,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        size={14}
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
      />
    </div>
  );
});
Select.displayName = 'Select';

export { Select };
