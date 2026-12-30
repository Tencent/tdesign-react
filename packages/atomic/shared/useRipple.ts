import { useEffect } from 'react';
import { createRipple } from '@tdesign/atomic-shared';

/**
 * Skewed-sweep (skewX) click-feedback animation React hook.
 *
 * @param el DOM element to attach the animation to (provided by a state-based
 *   callback ref; the effect re-runs on el change, supporting both forwardRef
 *   and plain function component forms)
 * @param fixedRippleColor fixed ripple color (optional)
 */
export function useRipple(el: HTMLElement | null, fixedRippleColor?: string): void {
  useEffect(() => {
    if (!el) return;
    const cleanup = createRipple(el, { fixedRippleColor });
    return cleanup;
  }, [el, fixedRippleColor]);
}
