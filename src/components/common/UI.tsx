import React, { useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { cn } from '@/utils/format';

export function Card({
  children,
  className,
  padding = true,
}: {
  children: React.ReactNode;
  className?: string;
  padding?: boolean;
}) {
  return (
    <div
      className={cn(
        'bg-cream border border-champagne/60 rounded-[16px] shadow-editorial transition-colors duration-200',
        padding && 'p-5 sm:p-6',
        className
      )}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-5 mb-6 border-b border-champagne/40">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-espresso">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-warm-grey">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-espresso text-cream hover:bg-espresso/90 shadow-sm',
    secondary: 'bg-dusty-rose/80 text-espresso hover:bg-dusty-rose',
    outline: 'border border-champagne bg-cream text-espresso hover:bg-ivory',
    ghost: 'text-espresso hover:bg-dusty-rose/30',
    danger: 'bg-red-700 text-white hover:bg-red-800',
  };
  const sizes: Record<ButtonSize, string> = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-base',
  };
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-champagne focus:ring-offset-2 focus:ring-offset-ivory disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

type BadgeVariant = 'ivory' | 'rose' | 'sage' | 'champagne' | 'espresso' | 'danger';

export function Badge({
  children,
  variant = 'ivory',
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  const styles: Record<BadgeVariant, string> = {
    ivory: 'bg-ivory text-espresso border-champagne/50',
    rose: 'bg-dusty-rose/60 text-espresso border-dusty-rose',
    sage: 'bg-sage/70 text-espresso border-sage',
    champagne: 'bg-champagne/40 text-espresso border-champagne',
    espresso: 'bg-espresso text-cream border-espresso',
    danger: 'bg-red-50 text-red-800 border-red-200',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  icon,
  accent = 'champagne',
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: React.ReactNode;
  accent?: 'champagne' | 'rose' | 'sage' | 'espresso';
}) {
  const accentBg = {
    champagne: 'bg-champagne/30 text-espresso border border-champagne/50',
    rose: 'bg-dusty-rose/60 text-espresso border border-dusty-rose',
    sage: 'bg-sage/60 text-espresso border border-sage',
    espresso: 'bg-espresso text-cream border border-espresso',
  }[accent];

  const topAccent = {
    champagne: 'border-t-2 border-t-champagne',
    rose: 'border-t-2 border-t-dusty-rose',
    sage: 'border-t-2 border-t-sage',
    espresso: 'border-t-2 border-t-espresso',
  }[accent];

  return (
    <Card className={cn('p-4 sm:p-5', topAccent)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-warm-grey">
            {label}
          </p>
          <p className="mt-1.5 font-serif text-xl sm:text-2xl font-semibold text-espresso tracking-tight">
            {value}
          </p>
          {subtext && <p className="mt-1 text-xs text-warm-grey leading-snug">{subtext}</p>}
        </div>
        {icon && <div className={cn('p-2.5 rounded-xl shrink-0', accentBg)}>{icon}</div>}
      </div>
    </Card>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="text-center py-12 px-6">
      <div className="mx-auto w-12 h-12 rounded-2xl bg-ivory border border-champagne/50 flex items-center justify-center text-warm-grey mb-4">
        {icon}
      </div>
      <h3 className="font-serif text-lg font-semibold text-espresso">{title}</h3>
      <p className="mt-1.5 text-sm text-warm-grey max-w-md mx-auto">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </Card>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const widths = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  }[size];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-espresso/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'w-full bg-cream border border-champagne/60 rounded-2xl shadow-editorial-lg max-h-[90vh] flex flex-col overflow-hidden',
          widths
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-champagne/40 bg-ivory/60">
          <div>
            <h2 id="modal-title" className="font-serif text-xl font-semibold text-espresso">
              {title}
            </h2>
            {subtitle && <p className="text-xs text-warm-grey mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-warm-grey hover:text-espresso hover:bg-dusty-rose/30 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = true,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-full bg-dusty-rose/60 text-espresso shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-espresso/90 leading-relaxed">{message}</p>
      </div>
      <div className="mt-6 flex justify-end gap-2.5">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant={danger ? 'danger' : 'primary'}
          onClick={async () => {
            await onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }
>(({ label, error, className, id, ...props }, ref) => {
  const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-espresso/90">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={cn(
          'w-full rounded-lg border border-champagne/70 bg-white px-3 py-2 text-sm text-espresso placeholder:text-warm-grey/60 focus:border-espresso focus:outline-none focus:ring-2 focus:ring-champagne/50 disabled:bg-ivory',
          error && 'border-red-500',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
});
Input.displayName = 'Input';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string }
>(({ label, error, className, id, children, ...props }, ref) => {
  const selectId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-medium text-espresso/90">
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        className={cn(
          'w-full rounded-lg border border-champagne/70 bg-white px-3 py-2 text-sm text-espresso focus:border-espresso focus:outline-none focus:ring-2 focus:ring-champagne/50',
          error && 'border-red-500',
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
});
Select.displayName = 'Select';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }
>(({ label, error, className, id, ...props }, ref) => {
  const taId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={taId} className="block text-xs font-medium text-espresso/90">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={taId}
        className={cn(
          'w-full rounded-lg border border-champagne/70 bg-white px-3 py-2 text-sm text-espresso placeholder:text-warm-grey/60 focus:border-espresso focus:outline-none focus:ring-2 focus:ring-champagne/50',
          error && 'border-red-500',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
});
Textarea.displayName = 'Textarea';
