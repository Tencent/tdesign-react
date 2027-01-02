// 通过 Portal 挂载的子浮层仍归属于其触发元素所在的父浮层
const popupTriggers = new WeakMap<Element, Element>();

const IFRAME_FOCUS_CHECK_INTERVAL = 50;

export default function watchIframeFocus(popup: Element, trigger: Element, onFocusLeave: () => void) {
  const doc = trigger.ownerDocument;
  const win = doc.defaultView;
  if (!win) return;
  popupTriggers.set(popup, trigger);

  let lastFocus = doc.activeElement;
  let windowFocusTimer: number;
  let iframeFocusTimer: number | undefined;

  function isInside(element: Element, visited = new Set<Element>()): boolean {
    if (popup.contains(element) || trigger.contains(element)) return true;

    for (let node = element; node && !visited.has(node); node = node.parentElement) {
      visited.add(node);
      const portalTrigger = popupTriggers.get(node);
      if (portalTrigger && isInside(portalTrigger, visited)) return true;
    }
    return false;
  }

  function checkFocus() {
    const hasFocus = doc.hasFocus();
    const focused = doc.activeElement;
    const frame = hasFocus && focused?.tagName === 'IFRAME' ? focused : null;
    const inside = frame && isInside(frame);

    // 跨源 iframe 之间转移焦点时父窗口可能不收到事件，仅在内部 iframe 持有焦点时定时检查
    if (inside) {
      iframeFocusTimer ??= win.setInterval(checkFocus, IFRAME_FOCUS_CHECK_INTERVAL);
    } else {
      win.clearInterval(iframeFocusTimer);
      iframeFocusTimer = undefined;
    }

    if (!hasFocus || focused === lastFocus) return;
    lastFocus = focused;
    if (frame && !inside) onFocusLeave();
  }

  function handleWindowFocusChange() {
    // 浏览器可能在派发焦点事件后才更新 activeElement，需要延迟检查焦点
    win.clearTimeout(windowFocusTimer);
    windowFocusTimer = win.setTimeout(checkFocus, 0);
  }

  function handlePointerOut(e: PointerEvent) {
    if ((e.target as Element).tagName === 'IFRAME') checkFocus();
  }

  win.addEventListener('blur', handleWindowFocusChange, true);
  win.addEventListener('focus', handleWindowFocusChange);
  doc.addEventListener('focusin', checkFocus);
  doc.addEventListener('pointerout', handlePointerOut, true);
  checkFocus();

  return () => {
    popupTriggers.delete(popup);
    win.removeEventListener('blur', handleWindowFocusChange, true);
    win.removeEventListener('focus', handleWindowFocusChange);
    doc.removeEventListener('focusin', checkFocus);
    doc.removeEventListener('pointerout', handlePointerOut, true);
    win.clearTimeout(windowFocusTimer);
    win.clearInterval(iframeFocusTimer);
  };
}
