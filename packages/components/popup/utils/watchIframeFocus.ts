// 通过 Portal 挂载的子浮层仍归属于其触发元素所在的父浮层
const popupTriggers = new WeakMap<Element, Element>();

export default function watchIframeFocus(popup: Element, trigger: Element, onFocusLeave: () => void) {
  const doc = trigger.ownerDocument;
  const win = doc.defaultView;
  if (!win) return;
  popupTriggers.set(popup, trigger);

  let lastFocus = doc.activeElement;
  let blurTimer: number;

  function isOutside(frame: Element) {
    const visited = new Set<Element>();
    for (let node = frame; node && !visited.has(node); node = popupTriggers.get(node) || node.parentElement) {
      visited.add(node);
      if (node === trigger || node === popup) return false;
    }
    return true;
  }

  function checkFocus() {
    const focused = doc.activeElement;
    if (focused === lastFocus || !doc.hasFocus()) return;
    lastFocus = focused;
    if (focused?.tagName === 'IFRAME' && isOutside(focused)) {
      onFocusLeave();
    }
  }

  function handleBlur() {
    // 浏览器可能在派发 blur 事件后才更新 activeElement，需要延迟检查焦点
    win.clearTimeout(blurTimer);
    blurTimer = win.setTimeout(checkFocus, 0);
  }

  function handlePointerOut(e: PointerEvent) {
    // 在跨源 iframe 之间切换时，父窗口可能收不到 blur 事件，需要在鼠标移出时再检查一次焦点
    if ((e.target as Element).tagName === 'IFRAME') checkFocus();
  }

  win.addEventListener('blur', handleBlur, true);
  doc.addEventListener('focusin', checkFocus);
  doc.addEventListener('pointerout', handlePointerOut, true);
  return () => {
    popupTriggers.delete(popup);
    win.removeEventListener('blur', handleBlur, true);
    doc.removeEventListener('focusin', checkFocus);
    doc.removeEventListener('pointerout', handlePointerOut, true);
    win.clearTimeout(blurTimer);
  };
}
