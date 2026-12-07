import { Flo } from './Flo.jsx';

export function EmptyState({
  mood = 'curious',
  floSize = 96,
  title,
  description,
  action = null,
  className = '',
}) {
  return (
    <div className={`mx-auto flex max-w-[320px] flex-col items-center py-8 text-center ${className}`.trim()}>
      <Flo size={floSize} mood={mood} />
      <h3 className="mt-4 font-[family-name:var(--font-display)] text-[20px] font-bold leading-snug text-ink">
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 text-[15px] font-medium text-ink-2">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
