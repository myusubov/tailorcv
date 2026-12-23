import Image from 'next/image';

import { LANDING_ASSETS } from './landing-content';

const SHOW_ASSET_SPEC = process.env.NODE_ENV !== 'production';

interface AssetSlotProps {
  assetId: keyof typeof LANDING_ASSETS;
  sizes: string;
  className?: string;
}

/**
 * Renders a manifest screenshot, or a pattern-paper placeholder until its
 * `src` is set. Outside production the placeholder also shows which file to
 * add and what to capture.
 */
export function AssetSlot({ assetId, sizes, className = '' }: AssetSlotProps) {
  const asset = LANDING_ASSETS[assetId];

  if (asset.src) {
    return (
      <div
        className={`relative overflow-hidden border border-landing-rule bg-landing-sheet ${className}`}
        style={{ aspectRatio: asset.aspect }}
      >
        <Image
          src={asset.src}
          alt={asset.alt}
          fill
          sizes={sizes}
          className="object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      className={`landing-grid-paper relative ${className}`}
      style={{ aspectRatio: asset.aspect }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 border border-dashed border-landing-ink-muted/50"
      />
      <div className="absolute inset-x-0 bottom-0 p-5">
        <p className="text-[0.9375rem] font-semibold text-landing-ink">
          {asset.caption}
        </p>
        <p className="text-sm text-landing-ink-muted">
          Screenshot coming soon
        </p>
        {SHOW_ASSET_SPEC ? (
          <p className="mt-3 max-w-[46ch] font-landing-mono text-xs leading-relaxed text-landing-ink-muted">
            Add {asset.file} ({asset.size}). {asset.capture}
          </p>
        ) : null}
      </div>
    </div>
  );
}
