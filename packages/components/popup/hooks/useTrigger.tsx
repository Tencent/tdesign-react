import React, { useCallback, useEffect, useMemo, useRef } from 'react';

import { canUseDocument } from '../../_util/dom';
import { off, on } from '../../_util/listener';
import { composeRefs, getNodeRef, getRefDom, supportNodeRef } from '../../_util/ref';
import useConfig from '../../hooks/useConfig';
import useEventCallback from '../../hooks/useEventCallback';
import useLatest from '../../hooks/useLatest';

const ESC_KEY = 'Escape';

/** 穿越 trigger 与弹层间距时的最短关闭缓冲，避免先关后开闪烁 */
const HOVER_GAP_EXIT_DELAY = 150;

const isEventFromDisabledElement = (e: Event | React.SyntheticEvent, container: Element) => {
  const target = e.target as Element;
  const disabledEl = target?.closest?.('[disabled]');
  return !!(disabledEl && container.contains(disabledEl));
};

const isNodeInside = (container: Element | null | undefined, node: EventTarget | null) => {
  return !!(container && node instanceof Node && (container === node || container.contains(node)));
};

const isEventInside = (container: Element | null, event: Event) => {
  return isNodeInside(container, event.target) || !!(container && event.composedPath?.().includes(container));
};

const hasLayoutRect = (rect: DOMRect) => rect.width > 0 || rect.height > 0;

/**
 * 鼠标是否正从 fromEl 朝 toEl 方向离开（用于判断是否在穿越间距）
 */
const isLeavingToward = (e: MouseEvent | React.MouseEvent, fromEl: Element | null, toEl: Element | null) => {
  if (!fromEl || !toEl) return false;
  const from = fromEl.getBoundingClientRect();
  const to = toEl.getBoundingClientRect();
  if (!hasLayoutRect(from) || !hasLayoutRect(to)) return false;

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const leaveX = e.clientX - (from.left + from.width / 2);
  const leaveY = e.clientY - (from.top + from.height / 2);
  return leaveX * dx + leaveY * dy > 0;
};

