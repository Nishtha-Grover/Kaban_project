export function Card({ interactive = false, className = '', children, ...rest }) {
  return (
    <div
      className={`pop ${interactive ? 'pop-interactive' : ''} rounded-[24px] bg-paper p-6 ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}
