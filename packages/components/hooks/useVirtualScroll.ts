/* eslint-disable no-underscore-dangle */
/**
 * 通用虚拟滚动，可支持 Select/List/Table/TreeSelect/Cascader 等组件
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { debounce } from 'lodash-es';

import useEventCallback from './useEventCallback';

import type { ScrollToElementParams, TScroll } from '../common';

export type UseVirtualScrollParams = {
  enable?: boolean;
  data: { [key: string]: any }[];
  scroll: TScroll & {
    fixedRows?: Array<number>;
  };
};

export type RowMountedParams = {
  ref: HTMLElement;
  data: {
    [key: string]: any;
    __VIRTUAL_SCROLL_INDEX?: number;
  };
};

type ScrollToElementLayout = {
  getRowsOffset: () => number;
  getRenderedRows: () => HTMLElement[];
};

const requestAnimationFrame =
  (typeof window === 'undefined' ? false : window.requestAnimationFrame) || ((cb) => setTimeout(cb, 16.6));

const useVirtualScroll = (container: React.MutableRefObject<HTMLElement>, params: UseVirtualScrollParams) => {
  const { enable = true, data, scroll } = params;

  const lastVisibleDataRef = useRef(data);

  /** 注意测试：数据长度为空；数据长度小于表格高度等情况。即期望只有数据量达到一定程度才允许开启虚拟滚动 */
  const [visibleData, setVisibleData] = useState<any[]>([]);
  // 滚动过程中表格顶部占位距离
  const [translateY, setTranslateY] = useState(0);
  // 滚动高度，用于显示滚动条
  const [scrollHeight, setScrollHeight] = useState(0);
  // 每一行到顶部的距离总和
  const trScrollTopHeightList = useRef<number[]>([]);
  const rowHeights = useRef(new WeakMap<RowMountedParams['data'], number>());
  const rowDataByElement = useRef(new WeakMap<HTMLElement, RowMountedParams['data']>());
  const measurementFrame = useRef<number>();
  const pendingScroll = useRef<{ index: number; row: RowMountedParams['data']; cancel: () => void }>();

  const tScroll = useMemo(() => {
    if (!scroll) return {};
    return {
      bufferSize: scroll.bufferSize || 10,
      isFixedRowHeight: scroll.isFixedRowHeight ?? false,
      rowHeight: scroll.rowHeight || 47,
      threshold: scroll.threshold || 100,
      type: scroll.type,
      fixedRows: scroll.fixedRows ?? [0, 0],
    };
  }, [scroll]);

  const enableVirtualScroll = useMemo(() => enable && tScroll.type === 'virtual', [enable, tScroll]);
  const isVirtualScroll = useMemo(
    () => enableVirtualScroll && tScroll.threshold < data.length,
    [enableVirtualScroll, tScroll.threshold, data.length],
  );

  const visibleCount = Math.min(tScroll.bufferSize * 3, data.length);
  const visibleRange = useRef<[number, number]>([-1, -1]);

  const updateVisibleData = (offsets: number[], scrollTop: number) => {
    const viewport = container.current;
    if (!offsets.length) return;

    let currentIndex = offsets.length - 1;
    // 获取当前滚动到哪一个元素（大数据场景不建议使用 forEach 一类函数迭代）
    for (let i = 0, len = offsets.length; i < len; i++) {
      if (offsets[i] > scrollTop) {
        currentIndex = i;
        break;
      }
    }
    let lastIndex = offsets.length;
    const containerCurrentHeight =
      viewport?.clientHeight || viewport?.getBoundingClientRect().height || tScroll.bufferSize * 2 * tScroll.rowHeight;
    const scrollBottom = scrollTop + containerCurrentHeight;
    // 获取当前视窗的最后一个元素（大数据场景不建议使用 forEach 一类函数迭代）
    for (let i = currentIndex, len = offsets.length; i < len; i++) {
      if (offsets[i] >= scrollBottom) {
        lastIndex = i;
        break;
      }
    }

    const startIndex = Math.max(currentIndex - tScroll.bufferSize, 0);
    const endIndex = Math.min(lastIndex + tScroll.bufferSize, offsets.length);

    const [fixedStart, fixedEnd] = tScroll.fixedRows;
    // 测量结果变化后，即使渲染区间不变，也需要更新表体的位移。
    const top = offsets[startIndex - 1] || 0;
    const stickyHeight = offsets[Math.min(startIndex, fixedStart) - 1] || 0;
    setTranslateY(top - stickyHeight);

    const [previousStart, previousEnd] = visibleRange.current;
    if (previousStart === startIndex && previousEnd === endIndex && lastVisibleDataRef.current === data) return;

    // 计算固定行情况
    const firstIsFake = data[0]?.__VIRTUAL_FAKE_DATA;
    const isScrollStart = lastIndex - visibleCount <= 0; // 首行开始出现在可视区域
    const startOffset = firstIsFake && !isScrollStart ? 1 : 0;

    let fixedStartData = fixedStart ? data.slice(startOffset, fixedStart + startOffset) : [];
    if (fixedStart && startIndex < fixedStart) {
      fixedStartData = fixedStartData.slice(0, startIndex);
    }

    const lastIsFake = data[data.length - 1]?.__VIRTUAL_FAKE_DATA;
    const isScrollEnd = lastIndex === offsets.length;
    const endOffset = lastIsFake && !isScrollEnd ? 1 : 0;

    let fixedEndData = fixedEnd ? data.slice(data.length - fixedEnd - endOffset) : [];
    const bottomStartIndex = endIndex - data.length + 1 + (fixedEnd ?? 0);
    if (fixedEnd && bottomStartIndex > 0) {
      fixedEndData = fixedEndData.slice(bottomStartIndex);
    }

    visibleRange.current = [startIndex, endIndex];
    lastVisibleDataRef.current = data;
    setVisibleData(fixedStartData.concat(data.slice(startIndex, endIndex)).concat(fixedEndData));
  };

  const updateOffsets = () => {
    const offsets: number[] = [];
    let total = 0;
    for (let i = 0; i < data.length; i++) {
      total += (!tScroll.isFixedRowHeight && rowHeights.current.get(data[i])) || tScroll.rowHeight;
      offsets.push(total);
    }
    trScrollTopHeightList.current = offsets;
    setScrollHeight(total);
    if (isVirtualScroll) updateVisibleData(offsets, container.current?.scrollTop ?? 0);
  };

  const flushMeasurements = useEventCallback(() => {
    measurementFrame.current = undefined;
    if (isVirtualScroll) updateOffsets();
  });

  // 仅非固定高度场景需要
  const handleRowMounted = (rowData: RowMountedParams) => {
    if (!isVirtualScroll || !rowData || tScroll.isFixedRowHeight || !container?.current) return;
    rowDataByElement.current.set(rowData.ref, rowData.data);
    const trHeight = rowData.ref.offsetHeight;
    if (!trHeight || rowHeights.current.get(rowData.data) === trHeight) return;

    rowHeights.current.set(rowData.data, trHeight);
    if (measurementFrame.current === undefined) {
      measurementFrame.current = window.requestAnimationFrame(flushMeasurements);
    }
  };

  const handleScroll = useEventCallback(() => {
    if (!isVirtualScroll || !container.current) return;
    updateVisibleData(trScrollTopHeightList.current, container.current.scrollTop);
  });

  const addIndexToData = (data: any[]) => {
    data.forEach((item, index) => {
      Reflect.set(item, '__VIRTUAL_SCROLL_INDEX', index);
    });
  };

  const updateScrollTop = ({ index, top = 0, behavior }: ScrollToElementParams) => {
    const scrollTop = trScrollTopHeightList.current[index] - top;
    container.current?.scrollTo({
      top: scrollTop,
      behavior: behavior || 'auto',
    });
  };

  /**
   * 滚动到指定元素（对外暴露的方法，谨慎修改）
   */
  const scrollToElement = (params: ScrollToElementParams, layout?: ScrollToElementLayout) => {
    if (!layout) {
      // 根据累计高度定位
      updateScrollTop(params);
      if (!tScroll.isFixedRowHeight) {
        requestAnimationFrame(() => setTimeout(() => updateScrollTop(params), params.time ?? 60));
      }
      return;
    }

    // 根据布局估算位置，动态行高在滚动结束后按实际位置校准
    const { index, top = 0, time = 60, behavior = 'auto' } = params;
    const viewport = container.current;
    if (!viewport || !Number.isInteger(index) || index < -1 || index >= data.length) return;

    pendingScroll.current?.cancel();
    if (index === -1) {
      viewport.scrollTo({ top: 0, behavior });
      return;
    }

    const getEstimatedTop = () => {
      const rowOffset = trScrollTopHeightList.current[index - 1] ?? index * tScroll.rowHeight;
      return rowOffset + layout.getRowsOffset() - top;
    };

    if (!isVirtualScroll || tScroll.isFixedRowHeight) {
      viewport.scrollTo({ top: getEstimatedTop(), behavior });
      return;
    }

    const startedAt = Date.now();
    const target = data[index];
    let frame: number;
    let correctionTimer: ReturnType<typeof setTimeout>;

    const correctPosition = (attemptsLeft: number) => {
      const row = layout.getRenderedRows().find((element) => rowDataByElement.current.get(element) === target);
      const viewportTop = viewport.getBoundingClientRect().top + viewport.clientTop;
      const wantedTop = row
        ? viewport.scrollTop + row.getBoundingClientRect().top - viewportTop - top
        : getEstimatedTop();
      const scrollTop = Math.max(0, Math.min(wantedTop, viewport.scrollHeight - viewport.clientHeight));
      const needsCorrection = Math.abs(scrollTop - viewport.scrollTop) > 1;

      if (needsCorrection) viewport.scrollTo({ top: scrollTop, behavior: 'instant' });
      // 高度估算更新后，目标行可能移出渲染范围，修正滚动位置后等待新一批行渲染
      if (attemptsLeft > 0 && (needsCorrection || !row)) {
        if (!row) handleScroll();
        frame = window.requestAnimationFrame(() => correctPosition(attemptsLeft - 1));
      } else {
        cancel();
      }
    };

    const settle = debounce(finishScroll, behavior === 'smooth' ? Math.max(time, 80) : time);

    function finishScroll() {
      settle.cancel();
      viewport.removeEventListener('scroll', settle);
      viewport.removeEventListener('scrollend', finishScroll);
      correctionTimer = setTimeout(
        () => {
          // 行可能在挂载后异步改变高度，定位前重新测量当前窗口内的行
          layout.getRenderedRows().forEach((ref) => {
            const row = rowDataByElement.current.get(ref);
            if (row) handleRowMounted({ ref, data: row });
          });
          frame = window.requestAnimationFrame(() => correctPosition(4));
        },
        Math.max(0, time - (Date.now() - startedAt)),
      );
    }

    function cancel() {
      settle.cancel();
      clearTimeout(correctionTimer);
      window.cancelAnimationFrame(frame);
      viewport.removeEventListener('scroll', settle);
      viewport.removeEventListener('scrollend', finishScroll);
      viewport.removeEventListener('wheel', cancel);
      viewport.removeEventListener('pointerdown', cancel);
      pendingScroll.current = undefined;
    }

    pendingScroll.current = { index, row: target, cancel };
    viewport.addEventListener('scroll', settle);
    viewport.addEventListener('scrollend', finishScroll);
    viewport.addEventListener('wheel', cancel, { passive: true });
    viewport.addEventListener('pointerdown', cancel);
    viewport.scrollTo({ top: getEstimatedTop(), behavior });
    settle();
  };

  useEffect(() => () => pendingScroll.current?.cancel(), [isVirtualScroll, tScroll.isFixedRowHeight]);
  useEffect(() => {
    const pending = pendingScroll.current;
    if (pending && data[pending.index] !== pending.row) pending.cancel();
  }, [data]);

  useEffect(
    () => {
      if (!enableVirtualScroll) return;
      if (isVirtualScroll) {
        addIndexToData(data);
      } else if (data.length) {
        // 保留非虚拟列表的数据，避免切换阈值时重置滚动位置
        setVisibleData(data);
      }
      visibleRange.current = [-1, -1];
      updateOffsets();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, tScroll, enableVirtualScroll, isVirtualScroll],
  );

  useEffect(
    () => () => {
      if (measurementFrame.current !== undefined) {
        window.cancelAnimationFrame(measurementFrame.current);
        measurementFrame.current = undefined;
      }
    },
    [],
  );

  return {
    visibleData,
    translateY,
    scrollHeight,
    isVirtualScroll,
    handleScroll,
    handleRowMounted,
    scrollToElement,
  };
};

export type VirtualScrollConfig = ReturnType<typeof useVirtualScroll>;

export default useVirtualScroll;
