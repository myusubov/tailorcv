import type { ReactNode } from 'react';

import { GlassLensFilter } from './glass-lens-filter';
import glass from './glass.module.css';
import { useGlassLens } from './use-glass-lens';

// The panel finds its SVG filter by this id, so a page can hold only one GlassPanel.
const LENS_ID = 'glass-lens';

type GlassPanelProps = {
  className: string;
  children: ReactNode;
};

/** Renders a glass surface that also bends the page behind its edge in Chrome and Edge. */
export function GlassPanel({ className, children }: GlassPanelProps) {
  const { panelRef, lens } = useGlassLens();

  return (
    <>
      {lens && <GlassLensFilter id={LENS_ID} {...lens} />}

      <div
        ref={panelRef}
        className={`${glass.glass} ${className}`}
        style={
          lens
            ? { backdropFilter: `url(#${LENS_ID}) saturate(1.5)` }
            : undefined
        }
      >
        {children}
      </div>
    </>
  );
}
