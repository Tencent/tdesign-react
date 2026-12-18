import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import {
  fitSplitSizes,
  getSplitAvailableSize,
  getSplitContainerSize,
  getSplitDefaultSizes,
  getSplitEventPoint,
  getSplitPanelBounds,
  getSplitResizedSizes,
  isSplitDividerResizable,
  normalizeSplitSizes,
} from '@tdesign/common-js/split/utils';

import forwardRefWithStatics from '../_util/forwardRefWithStatics';
import parseTNode from '../_util/parseTNode';
import useConfig from '../hooks/useConfig';
import useDefaultProps from '../hooks/useDefaultProps';
import useIsomorphicLayoutEffect from '../hooks/useLayoutEffect';
import { usePersistFn } from '../hooks/usePersistFn';
import useResizeObserver from '../hooks/useResizeObserver';
import { splitDefaultProps } from './defaultProps';
import SplitPanel from './SplitPanel';

import type { CSSProperties, ReactElement, ReactNode } from 'react';
import type { SplitPanelSize } from '@tdesign/common-js/split/utils';
import type { StyledProps } from '../common';
import type { SplitPanelProps } from './SplitPanel';
import type { SplitInstanceFunctions, TdSplitProps } from './type';

export interface SplitProps extends Omit<TdSplitProps, 'children'>, StyledProps {
  children?: React.ReactNode;
}

