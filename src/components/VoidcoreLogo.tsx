import { useId } from 'react';

interface VoidcoreLogoProps {
  className?: string;
  size?: number;
  withText?: boolean;
}

/**
 * VOIDCORE Emblem — exact hexagonal metallic V + crimson diamond core identity,
 * refined with brushed obsidian-silver gradients and #7DD3FC / #0284C7 core.
 */
export function VoidcoreLogo({ className = '', size = 28, withText = false }: VoidcoreLogoProps) {
  const uid = useId().replace(/:/g, '');
  const metalId = `vcMetal_${uid}`;
  const coreId = `vcCore_${uid}`;
  const edgeId = `vcEdge_${uid}`;

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 group ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
      >
        <defs>
          <linearGradient id={metalId} x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="42%" stopColor="#B8B8C2" />
            <stop offset="100%" stopColor="#42424C" />
          </linearGradient>
          <linearGradient id={edgeId} x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#94A3B8" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.65" />
          </linearGradient>
          <linearGradient id={coreId} x1="28" y1="14" x2="36" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="52%" stopColor="#7DD3FC" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </defs>
        <path
          d="M32 4L56 18V46L32 60L8 46V18L32 4Z"
          stroke={`url(#${edgeId})`}
          strokeWidth="2.4"
          fill="#10151E"
        />
        <path
          d="M32 9L51.5 20.3V43.7L32 55L12.5 43.7V20.3L32 9Z"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1"
          fill="none"
        />
        <path
          d="M19 20L32 46L45 20H37.5L32 32.5L26.5 20H19Z"
          fill={`url(#${metalId})`}
        />
        <path
          d="M32 14L36 22L32 28L28 22L32 14Z"
          fill={`url(#${coreId})`}
        />
      </svg>
      {withText && (
        <span className="font-display font-semibold tracking-[0.2em] text-[15px] text-[#F1F5F9] group-hover:text-white transition-colors">
          VOIDCORE
        </span>
      )}
    </span>
  );
}
