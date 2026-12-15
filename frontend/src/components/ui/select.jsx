import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils.js';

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
const Select = React.forwardRef(({ className, wrapperClassName, children, ...props }, ref) => {
  const { wrapperCls, selectCls } = partitionSelectClasses(className);
  const isFullWidth = /\bw-full\b/.test(wrapperCls) || /\bw-full\b/.test(wrapperClassName || '');
  return (
    <div className={cn('relative items-center', isFullWidth ? 'flex' : 'inline-flex', wrapperCls, wrapperClassName)}>
      <select
        ref={ref}
        className={cn(
          'h-9.5 w-full appearance-none rounded-xl border border-[#d2e2db] bg-white pl-3 pr-8 text-[12.5px] font-semibold text-[#133b30] shadow-xs transition hover:border-[#b7d0c5] focus:border-[#184a3a] focus:outline-none focus:ring-2 focus:ring-[#184a3a]/15 disabled:cursor-not-allowed disabled:bg-[#f5f8f7] disabled:opacity-65 cursor-pointer',
          selectCls,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        size={14}
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5b7a72]"
      />
    </div>
  );
});
Select.displayName = 'Select';

export { Select };
