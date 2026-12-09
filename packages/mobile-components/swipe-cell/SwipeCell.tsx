import './style';

import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useClickAway } from 'ahooks';
import classNames from 'classnames';
import { isArray, isBoolean } from 'lodash-es';
import { useDrag } from '@use-gesture/react';

import nearest from '../_util/nearest';
import parseTNode from '../_util/parseTNode';
import withNativeProps from '../_util/withNativeProps';
import { usePrefixClass } from '../hooks/useClass';
import useDefaultProps from '../hooks/useDefaultProps';
import useLayoutEffect from '../hooks/useLayoutEffect';
import { swipeCellDefaultProps } from './defaultProps';
import { useFullSwipe } from './useFullSwipe';

import type { StyledProps, Styles, TNode } from '../common';
import type { SwipeActionItem, SwipeCellInstanceFunctions, SwipeSource, TdSwipeCellProps } from './type';
import type { FullSwipeState, FullSwipeStretch } from './useFullSwipe';

export interface SwipeCellRef extends SwipeCellInstanceFunctions {
  expand: (side?: SwipeSource, immediate?: boolean) => void;
  close: (immediate?: boolean) => void;
  showSure: (sure: string | TNode, onClick?: SwipeActionItem['onClick']) => void;
}

export interface SwipeCellProps extends TdSwipeCellProps, StyledProps {}

const threshold = '50%';

export const syncOpenedState = (
  rootRef: React.RefObject<HTMLDivElement>,
  opened: SwipeCellProps['opened'],
  getOpenedSide: (opened: SwipeCellProps['opened']) => SwipeSource | undefined,
  expand: (side: SwipeSource) => void,
  close: () => void,
  setTimer: (callback: () => void, delay: number) => void,
) => {
  if (!rootRef.current) return;

  const side = getOpenedSide(opened);

  if (side === 'left' || side === 'right') {
    // 初始化 expanded，等待 dom 加载完，获取 left/right 宽度后无动画设置展开状态
    // 防止 left/right 为列表时，获取真实宽度有误
    setTimer(() => {
      expand(side);
    }, 100);
  } else {
    close();
  }
};

