import { useEffect, useState } from 'react';
import { Box } from 'lucide-react';
import { getCachedNftSnapshot, subscribeNftSnapshot } from '../three/nftSnapshotRenderer';
import type { NftGiftDefinition } from '../data/nftGifts';

interface Nft3DPreviewProps {
  gift: Pick<NftGiftDefinition, 'id' | 'name' | 'description' | 'theme' | 'iconKey' | 'accentHex' | 'rarity'>;
  className?: string;
  compact?: boolean;
  showBadge?: boolean;
  onInspect3D?: () => void;
  ariaLabel?: string;
}

/**
 * Renders the bespoke procedural 3D PBR sculpture for any NFT gift via the shared
 * offscreen snapshot queue (1 temporary WebGL context for the entire catalog).
 */
export function Nft3DPreview({
  gift,
  className = 'h-36',
  compact = false,
  showBadge = false,
  onInspect3D,
  ariaLabel,
}: Nft3DPreviewProps) {
  const [src, setSrc] = useState<string | null>(() => getCachedNftSnapshot(gift));

  useEffect(() => {
    let active = true;
    const cached = getCachedNftSnapshot(gift);
    setSrc(cached);
    if (cached) return;
    const unsub = subscribeNftSnapshot(gift, (url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
      unsub();
    };
  }, [gift.id, gift.accentHex, gift.iconKey, gift.rarity, gift.name, gift.description, gift.theme]);

  const inner = (
    <div
      className={`w-full rounded-xl border border-white/[0.08] bg-[#0E1116] flex items-center justify-center relative overflow-hidden ${className} ${
        onInspect3D ? 'group cursor-pointer hover:border-white/25 transition-colors' : ''
      }`}
      style={{
        backgroundImage: `radial-gradient(ellipse 68% 78% at 50% 48%, ${gift.accentHex}2e 0%, ${gift.accentHex}0d 46%, #0E1116 85%)`,
      }}
    >
      {/* Subtle circular studio stage horizon */}
      <div
        className="w-28 h-28 rounded-full border absolute pointer-events-none opacity-65"
        style={{ borderColor: `${gift.accentHex}28` }}
      />

      {src ? (
        <img
          src={src}
          alt={gift.name}
          draggable={false}
          className={`w-full h-full object-contain relative z-10 transition-transform duration-300 ${
            onInspect3D ? 'group-hover:scale-[1.06]' : ''
          }`}
        />
      ) : (
        <div
          className={`${
            compact ? 'w-9 h-9 rounded-lg' : 'w-14 h-14 rounded-2xl'
          } border bg-[#0E1118] flex items-center justify-center relative z-10`}
          style={{
            borderColor: `${gift.accentHex}45`,
            boxShadow: `0 8px 24px -8px ${gift.accentHex}55`,
          }}
        >
          <Box className={compact ? 'w-4 h-4' : 'w-7 h-7'} style={{ color: gift.accentHex }} />
        </div>
      )}

      {showBadge && (
        <span className="absolute bottom-2 right-2 z-20 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0B0D13]/90 border border-white/[0.14] text-[10px] font-mono text-[#F1F5F9] group-hover:border-[#7DD3FC]/60 transition-colors">
          <Box className="w-3 h-3 text-[#7DD3FC]" />
          <span>3D</span>
        </span>
      )}
    </div>
  );

  if (!onInspect3D) return inner;

  return (
    <button
      type="button"
      onClick={onInspect3D}
      aria-label={ariaLabel || `Inspect ${gift.name} in 3D`}
      className="w-full text-left block p-0 bg-transparent border-0"
    >
      {inner}
    </button>
  );
}
