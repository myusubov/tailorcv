'use client';

import { useEffect, useRef, useState } from 'react';

import { createLensMap } from './create-lens-map';

// CSS.supports only checks that a browser can read the value, not that it draws the effect.
// Chrome on iPhone runs on Safari's engine and calls itself CriOS, so this skips it too.
function canBendBackdrop() {
  return /Chrome\//.test(navigator.userAgent);
}

/**
 * Measures the panel and builds the picture that bends the page behind its edge.
 * `lens` stays null on the server, while the panel is hidden, and in browsers other
 * than Chrome and Edge. The panel then keeps the blur from its CSS.
 */
export function useGlassLens() {
  const panelRef = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState<{
    width: number;
    height: number;
    mapUrl: string;
  } | null>(null);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || !canBendBackdrop()) return;

    // The panel changes size with the window, and the picture must match it exactly.
    const observer = new ResizeObserver(() => {
      const width = panel.offsetWidth;
      const height = panel.offsetHeight;
      const radius = parseFloat(getComputedStyle(panel).borderTopLeftRadius);
      const mapUrl = createLensMap({ width, height, radius });

      setLens(mapUrl ? { width, height, mapUrl } : null);
    });

    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  return { panelRef, lens };
}
