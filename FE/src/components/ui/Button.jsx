const VARIANT_CLASSES = {
  primary: 'bg-grape text-white hover:bg-grape-600',
  secondary: 'bg-paper text-ink hover:bg-cream-2',
  accent: 'bg-sun text-ink hover:bg-sun-100',
  success: 'bg-mint text-ink hover:bg-mint-100',
  danger: 'bg-coral text-ink hover:bg-coral-100',
  ghost: 'bg-transparent text-ink border-transparent shadow-none hover:bg-ink/8',
};

const SIZE_CLASSES = {
  sm: 'h-[40px] px-4 text-[14px] font-bold rounded-[12px]',
  md: 'h-[48px] px-[22px] text-[16px] font-bold rounded-[14px]',
  lg: 'h-[60px] px-[30px] text-[18px] font-bold rounded-[18px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon = null,
  trailingIcon = null,
  rotateLeadingPlus = false,
  type = 'button',
  className = '',
  children,
  ...rest
}) {
  const isGhost = variant === 'ghost';
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading ? 'true' : undefined}
      className={`group inline-flex items-center justify-center gap-2 select-none whitespace-nowrap transition-[transform,box-shadow,background-color] duration-180 ${
        isGhost
          ? 'border-2 border-transparent active:scale-[0.98]'
          : 'pop pop-interactive'
      } ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${
        SIZE_CLASSES[size] || SIZE_CLASSES.md
      } ${
        isDisabled
          ? 'opacity-50 hatch shadow-none! transform-none! pointer-events-none'
          : ''
      } ${className}`.trim()}
      {...rest}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className={`inline-block h-[18px] w-[18px] rounded-full border-[2.5px] ${
            variant === 'primary'
              ? 'border-white/35 border-t-white'
              : 'border-ink/25 border-t-ink'
          } animate-[spin_.7s_linear_infinite]`}
        />
      ) : (
        icon && (
          <span
            className={`inline-flex shrink-0 transition-transform duration-180 ${
              rotateLeadingPlus ? 'group-hover:rotate-90' : ''
            }`}
          >
            {icon}
          </span>
        )
      )}
      <span>{children}</span>
      {!loading && trailingIcon && (
        <span className="inline-flex shrink-0 transition-transform duration-180 group-hover:translate-x-1">
          {trailingIcon}
        </span>
      )}
    </button>
  );
}

export function IconButton({
  label,
  size = 'md',
  variant = 'secondary',
  className = '',
  children,
  type = 'button',
  disabled = false,
  ...rest
}) {
  const box = size === 'sm' ? 'h-9 w-9 rounded-[10px]' : 'h-11 w-11 rounded-[12px]';
  const isGhost = variant === 'ghost';

  return (
    <button
      type={type}
      aria-label={label}
      disabled={disabled}
      className={`inline-flex shrink-0 items-center justify-center ${box} ${
        isGhost
          ? 'bg-transparent text-ink hover:bg-ink/8'
          : `pop pop-interactive ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.secondary}`
      } ${disabled ? 'opacity-50 hatch shadow-none! transform-none!' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