const SwipeCell = forwardRef<SwipeCellRef, SwipeCellProps>((originProps, ref) => {
  const props = useDefaultProps<SwipeCellProps>(originProps, swipeCellDefaultProps);

  const { left, right, content, disabled, opened, className, style } = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  // 滑动状态：full-swipe 拉伸后 clientWidth 失真，展开/回弹/边界均以此为准
  const initData = useRef<FullSwipeState>({
    moving: false,
    leftWidth: 0,
    rightWidth: 0,
    pos: 0,
    status: 'close',
  }).current;
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const sureClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [curSure, setSure] = useState<{
    content: string | TNode;
    transform: string;
    side?: SwipeSource;
  }>({ content: '', transform: 'none' });
  const sureClickHandlerRef = useRef<SwipeActionItem['onClick']>(undefined);

  // 注册可被统一清理的定时器
  const setTimer = (callback: () => void, delay: number) => {
    const timerId = setTimeout(() => {
      const index = timersRef.current.indexOf(timerId);
      if (index > -1) {
        timersRef.current.splice(index, 1);
      }
      callback();
    }, delay);
    timersRef.current.push(timerId);
    return timerId;
  };

  const clearSureTimer = () => {
    if (sureClearTimerRef.current === null) return;

    clearTimeout(sureClearTimerRef.current);
    timersRef.current = timersRef.current.filter((timerId) => timerId !== sureClearTimerRef.current);
    sureClearTimerRef.current = null;
  };

  const resetSure = () => {
    setSure({ content: '', transform: 'none', side: undefined });
    sureClickHandlerRef.current = undefined;
  };

  // 卸载时清理全部定时器
  useEffect(
    () => () => {
      timersRef.current.forEach((timerId) => clearTimeout(timerId));
      timersRef.current = [];
      sureClearTimerRef.current = null;
    },
    [],
  );

  const getOpenedSide = (opened) => {
    if (isBoolean(opened)) {
      if (rightRef.current) {
        return 'right';
      }
      if (leftRef.current) {
        return 'left';
      }
      return;
    }
    if (isArray(opened)) {
      if (opened[1] && rightRef.current) {
        return 'right';
      }
      if (opened[0] && leftRef.current) {
        return 'left';
      }
    }
  };

  const isOpened = isBoolean(opened) ? opened : opened.includes(true);
  // 记录dragging和初始化expanded状态
  const ctx = useMemo(
    () => ({
      dragging: false,
      triggeringActionClick: false,
      lastExpanded: '',
      initialExpanded: isOpened,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const swipeCellClass = usePrefixClass('swipe-cell');
  const onChange = (side?: SwipeSource) => {
    if (side !== ctx.lastExpanded) {
      props.onChange?.(side);
    }
    ctx.lastExpanded = side;
  };

  const getSideOffsetX = (side?: SwipeSource) => {
    // full-swipe 拉伸后 clientWidth 失真，优先用 initData 记录的自然菜单宽度
    if (side === 'left' && leftRef.current) {
      return initData.leftWidth || leftRef.current.clientWidth;
    }
    if (side === 'right' && rightRef.current) {
      return -(initData.rightWidth || rightRef.current.clientWidth);
    }
    return 0;
  };

  const [x, setXState] = useState(0);
  // 同步写入 initData.pos（供 full-swipe 实时读取）并触发重渲染
  const setX = (val: number) => {
    initData.pos = val;
    setXState(val);
  };
  // full-swipe 拉伸状态，用于受控渲染面板宽度与最外侧项的拉伸类
  const [stretch, setStretch] = useState<FullSwipeStretch | null>(null);
  // 拖拽中标记：拖拽时关闭过渡以跟手，松手后用缓动回弹
  const [isDragging, setIsDragging] = useState(false);

  const close = () => {
    initData.status = 'close';
    setX(0);
    onChange();
    if (curSure.content) {
      clearSureTimer();
      const timerId = setTimer(() => {
        resetSure();
        sureClearTimerRef.current = null;
      }, 300);
      sureClearTimerRef.current = timerId;
    }
  };

  const expand = (side: SwipeSource = 'right') => {
    initData.status = 'open';
    const x = getSideOffsetX(side);
    setX(x);
    onChange(side);
    if (curSure.content && curSure.side !== side) {
      clearSureTimer();
      resetSure();
    }
  };

  const openSure = (side: SwipeSource, sure: string | TNode, onClick?: SwipeActionItem['onClick']) => {
    clearSureTimer();
    sureClickHandlerRef.current = onClick;
    setSure({
      content: sure,
      transform: side === 'left' ? 'translateX(-100%)' : 'translateX(100%)',
      side,
    });
    setTimer(() => {
      setSure((current) => ({
        ...current,
        transform: 'none',
      }));
    }, 0);
  };

  const showSure: SwipeCellRef['showSure'] = (sure, onClick) => {
    let side: SwipeSource;
    if (x > 0) {
      side = 'left';
    } else if (x < 0) {
      side = 'right';
    } else {
      side = rightRef.current ? 'right' : 'left';
    }
    openSure(side, sure, onClick);
  };

  const getCellWidth = () => rootRef.current?.clientWidth ?? 0;

  const handleFullSwipeTrigger = ({
    action,
    actionEl,
    side,
  }: {
    action?: SwipeActionItem;
    actionEl?: HTMLElement;
    side: SwipeSource;
  }) => {
    if (action) {
      // 数组写法：复用二次确认逻辑；非二次确认时自动收起并执行
      if (action.sure) {
        openSure(side, action.sure, () => {
          close();
          if (action.onClick) {
            action.onClick();
          } else {
            props.onClick?.(action, side);
          }
        });
        return;
      }
      close();
      if (action.onClick) action.onClick();
      if (props.onClick) props.onClick(action, side);
    } else {
      // 插槽写法：触发最后一个操作元素的点击，并自动收起
      ctx.triggeringActionClick = true;
      try {
        actionEl?.click();
      } finally {
        ctx.triggeringActionClick = false;
      }
      close();
    }
  };

  const fullSwipe = useFullSwipe({
    enabled: () => !!props.fullSwipe,
    state: initData,
    panels: { left: leftRef, right: rightRef },
    getCellWidth,
    setPos: setX,
    prefix: swipeCellClass,
    onTrigger: handleFullSwipeTrigger,
    getSideActions: (side) => {
      const actions = side === 'right' ? right : left;
      return isArray(actions) ? actions : undefined;
    },
  });

  // 面板宽度走受控渲染，最外侧项的拉伸类用 imperative 处理（数组/插槽一致）
  const syncStretch = (offsetX: number) => {
    const side = fullSwipe.side();
    setStretch(side ? { side, width: fullSwipe.getPanelWidth(side) } : null);
    if (side) {
      fullSwipe.applyStyle(side, offsetX);
    } else {
      fullSwipe.clearItem();
    }
  };

  const bind = useDrag(
    (gesture) => {
      ctx.dragging = true;
      const [offsetX] = gesture.offset;
      initData.pos = offsetX;
      if (gesture.first) {
        // 新手势取消旧回弹；若仍在回弹中，保留之前记录的自然菜单宽度
        const wasSettling = fullSwipe.cancelSettle();
        if (!wasSettling) {
          initData.leftWidth = leftRef.current?.clientWidth ?? 0;
          initData.rightWidth = rightRef.current?.clientWidth ?? 0;
        }
        setIsDragging(true);
        props.onDragstart?.();
      }
      if (gesture.last) {
        setIsDragging(false);
        const wasSide = fullSwipe.side();
        initData.moving = false;
        if (!fullSwipe.trigger()) {
          let position = offsetX + gesture.velocity[0] * gesture.direction[0] * 50;
          if (offsetX > 0) {
            position = Math.max(0, position);
          } else if (offsetX < 0) {
            position = Math.min(0, position);
          } else {
            position = 0;
          }
          const boundsLeft = getSideOffsetX('right');
          const boundsRight = getSideOffsetX('left');
          const nextX = nearest({
            items: [boundsLeft, 0, boundsRight],
            target: position,
            threshold,
            direction: offsetX - gesture.lastOffset[0] > 0 ? 1 : -1,
          });
          if (nextX === boundsLeft) {
            expand('right');
          } else if (nextX === boundsRight) {
            expand('left');
          } else {
            close();
          }
        }
        // 回弹期间保持拉伸（最外侧项盛满容器），动画结束后复位
        fullSwipe.startSettle(wasSide, () => {
          setStretch(null);
          fullSwipe.clearItem();
        });
        props.onDragend?.();
        setTimer(() => {
          ctx.dragging = false;
        }, 0);
      } else {
        if (curSure.content) {
          clearSureTimer();
          resetSure();
        }
        initData.moving = true;
        setX(offsetX);
        syncStretch(offsetX);
      }
    },
    {
      from: () => [x, 0],
      bounds: () => {
        const cellWidth = getCellWidth();
        const rightWidth = initData.rightWidth || rightRef.current?.clientWidth || 0;
        const leftWidth = initData.leftWidth || leftRef.current?.clientWidth || 0;
        const maxRight = fullSwipe.canFullSwipe('right', rightWidth) ? Math.max(rightWidth, cellWidth) : rightWidth;
        const maxLeft = fullSwipe.canFullSwipe('left', leftWidth) ? Math.max(leftWidth, cellWidth) : leftWidth;
        return { left: -maxRight, right: maxLeft };
      },
      axis: 'x',
      preventScroll: true,
      pointer: { touch: true },
      enabled: !disabled,
    },
  );

  useImperativeHandle(ref, () => ({
    expand,
    close,
    showSure,
  }));

  useLayoutEffect(() => {
    syncOpenedState(rootRef, opened, getOpenedSide, expand, close, setTimer);
    // 可以保证expand，close正常执行
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, rootRef.current]);

  useClickAway(
    () => {
      if (x !== 0) {
        close();
      }
    },
    rootRef,
    ['touchstart'],
  );

  const onActionClick = (action: SwipeActionItem, side: SwipeSource) => {
    if (action.sure) {
      openSure(side, action.sure, () => {
        close();
        if (action.onClick) {
          action.onClick();
        } else {
          props.onClick?.(action, side);
        }
      });
      return;
    }

    if (action.onClick) action.onClick();
    if (props.onClick) props.onClick(action, side);
  };

  const renderActions = (actions: SwipeActionItem[] | TNode, side: SwipeSource) => {
    if (isArray(actions)) {
      return actions.map((action: SwipeActionItem, index: number) => {
        const btnClass = classNames([`${swipeCellClass}__content`, action.className || '']);
        const style = { height: '100%', ...action.style };
        const { icon: btnIcon, text: btnText, ...buttonProps } = action;

        return (
          <div
            key={index}
            {...buttonProps}
            className={btnClass}
            style={style}
            onClick={() => onActionClick(action, side)}
          >
            {btnIcon && <span className={`${swipeCellClass}__icon`}>{btnIcon}</span>}
            {btnText && <span className={`${swipeCellClass}__text`}>{btnText}</span>}
          </div>
        );
      });
    }
    return parseTNode(actions);
  };

  const renderSureContent = (side: SwipeSource) => {
    if (curSure.content && curSure.side === side) {
      const style: Styles = {
        transition: 'all .3s ease-in-out',
        transform: curSure.transform,
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
      };
      return (
        <div style={{ ...style }} onClick={() => sureClickHandlerRef.current?.()}>
          {parseTNode(curSure.content)}
        </div>
      );
    }
    return null;
  };

  return withNativeProps(
    props,
    <div
      {...bind()}
      className={classNames(swipeCellClass, className)}
      ref={rootRef}
      style={style}
      onClickCapture={(e) => {
        if (ctx.dragging && !ctx.triggeringActionClick) {
          e.stopPropagation();
          e.preventDefault();
        }
      }}
    >
      <div
        className={`${swipeCellClass}__wrapper`}
        style={{
          transform: `translateX(${x}px)`,
          ...(props.fullSwipe
            ? {
                transition: isDragging ? 'none' : 'transform .6s cubic-bezier(0.18, 0.89, 0.32, 1)',
              }
            : null),
        }}
      >
        {left && (
          <div
            className={`${swipeCellClass}__left`}
            ref={leftRef}
            style={{
              width: stretch?.side === 'left' ? `${stretch.width}px` : undefined,
            }}
          >
            {renderSureContent('left')}
            {renderActions(left, 'left')}
          </div>
        )}
        {parseTNode(content)}
        {right && (
          <div
            className={`${swipeCellClass}__right`}
            ref={rightRef}
            style={{
              width: stretch?.side === 'right' ? `${stretch.width}px` : undefined,
            }}
          >
            {renderSureContent('right')}
            {renderActions(right, 'right')}
          </div>
        )}
      </div>
    </div>,
  );
});

SwipeCell.displayName = 'SwipeCell';

export default SwipeCell;