export default function useTrigger({
  triggerElement,
  content,
  disabled,
  trigger,
  visible,
  onVisibleChange,
  delay,
  popupElement,
}) {
  const { classPrefix } = useConfig();

  const triggerElementIsString = typeof triggerElement === 'string';

  const triggerRef = useRef<HTMLElement>(null);
  const hasPopupMouseDown = useRef(false);
  const visibleTimer = useRef(null);
  const removeListenersFrame = useRef<number>(null);

  const popupElementRef = useLatest(popupElement);
  const visibleRef = useLatest(visible);

  const popupEvents = useMemo(() => new WeakSet<Event>(), []);

  // 禁用和无内容时不展示
  const shouldToggle = useMemo(() => {
    if (disabled) return false;
    return content === 0 ? true : !!content;
  }, [disabled, content]);

  // 解析 delay 数据类型
  const [appearDelay = 0, exitDelay = 0] = useMemo(() => {
    if (Array.isArray(delay)) return delay;
    return [delay, delay];
  }, [delay]);

  function callFuncWithDelay({ delay, callback }: { delay?: number; callback: Function }) {
    clearTimeout(visibleTimer.current);
    if (delay) {
      visibleTimer.current = setTimeout(callback, delay);
    } else {
      callback();
    }
  }

  const getTriggerElement = useCallback(() => {
    if (!canUseDocument) return null;
    if (triggerElementIsString) return document.querySelector(triggerElement);
    const element = getRefDom(triggerRef);
    return element instanceof Element ? element : null;
  }, [triggerElementIsString, triggerElement]);

  const handleMouseEnter = (e: MouseEvent | React.MouseEvent) => {
    if (trigger !== 'hover') return;
    callFuncWithDelay({
      delay: appearDelay,
      callback: () => {
        if (visibleRef.current) return;
        onVisibleChange(true, { e, trigger: 'trigger-element-hover' });
      },
    });
  };

  const handlePopupMouseEnter = () => {
    if (trigger !== 'hover') return;
    clearTimeout(visibleTimer.current);
  };

  const handleMouseLeave = (e: MouseEvent | React.MouseEvent) => {
    if (trigger !== 'hover') return;

    // 鼠标处于按下状态时（例如在 Popup 内按住左键拖拽），暂不关闭
    const { buttons } = e as MouseEvent;
    if (typeof buttons === 'number' && buttons !== 0) return;

    const relatedTarget = e.relatedTarget as HTMLElement;
    const triggerEl = getTriggerElement();
    const currentPopup = popupElementRef.current;
    const closestPopup = relatedTarget?.closest?.(`.${classPrefix}-popup`);

    const isMovingToCurrentPopup = currentPopup
      ? currentPopup === closestPopup || isNodeInside(currentPopup, relatedTarget)
      : !!closestPopup;
    const isMovingToTrigger = isNodeInside(triggerEl, relatedTarget);
    // trigger 与弹层视为同一块 hover 区域，在两者间移动不关闭
    if (isMovingToCurrentPopup || isMovingToTrigger) return;

    const fromEl = (e.currentTarget as Element) || triggerEl;
    const leavingPopup = isNodeInside(currentPopup, fromEl);
    const otherEl = leavingPopup ? triggerEl : currentPopup;
    // 朝另一侧穿越间距时给一段缓冲，进入对侧时取消关闭
    const hideDelay = isLeavingToward(e, fromEl, otherEl) ? Math.max(exitDelay, HOVER_GAP_EXIT_DELAY) : exitDelay;

    callFuncWithDelay({
      delay: hideDelay,
      callback: () => {
        if (!visibleRef.current) return;
        onVisibleChange(false, { e, trigger: 'trigger-element-hover' });
      },
    });
  };

  // Portal 子组件可能挂载在浮层 DOM 外，通过 React 捕获阶段标记属于当前浮层的原生事件
  const capturePopupEvent = (e: React.SyntheticEvent) => {
    popupEvents.add(e.nativeEvent);
    // 子组件可能阻止冒泡，不能只依赖 document 更新拖拽状态
    if (e.type === 'mousedown') hasPopupMouseDown.current = true;
    if (e.type === 'mouseup') hasPopupMouseDown.current = false;
  };

  const handleDocumentInteraction = useEventCallback((e: MouseEvent | TouchEvent) => {
    if (!visible || !shouldToggle || popupEvents.has(e)) return;

    // 只有从浮层内开始的拖拽才需要在松开时补偿关闭
    if (e.type === 'mouseup') {
      if (!hasPopupMouseDown.current) return;
      hasPopupMouseDown.current = false;
    }

    const insidePopup = isEventInside(popupElement, e);
    if (e.type === 'mousedown') hasPopupMouseDown.current = insidePopup;
    if (insidePopup || isEventInside(getTriggerElement(), e)) return;

    if (e.type !== 'mouseup') {
      onVisibleChange(false, { e, trigger: 'document' });
      return;
    }

    callFuncWithDelay({
      delay: exitDelay,
      callback: () => {
        if (!visibleRef.current) return;
        onVisibleChange(false, {
          e,
          trigger: trigger === 'hover' ? 'trigger-element-hover' : 'document',
        });
      },
    });
  });

  useEffect(() => () => clearTimeout(visibleTimer.current), [visible, shouldToggle]);

  useEffect(() => {
    if (!shouldToggle) return;

    const element = getTriggerElement();
    if (!element) return;

    const handleClick = (e: MouseEvent) => {
      if (isEventFromDisabledElement(e, element)) return;
      if (trigger === 'click') {
        callFuncWithDelay({
          delay: visible ? appearDelay : exitDelay,
          callback: () => onVisibleChange(!visible, { e, trigger: 'trigger-element-click' }),
        });
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (isEventFromDisabledElement(e, element)) return;
      if (trigger === 'mousedown') {
        callFuncWithDelay({
          delay: visible ? appearDelay : exitDelay,
          callback: () =>
            onVisibleChange(!visible, {
              e,
              trigger: 'trigger-element-mousedown',
            }),
        });
      }
    };

    const handleFocus = (e: FocusEvent) => {
      if (isEventFromDisabledElement(e, element)) return;
      if (trigger === 'focus') {
        callFuncWithDelay({
          delay: appearDelay,
          callback: () => onVisibleChange(true, { e, trigger: 'trigger-element-focus' }),
        });
      }
    };

    const handleBlur = (e: FocusEvent) => {
      if (isEventFromDisabledElement(e, element)) return;
      // relatedTarget is the element receiving focus; if it's still within the trigger element, don't close
      const relatedTarget = (e as FocusEvent).relatedTarget as HTMLElement;
      if (relatedTarget && element.contains(relatedTarget)) return;
      if (trigger === 'focus') {
        callFuncWithDelay({
          delay: exitDelay,
          callback: () => onVisibleChange(false, { e, trigger: 'trigger-element-blur' }),
        });
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (isEventFromDisabledElement(e, element)) return;
      if (trigger === 'context-menu') {
        e.preventDefault();
        callFuncWithDelay({
          delay: appearDelay,
          callback: () => onVisibleChange(true, { e, trigger: 'context-menu' }),
        });
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (isEventFromDisabledElement(e, element)) return;
      if (trigger === 'hover' || trigger === 'mousedown') {
        callFuncWithDelay({
          delay: appearDelay,
          callback: () => onVisibleChange(true, { e, trigger: 'trigger-element-hover' }),
        });
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEventFromDisabledElement(e, element)) return;
      if (e?.key === ESC_KEY) {
        callFuncWithDelay({
          delay: exitDelay,
          callback: () => onVisibleChange(false, { e, trigger: 'keydown-esc' }),
        });
      }
    };

    on(element, 'click', handleClick);
    on(element, 'mousedown', handleMouseDown);
    on(element, 'mouseenter', handleMouseEnter);
    on(element, 'mouseleave', handleMouseLeave);
    on(element, 'focusin', handleFocus);
    on(element, 'focusout', handleBlur);
    on(element, 'contextmenu', handleContextMenu);
    on(element, 'touchstart', handleTouchStart, { passive: true });
    on(element, 'keydown', handleKeyDown);
    return () => {
      off(element, 'click', handleClick);
      off(element, 'mousedown', handleMouseDown);
      off(element, 'mouseenter', handleMouseEnter);
      off(element, 'mouseleave', handleMouseLeave);
      off(element, 'focusin', handleFocus);
      off(element, 'focusout', handleBlur);
      off(element, 'contextmenu', handleContextMenu);
      off(element, 'touchstart', handleTouchStart, { passive: true });
      off(element, 'keydown', handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    classPrefix,
    shouldToggle,
    appearDelay,
    exitDelay,
    trigger,
    visible,
    onVisibleChange,
    popupElement,
    getTriggerElement,
  ]);

  useEffect(() => {
    // 等浮层挂载后再监听，确保 React 在 document 上委托的事件先执行
    if (!shouldToggle || !visible || !popupElement) return;

    const resetMouseDown = () => {
      hasPopupMouseDown.current = false;
    };

    if (removeListenersFrame.current != null) {
      cancelAnimationFrame(removeListenersFrame.current);
    }

    on(document, 'mousedown', handleDocumentInteraction);
    on(document, 'mouseup', handleDocumentInteraction);
    on(document, 'touchend', handleDocumentInteraction, { passive: true });
    on(window, 'blur', resetMouseDown);

    return () => {
      resetMouseDown();
      off(window, 'blur', resetMouseDown);
      off(document, 'mouseup', handleDocumentInteraction);
      // 父浮层关闭时，子浮层的触发元素可能已被移除，保留当前事件的外部点击处理
      removeListenersFrame.current = requestAnimationFrame(() => {
        off(document, 'mousedown', handleDocumentInteraction);
        off(document, 'touchend', handleDocumentInteraction, { passive: true });
      });
    };
  }, [shouldToggle, visible, popupElement, handleDocumentInteraction]);

  useEffect(() => {
    const element = getTriggerElement();
    if (visible) {
      element?.classList.add(`${classPrefix}-popup-open`);
    } else {
      element?.classList.remove(`${classPrefix}-popup-open`);
    }
    return () => {
      element?.classList.remove(`${classPrefix}-popup-open`);
    };
  }, [visible, classPrefix, getTriggerElement]);

  function getTriggerNode(children: React.ReactNode) {
    if (triggerElementIsString) return;

    if (supportNodeRef(children)) {
      const childRef = getNodeRef(children);
      const ref = composeRefs(triggerRef, childRef);
      return React.cloneElement(children, { ref });
    }

    return (
      <span ref={triggerRef} className={`${classPrefix}-trigger`}>
        {children}
      </span>
    );
  }

  function getPopupProps() {
    return {
      onMouseEnter: handlePopupMouseEnter,
      onMouseLeave: handleMouseLeave,
      onMouseDownCapture: capturePopupEvent,
      onMouseUpCapture: capturePopupEvent,
      onTouchEndCapture: capturePopupEvent,
    };
  }

  return {
    triggerElementIsString,
    getTriggerElement,
    getTriggerNode,
    getPopupProps,
  };
}
