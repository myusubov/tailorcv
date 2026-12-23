import { useEffect, useRef } from 'react';

const NARROWEST = 62;
const WIDEST = 125;

/**
 * Stretches or narrows an inline element's letters, through Archivo's width axis,
 * until the text is as wide as its parent.
 */
export function useFittedWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    const parent = element?.parentElement;
    if (!element || !parent) return;

    const fit = () => {
      let low = NARROWEST;
      let high = WIDEST;
      for (let pass = 0; pass < 8; pass += 1) {
        const width = (low + high) / 2;
        element.style.fontVariationSettings = `"wdth" ${width.toFixed(1)}`;
        if (element.offsetWidth > parent.clientWidth) high = width;
        else low = width;
      }
      element.style.fontVariationSettings = `"wdth" ${low.toFixed(1)}`;
    };

    const observer = new ResizeObserver(fit);
    observer.observe(parent);
    void document.fonts.ready.then(fit);
    return () => observer.disconnect();
  }, []);

  return ref;
}
