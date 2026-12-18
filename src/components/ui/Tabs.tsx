import {
  createContext,
  useContext,
  useState,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from './cn';

interface TabsContextValue {
  value: string;
  onValueChange: (next: string) => void;
  variant: 'pills' | 'underline';
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext(): TabsContextValue {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error('Tabs subcomponents must be used within <Tabs>');
  return ctx;
}

export interface TabsProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  variant?: 'pills' | 'underline';
  className?: string;
  children: ReactNode;
}

export function Tabs({
  value,
  defaultValue = '',
  onValueChange,
  variant = 'pills',
  className,
  children,
}: TabsProps): ReactElement {
  const [internal, setInternal] = useState(defaultValue);
  const current = value !== undefined ? value : internal;

  const handleChange = (next: string) => {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };

  return (
    <TabsContext.Provider value={{ value: current, onValueChange: handleChange, variant }}>
      <div className={cn('w-full', className)}>{children}</div>
    </TabsContext.Provider>
  );
}

export interface TabsListProps extends HTMLAttributes<HTMLDivElement> {}

export function TabsList({ className, ...props }: TabsListProps): ReactElement {
  const { variant } = useTabsContext();
  return (
    <div
      role="tablist"
      className={cn(
        'flex items-center gap-1.5 overflow-x-auto no-scrollbar',
        variant === 'pills'
          ? 'rounded-xl bg-paper-subtle/80 p-1'
          : 'border-b border-border gap-4',
        className,
      )}
      {...props}
    />
  );
}

export interface TabsTriggerProps extends HTMLAttributes<HTMLButtonElement> {
  value: string;
  disabled?: boolean;
}

export function TabsTrigger({
  value,
  disabled,
  className,
  children,
  ...props
}: TabsTriggerProps): ReactElement {
  const { value: current, onValueChange, variant } = useTabsContext();
  const active = current === value;

  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      disabled={disabled}
      onClick={() => onValueChange(value)}
      className={cn(
        'inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap text-sm font-medium transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
        variant === 'pills' &&
          cn(
            'rounded-lg px-3.5 py-1.5',
            active
              ? 'bg-paper-elevated text-ink shadow-xs'
              : 'text-ink-muted hover:text-ink',
          ),
        variant === 'underline' &&
          cn(
            'relative px-1 pb-2.5 pt-1',
            active
              ? 'text-vermilion after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-vermilion'
              : 'text-ink-muted hover:text-ink',
          ),
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export interface TabsContentProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
}

export function TabsContent({
  value,
  className,
  children,
  ...props
}: TabsContentProps): ReactElement | null {
  const { value: current } = useTabsContext();
  if (current !== value) return null;
  return (
    <div role="tabpanel" className={cn('mt-4', className)} {...props}>
      {children}
    </div>
  );
}
