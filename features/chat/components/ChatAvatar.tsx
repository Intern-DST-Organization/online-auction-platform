'use client';

interface ChatAvatarProps {
  src?: string | null;
  label: string;
  variant: 'user' | 'visitor' | 'admin';
  size?: 'sm' | 'md';
}

const VARIANT_CLASSES: Record<ChatAvatarProps['variant'], string> = {
  admin: 'bg-[#006f9b] text-white',
  user: 'bg-[#e6f3f8] text-[#006591]',
  visitor: 'bg-slate-200 text-slate-700',
};

const SIZE_CLASSES: Record<NonNullable<ChatAvatarProps['size']>, string> = {
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-xs',
};

export function ChatAvatar({
  src,
  label,
  variant,
  size = 'sm',
}: ChatAvatarProps) {
  const initial = (label.trim().charAt(0) || '?').toUpperCase();

  if (src) {
    return (
      <img
        src={src}
        alt={label}
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full border border-outline-variant/60 object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      title={label}
      className={`${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} inline-flex shrink-0 items-center justify-center rounded-full font-semibold uppercase select-none`}
    >
      {variant === 'admin' ? 'A' : initial}
    </span>
  );
}
