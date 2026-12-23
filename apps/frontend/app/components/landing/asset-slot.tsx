import Image from 'next/image';

import { LANDING_ASSETS } from './landing-content';

const SHOW_ASSET_SPEC = process.env.NODE_ENV !== 'production';

interface AssetSlotProps {
  assetId: keyof typeof LANDING_ASSETS;
  sizes: string;
  className?: string;
}

/**
 * Renders a manifest screenshot, or an empty placeholder until its
 * `src` is set. Outside production the placeholder also shows which file to
 * add and what to capture.
 */
export function AssetSlot({ assetId, sizes, className = '' }: AssetSlotProps) {
  const asset = LANDING_ASSETS[assetId];

  if (asset.src) {
    return (
      <div
        className={`border-landing-rule bg-landing-sheet relative overflow-hidden rounded-xl border ${className}`}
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
      className={`bg-landing-placeholder relative overflow-hidden rounded-xl ${className}`}
      style={{ aspectRatio: asset.aspect }}
    >
      <div
        aria-hidden="true"
        className="border-landing-ink/20 absolute inset-2.5 rounded-md border-2 border-dashed"
      />
      <div className="absolute inset-x-0 bottom-0 p-7">
        <p className="text-landing-ink text-[0.9375rem] font-semibold">
          {asset.caption}
        </p>
        <p className="text-landing-ink-muted text-sm">Screenshot coming soon</p>
        {SHOW_ASSET_SPEC ? (
          <p className="font-landing-mono text-landing-ink-muted mt-3 max-w-[46ch] text-xs leading-relaxed">
            Add {asset.file} ({asset.size}). {asset.capture}
          </p>
        ) : null}
      </div>
    </div>
  );
}
