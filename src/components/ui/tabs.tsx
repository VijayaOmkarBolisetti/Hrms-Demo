import * as TabsPrimitive from '@radix-ui/react-tabs';
import type { ComponentPropsWithoutRef, ElementRef, ReactNode } from 'react';
import { forwardRef } from 'react';
import { cn } from '@/shared/utils/cn';

export const TabsRoot = TabsPrimitive.Root;
export const TabsContent = TabsPrimitive.Content;

export const TabsList = forwardRef<
  ElementRef<typeof TabsPrimitive.List>,
  ComponentPropsWithoutRef<typeof TabsPrimitive.List> & {
    variant?: 'pills' | 'underline';
  }
>(({ className, variant = 'underline', ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      'flex overflow-x-auto scrollbar-thin',
      variant === 'underline' && 'gap-1 border-b border-surface-200',
      variant === 'pills' && 'gap-2 rounded-2xl bg-surface-100 p-1.5',
      className,
    )}
    {...props}
  />
));
TabsList.displayName = 'TabsList';

export const TabsTrigger = forwardRef<
  ElementRef<typeof TabsPrimitive.Trigger>,
  ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & {
    variant?: 'pills' | 'underline';
    icon?: ReactNode;
  }
>(({ className, variant = 'underline', icon, children, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      'inline-flex shrink-0 items-center gap-2 text-sm font-medium transition-colors duration-200',
      'outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40',
      'disabled:pointer-events-none disabled:opacity-50',
      variant === 'underline' && 'border-b-2 px-4 py-3',
      variant === 'underline' &&
        'border-transparent text-surface-500 hover:text-surface-700 data-[state=active]:border-brand-600 data-[state=active]:text-brand-800',
      variant === 'pills' && 'rounded-xl px-5 py-2.5',
      variant === 'pills' &&
        'text-surface-500 hover:bg-white/60 hover:text-surface-700 data-[state=active]:bg-white data-[state=active]:text-surface-900 data-[state=active]:shadow-sm',
      className,
    )}
    {...props}
  >
    {icon}
    {children}
  </TabsPrimitive.Trigger>
));
TabsTrigger.displayName = 'TabsTrigger';
