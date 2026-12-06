import { useEffect, useId, useRef, useState } from 'react';
import { AlertIcon, ChevronDownIcon } from './Icons.jsx';

export function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-[13px] font-bold text-coral-700"
    >
      <AlertIcon size={16} />
      <span>{message}</span>
    </p>
  );
}

const baseFieldClass =
  'w-full rounded-[14px] border-2 bg-paper px-4 text-[16px] font-medium text-ink placeholder:text-ink-3 transition-[box-shadow,border-color] duration-180 focus:outline-none';

export function Input({
  id,
  label,
  help,
  error,
  className = '',
  inputClassName = '',
  rightSlot = null,
  ...rest
}) {
  const autoId = useId();
  const fieldId = id || autoId;
  const helpId = help ? `${fieldId}-help` : undefined;
  const errId = error ? `${fieldId}-error` : undefined;
  const describedBy = [rest['aria-describedby'], helpId, errId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={fieldId} className="mb-2 block text-[14px] font-bold text-ink">
          {label}
        </label>
      )}
      <div className={`relative ${error ? 'animate-[shake_360ms_var(--ease-expo)]' : ''}`}>
        <input
          id={fieldId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={`${baseFieldClass} h-[52px] ${rightSlot ? 'pr-20' : ''} ${
            error
              ? 'border-coral shadow-[4px_4px_0_0_var(--color-coral)]'
              : 'border-ink focus:shadow-[4px_4px_0_0_var(--color-grape)]'
          } ${inputClassName}`.trim()}
          {...rest}
        />
        {rightSlot && (
          <div className="absolute inset-y-0 right-2 flex items-center">{rightSlot}</div>
        )}
      </div>
      {help && (
        <p id={helpId} className="mt-1.5 text-[13px] font-medium text-ink-3">
          {help}
        </p>
      )}
      <FieldError id={errId} message={error} />
    </div>
  );
}

export function PasswordInput({
  id,
  label,
  help,
  error,
  className = '',
  ...rest
}) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      id={id}
      label={label}
      help={help}
      error={error}
      className={className}
      type={visible ? 'text' : 'password'}
      rightSlot={
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-pressed={visible ? 'true' : 'false'}
          className="h-9 rounded-[10px] px-2.5 text-[13px] font-bold text-ink-2 hover:bg-ink/8 hover:text-ink"
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      }
      {...rest}
    />
  );
}

export function Textarea({
  id,
  label,
  help,
  error,
  value,
  className = '',
  textareaClassName = '',
  ...rest
}) {
  const autoId = useId();
  const fieldId = id || autoId;
  const helpId = help ? `${fieldId}-help` : undefined;
  const errId = error ? `${fieldId}-error` : undefined;
  const describedBy = [rest['aria-describedby'], helpId, errId].filter(Boolean).join(' ') || undefined;
  // ℹ core React (not a new library): useRef accesses textarea scrollHeight to auto-grow smoothly.
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(320, Math.max(120, el.scrollHeight))}px`;
  }, [value]);

  return (
    <div className={className}>
      {label && (
        <label htmlFor={fieldId} className="mb-2 block text-[14px] font-bold text-ink">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        value={value}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={`${baseFieldClass} min-h-[120px] max-h-[320px] resize-y py-3 ${
          error
            ? 'border-coral shadow-[4px_4px_0_0_var(--color-coral)] animate-[shake_360ms_var(--ease-expo)]'
            : 'border-ink focus:shadow-[4px_4px_0_0_var(--color-grape)]'
        } ${textareaClassName}`.trim()}
        {...rest}
      />
      {help && (
        <p id={helpId} className="mt-1.5 text-[13px] font-medium text-ink-3">
          {help}
        </p>
      )}
      <FieldError id={errId} message={error} />
    </div>
  );
}

export function Select({
  id,
  label,
  help,
  error,
  className = '',
  selectClassName = '',
  children,
  ...rest
}) {
  const autoId = useId();
  const fieldId = id || autoId;
  const helpId = help ? `${fieldId}-help` : undefined;
  const errId = error ? `${fieldId}-error` : undefined;
  const describedBy = [rest['aria-describedby'], helpId, errId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={fieldId} className="mb-2 block text-[14px] font-bold text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={fieldId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={`${baseFieldClass} h-[52px] appearance-none pr-10 ${
            error
              ? 'border-coral shadow-[4px_4px_0_0_var(--color-coral)]'
              : 'border-ink focus:shadow-[4px_4px_0_0_var(--color-grape)]'
          } ${selectClassName}`.trim()}
          {...rest}
        >
          {children}
        </select>
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-ink">
          <ChevronDownIcon size={20} />
        </span>
      </div>
      {help && (
        <p id={helpId} className="mt-1.5 text-[13px] font-medium text-ink-3">
          {help}
        </p>
      )}
      <FieldError id={errId} message={error} />
    </div>
  );
}
