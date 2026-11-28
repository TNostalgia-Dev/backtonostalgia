import { useId, type InputHTMLAttributes, type Ref } from 'react';

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** Oculta la etiqueta visualmente, pero la mantiene para lectores de pantalla. */
  hideLabel?: boolean;
  /** Mensaje de ayuda o de error bajo el campo. */
  hint?: string;
  invalid?: boolean;
  ref?: Ref<HTMLInputElement>;
}

export function TextInput({
  label,
  hideLabel = false,
  hint,
  invalid = false,
  className = '',
  id,
  ...props
}: TextInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={inputId}
        className={
          hideLabel ? 'sr-only' : 'font-display text-sm font-semibold tracking-widest uppercase'
        }
      >
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={invalid || undefined}
        aria-describedby={hint === undefined ? undefined : hintId}
        className={`bg-bg/70 font-body text-ink placeholder:text-muted min-h-12 w-full rounded-sm border px-3 py-2 text-2xl disabled:opacity-50 ${
          invalid ? 'border-danger' : 'border-line focus:border-accent'
        } ${className}`}
        {...props}
      />
      {hint !== undefined && (
        <p id={hintId} className={invalid ? 'text-danger' : 'text-muted'}>
          {hint}
        </p>
      )}
    </div>
  );
}
