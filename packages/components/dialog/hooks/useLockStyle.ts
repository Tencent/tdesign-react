import { useCallback, useRef } from 'react';
import { getScrollbarWidth } from '@tdesign/common-js/utils/getScrollbarWidth';

import useLayoutEffect from '../../hooks/useLayoutEffect';

let key = 1;

export default function useDialogLockStyle({ preventScrollThrough, visible, mode, showInAttachedElement }) {
  const lockStyleRef = useRef<HTMLStyleElement>(null);
  const enabled = mode === 'modal' && preventScrollThrough && !showInAttachedElement;

  const releaseScrollLock = useCallback(() => {
    lockStyleRef.current?.remove();
    lockStyleRef.current = null;
  }, []);

  useLayoutEffect(() => releaseScrollLock, [releaseScrollLock]);

  useLayoutEffect(() => {
    if (!enabled) {
      releaseScrollLock();
      return;
    }

    if (typeof document === 'undefined' || !visible || lockStyleRef.current?.isConnected) return;

    const hasScrollBar = document.documentElement.scrollHeight > document.documentElement.clientHeight;
    const scrollbarWidth = hasScrollBar ? getScrollbarWidth() : 0;
    let paddingStyle = '';
    if (scrollbarWidth > 0) {
      const paddingRight = parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
      paddingStyle = `padding-right: ${paddingRight + scrollbarWidth}px;`;
    }

    const lockStyle = document.createElement('style');
    lockStyle.dataset.id = `td_dialog_${+new Date()}_${(key += 1)}`;
    lockStyle.textContent = `
      html body {
        overflow-y: hidden;
        ${paddingStyle}
      }
    `;
    document.head.appendChild(lockStyle);
    lockStyleRef.current = lockStyle;
  }, [enabled, visible, releaseScrollLock]);

  return { releaseScrollLock };
}
