import { getInitials, resolveMediaUrl } from '../../utils/format';

const SIZE_CLASSES = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-24 w-24 text-2xl',
  '2xl': 'h-32 w-32 text-3xl',
};

export default function Avatar({
  user,
  src,
  name,
  size = 'md',
  online = false,
  ring = false,
  className = '',
}) {
  const imageUrl = resolveMediaUrl(src ?? user?.avatar);
  const displayName = name ?? user?.name ?? 'Alap User';
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <span className={`relative inline-flex shrink-0 select-none ${className}`}>
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={displayName}
          loading="lazy"
          className={`${sizeClass} rounded-full object-cover bg-subtle ${
            ring ? 'ring-2 ring-accent ring-offset-2 ring-offset-card' : 'border border-line'
          }`}
        />
      ) : (
        <span
          aria-label={displayName}
          className={`${sizeClass} inline-flex items-center justify-center rounded-full bg-subtle font-display font-semibold text-ink ${
            ring ? 'ring-2 ring-accent ring-offset-2 ring-offset-card' : 'border border-line'
          }`}
        >
          {getInitials(displayName)}
        </span>
      )}
      {online && (
        <span
          title="Active now"
          className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-card"
        />
      )}
    </span>
  );
}
