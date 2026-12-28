interface VdLogoProps {
  variant?: 'dark' | 'light';
  className?: string;
}

/** Vision Designers "V" mark. Dark = green tile (for light backgrounds), light = white tile. */
export function VdLogo({ variant = 'dark', className = 'w-10 h-10' }: VdLogoProps) {
  const tile = variant === 'dark' ? '#0F4C3A' : '#FFFFFF';
  const mark = variant === 'dark' ? '#FFFFFF' : '#0F4C3A';
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Vision Designers Logo">
      <rect width="64" height="64" rx="14" fill={tile} />
      <path d="M16 14 L32 46 L48 14 L42 14 L32 34 L22 14 Z" fill={mark} />
      <path d="M26 14 L32 26 L38 14 Z" fill="#E65100" />
      <circle cx="32" cy="51" r="2.5" fill="#E65100" />
    </svg>
  );
}

/** Same mark as an HTML string, for print sheets and receipts. */
export const VD_LOGO_DARK_SVG =
  '<svg viewBox="0 0 64 64" width="44" height="44" aria-label="Vision Designers Logo"><rect width="64" height="64" rx="14" fill="#0F4C3A"/><path d="M16 14 L32 46 L48 14 L42 14 L32 34 L22 14 Z" fill="#FFFFFF"/><path d="M26 14 L32 26 L38 14 Z" fill="#E65100"/><circle cx="32" cy="51" r="2.5" fill="#E65100"/></svg>';
