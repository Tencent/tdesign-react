import { useEffect, useRef } from 'react';

import type { RefObject } from 'react';
import type { SwipeActionItem, SwipeSource } from './type';

// 回弹过渡时长（ms），需与外层缓动一致
const DEFAULT_SETTLE_DURATION = 600;
const DEFAULT_THRESHOLD = 0.9;

export interface FullSwipeStretch {
  side: SwipeSource;
  width: number;
}

/** 滑动状态 */
export interface FullSwipeState {
  moving: boolean;
  leftWidth: number;
  rightWidth: number;
  pos: number;
  status: 'open' | 'close';
}

export interface UseFullSwipeOptions {
  enabled: () => boolean;
  /** 滑动状态源，读写 pos/status 驱动触发与回弹 */
  state: FullSwipeState;
  panels: Record<SwipeSource, RefObject<HTMLElement | null>>;
  /** 整行宽度，用于最大位移与触发阈值 */
  getCellWidth: () => number;
  /** 写入位移并触发重渲染 */
  setPos: (val: number) => void;
  prefix: string;
  /** 松手触发目标操作；有数据项时回传 action，否则回传 actionEl */
  onTrigger: (payload: { action?: SwipeActionItem; actionEl?: HTMLElement; side: SwipeSource }) => void;
  /** 该侧操作项数组；返回 undefined 表示插槽写法（仅回传 actionEl） */
  getSideActions?: (side: SwipeSource) => SwipeActionItem[] | undefined;
  /** 触发阈值（整行宽度比例），默认 0.9 */
  threshold?: number;
  /** 回弹动画时长（ms），默认 600 */
  settleDuration?: number;
}

/**
 * 「滑动到底自动执行」(full-swipe) 交互 hook。
 * 拖拽越过菜单宽度后目标项用 flex:1 占满剩余空间，松手超过阈值则自动执行并收起。
 */
export function useFullSwipe(options: UseFullSwipeOptions) {
  const { enabled, state, panels, getCellWidth, setPos, prefix, onTrigger, getSideActions } = options;
  const threshold = options.threshold ?? DEFAULT_THRESHOLD;
  const settleDuration = options.settleDuration ?? DEFAULT_SETTLE_DURATION;

  const settleTimer = useRef<ReturnType<typeof setTimeout>>();

  const classNames = {
    sliding: `${prefix}__action-sliding`,
    pinStart: `${prefix}__action-sliding--pin-start`,
    pinEnd: `${prefix}__action-sliding--pin-end`,
  };

  const getMenuWidth = (target: SwipeSource) => (target === 'right' ? state.rightWidth : state.leftWidth);
  /** 该侧越过菜单宽度的位移（恒为正） */
  const getDisplacement = (target: SwipeSource, pos: number) => (target === 'right' ? -pos : pos);
  const getActionCount = (target: SwipeSource) => {
    const actions = getSideActions?.(target);
    if (Array.isArray(actions)) return actions.length;
    return panels[target].current?.children.length ?? 0;
  };
  const getAction = (target: SwipeSource) => {
    const actions = getSideActions?.(target);
    return Array.isArray(actions) && actions.length ? actions[actions.length - 1] : undefined;
  };
  /** 目标操作项（最外侧）始终是面板最后一个子节点 */
  const getActionEl = (target: SwipeSource) => {
    const children = panels[target].current?.children;
    return getActionCount(target) > 0 && children?.length ? (children[children.length - 1] as HTMLElement) : undefined;
  };
  const canFullSwipe = (target: SwipeSource, menuWidth = getMenuWidth(target)) =>
    enabled() && menuWidth > 0 && !!getActionEl(target);

  /** 当前处于拉伸态的一侧（位移越过菜单宽度即进入） */
  const side = (): SwipeSource | undefined => {
    if (!state.moving) return undefined;
    if (canFullSwipe('right') && state.pos < -state.rightWidth) return 'right';
    if (canFullSwipe('left') && state.pos > state.leftWidth) return 'left';
    return undefined;
  };

  /** full-swipe 下该侧面板宽度：取菜单宽度与位移的较大值 */
  const getPanelWidth = (target: SwipeSource) => Math.max(getMenuWidth(target), getDisplacement(target, state.pos));

  /** 目标项用 flex:1 占满面板剩余空间，并清除常规侧滑遗留的位移补偿 */
  const applyStyle = (target: SwipeSource, pos: number): boolean => {
    const panel = panels[target].current;
    if (!panel || !canFullSwipe(target) || getDisplacement(target, pos) <= getMenuWidth(target)) return false;
    const count = getActionCount(target);
    if (count <= 0) return false;
    const { children } = panel;
    const start = children.length - count;
    const pin = target === 'right' ? classNames.pinStart : classNames.pinEnd;
    for (let i = 0; i < count; ++i) {
      const el = children[start + i] as HTMLElement;
      if (!el) continue;
      el.classList.add(classNames.sliding);
      el.style.transform = '';
      el.classList[i === count - 1 ? 'add' : 'remove'](pin);
    }
    return true;
  };

  /** 回弹复位时清除拉伸标记类 */
  const clearItem = () => {
    (Object.keys(panels) as SwipeSource[]).forEach((target) => {
      const children = panels[target].current?.children;
      if (!children) return;
      const start = Math.max(0, children.length - getActionCount(target));
      for (let i = start; i < children.length; ++i) {
        (children[i] as HTMLElement).classList.remove(classNames.sliding, classNames.pinStart, classNames.pinEnd);
      }
    });
  };

  /** 松手按阈值判定是否自动执行目标操作；执行前先回到展开态作为回弹基准 */
  const trigger = (): boolean => {
    const cellWidth = getCellWidth();
    if (!enabled() || !cellWidth) return false;
    let target: SwipeSource | undefined;
    if (state.pos < 0) target = 'right';
    else if (state.pos > 0) target = 'left';
    if (!target || !canFullSwipe(target)) return false;
    if (getDisplacement(target, state.pos) < Math.max(getMenuWidth(target), cellWidth * threshold)) return false;
    state.status = 'open';
    setPos(target === 'right' ? -state.rightWidth : state.leftWidth);
    onTrigger({
      action: getAction(target),
      actionEl: getActionEl(target),
      side: target,
    });
    return true;
  };

  /** 松手进入回弹：保持拉伸，动画结束后复位；未拉伸时立即复位 */
  const cancelSettle = () => {
    if (settleTimer.current === undefined) return false;
    clearTimeout(settleTimer.current);
    settleTimer.current = undefined;
    return true;
  };

  const startSettle = (wasSide: SwipeSource | undefined, reset: () => void) => {
    cancelSettle();
    if (!wasSide) {
      reset();
      return;
    }
    settleTimer.current = setTimeout(() => {
      settleTimer.current = undefined;
      reset();
    }, settleDuration);
  };

  const dispose = () => {
    cancelSettle();
  };

  useEffect(
    () => () => {
      if (settleTimer.current !== undefined) {
        clearTimeout(settleTimer.current);
        settleTimer.current = undefined;
      }
    },
    [],
  );

  return {
    side,
    canFullSwipe,
    getActionEl,
    getPanelWidth,
    applyStyle,
    clearItem,
    trigger,
    startSettle,
    cancelSettle,
    dispose,
  };
}
