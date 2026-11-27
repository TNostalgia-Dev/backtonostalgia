export type ButtonVariant = 'primary' | 'secondary' | 'danger';

const BASE =
  'inline-flex min-h-12 items-center justify-center gap-2 border-2 px-5 py-3 font-display text-xs uppercase leading-none tracking-wider transition-transform pixel-shadow active:translate-x-0.5 active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'border-ink bg-accent text-accent-ink hover:brightness-110',
  secondary: 'border-line bg-surface text-ink hover:border-accent',
  danger: 'border-ink bg-danger text-black hover:brightness-110',
};

export function buttonClasses(variant: ButtonVariant = 'primary', extra = ''): string {
  return [BASE, VARIANTS[variant], extra].filter(Boolean).join(' ');
}
