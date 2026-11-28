export type ButtonVariant = 'primary' | 'secondary' | 'danger';

const BASE =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-sm px-6 py-3 font-display text-base font-extrabold italic uppercase leading-none tracking-wide transition-[transform,filter,box-shadow] duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 disabled:pointer-events-none disabled:opacity-50';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-[image:var(--sun)] text-accent-ink neon-shadow hover:brightness-110 hover:saturate-125',
  secondary:
    'border border-accent bg-surface/60 text-ink shadow-[inset_0_0_12px_-4px_var(--color-accent)] hover:bg-accent/15',
  danger: 'bg-danger text-black neon-shadow hover:brightness-110',
};

export function buttonClasses(variant: ButtonVariant = 'primary', extra = ''): string {
  return [BASE, VARIANTS[variant], extra].filter(Boolean).join(' ');
}