const Split = forwardRefWithStatics(
  (originalProps: SplitProps, ref: React.Ref<SplitInstanceFunctions>) => {
    const props = useDefaultProps<SplitProps>(originalProps, splitDefaultProps);
    const {
      className,
      style,
      direction,
      gap,
      lazy,
      panelSize,
      splitClassName,
      splitStyle,
      splitSize,
      draggerIcon,
      children,
      onResize,
      onResizeStart,
      onResizeEnd,
      ...restProps
    } = props;
    const { classPrefix } = useConfig();
    const componentName = `${classPrefix}-split`;
    const rootClassName = classNames(componentName, `${componentName}--${direction}`, className);

    const containerRef = useRef<HTMLDivElement>(null);
    const sizesRef = useRef<number[]>([]);
    const previewSizesRef = useRef<number[]>([]);
    const draggingIndexRef = useRef(-1);
    const lastAvailableSizeRef = useRef(0);
    const resizeObserverReadyRef = useRef(false);
    const dragStartPointRef = useRef(0);
    const dragLastPointRef = useRef(0);
    const dragStartSizesRef = useRef<number[]>([]);
    const bodyCursorRef = useRef('');
    const bodyUserSelectRef = useRef('');
    const hasDragListenersRef = useRef(false);
    const dragListenersRef = useRef<{
      move: (event: MouseEvent | TouchEvent) => void;
      end: () => void;
    }>({
      move: () => undefined,
      end: () => undefined,
    });

    const [sizes, setSizesState] = useState<number[]>([]);
    const [previewSizes, setPreviewSizesState] = useState<number[]>([]);
    const [draggingIndex, setDraggingIndexState] = useState(-1);

    const panels = useMemo(
      () =>
        React.Children.toArray(children).filter(
          (child: ReactElement<SplitPanelProps>) => (child.type as any)?.displayName === SplitPanel.displayName,
        ) as ReactElement<SplitPanelProps>[],
      [children],
    );
    const panelsRef = useRef<ReactElement<SplitPanelProps>[]>(panels);
    panelsRef.current = panels;

    const isVertical = direction === 'vertical';

    const updateSizes = (nextSizes: number[]) => {
      sizesRef.current = nextSizes;
      setSizesState(nextSizes);
    };

    const updatePreviewSizes = (nextSizes: number[]) => {
      previewSizesRef.current = nextSizes;
      setPreviewSizesState(nextSizes);
    };

    const updateDraggingIndex = (nextIndex: number) => {
      draggingIndexRef.current = nextIndex;
      setDraggingIndexState(nextIndex);
    };

    const getPanels = () => panelsRef.current;

    // 分割条外层不占位，面板可以铺满容器，可见宽度由内部节点实现
    const getSplitSize = () => Math.max(0, splitSize ?? 0);

    const getContainerSize = () => getSplitContainerSize(containerRef.current, isVertical);

    const getGap = () => Math.max(0, gap ?? 0);

    const getAvailableSize = (currentPanels = getPanels()) =>
      getSplitAvailableSize(getContainerSize(), currentPanels.length, getGap());

    const fitSizes = (requestedSizes: SplitPanelSize[], currentPanels = getPanels()) => {
      const total = getAvailableSize(currentPanels);
      if (!currentPanels.length) return [];
      const bounds = currentPanels.map((panel) => getSplitPanelBounds(panel.props, panelSize, total));
      return fitSplitSizes(requestedSizes, total, bounds);
    };

    const getDefaultSizes = (currentPanels = getPanels()): SplitPanelSize[] =>
      getSplitDefaultSizes(currentPanels.map((panel) => panel.props));

    const initializeSizes = usePersistFn(() => {
      const currentPanels = getPanels();
      const nextSizes = fitSizes(getDefaultSizes(currentPanels), currentPanels);
      updateSizes(nextSizes);
      lastAvailableSizeRef.current = getAvailableSize(currentPanels);
      resizeObserverReadyRef.current = Boolean(lastAvailableSizeRef.current);
    });

    const setSizes = usePersistFn((newSizes: SplitPanelSize[]) => {
      const currentPanels = getPanels();
      const normalizedSizes = normalizeSplitSizes(newSizes, currentPanels.length);
      updateSizes(fitSizes(normalizedSizes, currentPanels));
      lastAvailableSizeRef.current = getAvailableSize(currentPanels);
    });

    const reset = usePersistFn(() => {
      updateSizes(fitSizes(getDefaultSizes(), getPanels()));
    });

    const getSizes = usePersistFn(() => [...sizesRef.current]);

    const isDividerResizable = (index: number, currentPanels = getPanels()) =>
      isSplitDividerResizable(currentPanels[index]?.props, currentPanels[index + 1]?.props);

    const getResizedSizes = (index: number, offset: number, sourceSizes: number[]) => {
      const currentPanels = getPanels();
      const total = getAvailableSize(currentPanels);
      return getSplitResizedSizes(
        index,
        offset,
        sourceSizes,
        total,
        currentPanels.map((panel) => panel.props),
        panelSize,
      );
    };

    const removeDragListeners = usePersistFn(() => {
      if (!hasDragListenersRef.current) return;
      const { move, end } = dragListenersRef.current;
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', end);
      document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', end);
      document.removeEventListener('touchcancel', end);
      document.body.style.cursor = bodyCursorRef.current;
      document.body.style.userSelect = bodyUserSelectRef.current;
      hasDragListenersRef.current = false;
    });

    const handleDragMove = usePersistFn((event: MouseEvent | TouchEvent) => {
      if (draggingIndexRef.current < 0) return;
      if (event.cancelable) event.preventDefault();
      dragLastPointRef.current = getSplitEventPoint(event, isVertical);
      const offset = dragLastPointRef.current - dragStartPointRef.current;
      const nextSizes = getResizedSizes(draggingIndexRef.current, offset, dragStartSizesRef.current);
      if (lazy) {
        updatePreviewSizes(nextSizes);
      } else {
        updateSizes(nextSizes);
      }
      onResize?.([...nextSizes]);
    });

    const handleDragEnd = usePersistFn(() => {
      if (draggingIndexRef.current < 0) return;
      const finalSizes = lazy ? previewSizesRef.current : sizesRef.current;
      if (lazy) updateSizes([...finalSizes]);
      updateDraggingIndex(-1);
      updatePreviewSizes([]);
      removeDragListeners();
      onResizeEnd?.([...finalSizes]);
    });

    dragListenersRef.current = {
      move: handleDragMove,
      end: handleDragEnd,
    };

    const handleDragStart = (
      index: number,
      event: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>,
    ) => {
      const nativeEvent = event.nativeEvent as MouseEvent | TouchEvent;
      if (
        !isDividerResizable(index) ||
        draggingIndexRef.current >= 0 ||
        ('button' in nativeEvent && nativeEvent.button !== 0)
      )
        return;
      // React 的 touchstart 是 passive 监听，不能调用 preventDefault，触摸滚动由分割条的 touch-action: none 处理
      if (!('touches' in nativeEvent)) event.preventDefault();
      updateDraggingIndex(index);
      const point = getSplitEventPoint(nativeEvent, isVertical);
      dragStartPointRef.current = point;
      dragLastPointRef.current = point;
      dragStartSizesRef.current = [...sizesRef.current];
      updatePreviewSizes([...sizesRef.current]);
      onResizeStart?.([...sizesRef.current]);
      document.addEventListener('mousemove', handleDragMove);
      document.addEventListener('mouseup', handleDragEnd);
      document.addEventListener('touchmove', handleDragMove, {
        passive: false,
      });
      document.addEventListener('touchend', handleDragEnd);
      document.addEventListener('touchcancel', handleDragEnd);
      hasDragListenersRef.current = true;
      bodyCursorRef.current = document.body.style.cursor;
      bodyUserSelectRef.current = document.body.style.userSelect;
      document.body.style.cursor = isVertical ? 'row-resize' : 'col-resize';
      document.body.style.userSelect = 'none';
    };

    const handleKeydown = (index: number, event: React.KeyboardEvent<HTMLDivElement>) => {
      const decreaseKey = isVertical ? 'ArrowUp' : 'ArrowLeft';
      const increaseKey = isVertical ? 'ArrowDown' : 'ArrowRight';
      if (![decreaseKey, increaseKey].includes(event.key) || !isDividerResizable(index)) return;
      event.preventDefault();
      const offset = event.key === increaseKey ? 10 : -10;
      onResizeStart?.([...sizesRef.current]);
      const nextSizes = getResizedSizes(index, offset, sizesRef.current);
      updateSizes(nextSizes);
      onResize?.([...nextSizes]);
      onResizeEnd?.([...nextSizes]);
    };

    const handleContainerResize = usePersistFn(() => {
      const currentPanels = getPanels();
      const availableSize = getAvailableSize(currentPanels);
      if (!currentPanels.length || !availableSize) return;
      if (
        !resizeObserverReadyRef.current ||
        sizesRef.current.length !== currentPanels.length ||
        !lastAvailableSizeRef.current
      ) {
        resizeObserverReadyRef.current = true;
        initializeSizes();
        return;
      }
      if (Math.abs(availableSize - lastAvailableSizeRef.current) < 0.5) return;
      const ratio = availableSize / lastAvailableSizeRef.current;
      updateSizes(
        fitSizes(
          sizesRef.current.map((size) => size * ratio),
          currentPanels,
        ),
      );
      if (draggingIndexRef.current >= 0) {
        if (lazy) {
          updatePreviewSizes(
            fitSizes(
              previewSizesRef.current.map((size) => size * ratio),
              currentPanels,
            ),
          );
        }
        // 缩放后从当前预览和指针位置继续拖拽，避免旧尺寸覆盖缩放结果。
        dragStartSizesRef.current = [...(lazy ? previewSizesRef.current : sizesRef.current)];
        dragStartPointRef.current = dragLastPointRef.current;
      }
      lastAvailableSizeRef.current = availableSize;
    });

    useResizeObserver(containerRef, handleContainerResize);

    useIsomorphicLayoutEffect(() => {
      initializeSizes();
    }, [initializeSizes, direction, gap, splitSize, panels.length]);

    useEffect(() => removeDragListeners, [removeDragListeners]);

    useImperativeHandle(
      ref,
      () => ({
        className: rootClassName,
        style,
        getSizes,
        reset,
        setSizes,
      }),
      [rootClassName, style, getSizes, reset, setSizes],
    );

    const renderDragger = () =>
      parseTNode(draggerIcon, undefined, <span className={`${componentName}__dragger-default`} />);

    const renderDivider = (index: number, currentPanels: ReactElement<SplitPanelProps>[]) => {
      const resizable = isDividerResizable(index, currentPanels);
      const isDragging = draggingIndex === index;
      const offset = lazy && isDragging && previewSizes.length ? previewSizes[index] - sizes[index] : 0;
      const dividerSize = getSplitSize();
      const gapSize = Math.max(0, gap ?? 0);
      // 外层不占位，只作为定位锚点；gap 会占用面板之间的视觉间距，lazy 拖拽时的位移也作用在外层
      const anchorStyle: CSSProperties = {};
      if (gapSize > 0) {
        if (isVertical) anchorStyle.height = `${gapSize}px`;
        else anchorStyle.width = `${gapSize}px`;
      }
      if (offset) {
        anchorStyle.transform = isVertical ? `translateY(${offset}px)` : `translateX(${offset}px)`;
      }
      const barStyle: CSSProperties | undefined = Object.keys(anchorStyle).length ? anchorStyle : undefined;
      // 可见分割条与可拖拽区域由内部节点实现，尺寸等于 splitSize
      const innerStyle: CSSProperties = {
        ...(splitStyle as CSSProperties),
        ...(isVertical ? { height: `${dividerSize}px` } : { width: `${dividerSize}px` }),
      };

      return (
        <div key={`split-bar-${index}`} className={`${componentName}__bar`} style={barStyle}>
          <div
            className={classNames(`${componentName}__bar-inner`, splitClassName, {
              [`${componentName}__bar-inner--disabled`]: !resizable,
            })}
            style={innerStyle}
            role="separator"
            aria-orientation={isVertical ? 'horizontal' : 'vertical'}
            aria-valuenow={Math.round(sizes[index] || 0)}
            tabIndex={resizable ? 0 : -1}
            onMouseDown={(event) => handleDragStart(index, event)}
            onTouchStart={(event) => handleDragStart(index, event)}
            onKeyDown={(event) => handleKeydown(index, event)}
          >
            <span className={`${componentName}__dragger`}>{renderDragger()}</span>
          </div>
        </div>
      );
    };

    const renderedPanels = getPanels();
    const childrenNodes = renderedPanels.flatMap((panel, index) => {
      const size = sizes[index];
      const panelStyle: CSSProperties = size === undefined ? { flex: '1 1 0' } : { flex: `0 0 ${size}px` };
      const nodes: ReactNode[] = [
        React.cloneElement(panel, {
          key: panel.key ?? `split-panel-${index}`,
          style: { ...(panel.props.style || {}), ...panelStyle },
        }),
      ];
      if (index < renderedPanels.length - 1) nodes.push(renderDivider(index, renderedPanels));
      return nodes;
    });

    return (
      <div
        {...restProps}
        ref={containerRef}
        className={rootClassName}
        style={style}
        data-dragging={draggingIndex >= 0 ? '' : undefined}
      >
        {childrenNodes}
      </div>
    );
  },
  {
    SplitPanel,
  },
);

Split.displayName = 'Split';

export default Split;
