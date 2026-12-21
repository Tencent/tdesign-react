/* eslint-disable no-underscore-dangle */
/**
 * 通用虚拟滚动，可支持 Select/List/Table/TreeSelect/Cascader 等组件
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { isEqual } from 'lodash-es';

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

type VirtualWindowRange = {
  startIndex: number;
  endIndex: number;
};

const requestAnimationFrame =
  (typeof window === 'undefined' ? false : window.requestAnimationFrame) || ((cb) => setTimeout(cb, 16.6));

const useVirtualScroll = (container: React.MutableRefObject<HTMLElement>, params: UseVirtualScrollParams) => {
  const { enable = true, data = [], scroll } = params;
  const dataLength = data.length;

  const dataRef = useRef(data);
  const containerHeight = useRef(0);

  // 滚动过程中表格顶部占位距离
  const [translateY, setTranslateY] = useState(0);
  // 滚动高度，用于显示滚动条
  const [scrollHeight, setScrollHeight] = useState(0);
  // 每一行到顶部的距离总和
  const trScrollTopHeightList = useRef<number[]>([]);
  // 每一行的实际高度
  const [trHeightList, setTrHeightList] = useState<number[]>([]);

  const tScroll = useMemo(
    () => ({
      bufferSize: scroll?.bufferSize || 10,
      isFixedRowHeight: scroll?.isFixedRowHeight ?? false,
      rowHeight: scroll?.rowHeight || 47,
      threshold: scroll?.threshold || 100,
      type: scroll?.type,
      fixedRows: scroll?.fixedRows ?? [0, 0],
    }),
    [scroll],
  );

  const enableVirtualScroll = useMemo(() => enable && tScroll.type === 'virtual', [enable, tScroll]);
  const isVirtualScroll = useMemo(
    () => enableVirtualScroll && tScroll.threshold < dataLength,
    [enableVirtualScroll, tScroll.threshold, dataLength],
  );
  const prevIsVirtualRef = useRef(isVirtualScroll);

  const visibleCount = Math.min(tScroll.bufferSize * 3, dataLength);
  const [windowRange, setWindowRange] = useState<VirtualWindowRange>(() => ({
    startIndex: 0,
    endIndex: isVirtualScroll ? visibleCount : 0,
  }));

  // 在 render 期同步构建实例级行索引映射并尽力写入 __VIRTUAL_SCROLL_INDEX，
  // 既保证首帧渲染与子组件 useEffect(handleRowMounted) 可读到最新索引，又兼容冻结对象与多表共享引用
  const rowIndexMap = useMemo(() => {
    const map = new WeakMap<object, number>();
    if (!isVirtualScroll || !dataLength) return map;
    for (let i = 0; i < dataLength; i++) {
      const item = data[i];
      if (item && typeof item === 'object') {
        map.set(item, i);
        Reflect.set(item, '__VIRTUAL_SCROLL_INDEX', i);
      }
    }
    return map;
  }, [isVirtualScroll, data, dataLength]);

  const getRowIndex = (row: any): number | undefined => {
    if (row && typeof row === 'object') {
      const mappedIndex = rowIndexMap.get(row);
      if (typeof mappedIndex === 'number') return mappedIndex;
      if (typeof row.__VIRTUAL_SCROLL_INDEX === 'number') return row.__VIRTUAL_SCROLL_INDEX;
    }
    return undefined;
  };

  /** 注意测试：数据长度为空；数据长度小于表格高度等情况。即期望只有数据量达到一定程度才允许开启虚拟滚动 */
  const visibleData = useMemo<any[]>(() => {
    if (!isVirtualScroll) {
      return data;
    }
    if (!dataLength) return [];

    let { startIndex, endIndex } = windowRange;
    const enteringVirtualScroll = !prevIsVirtualRef.current;

    if (enteringVirtualScroll || !Number.isFinite(startIndex) || !Number.isFinite(endIndex) || endIndex <= 0) {
      startIndex = 0;
      endIndex = visibleCount;
    } else if (endIndex > dataLength || startIndex >= dataLength) {
      // 数据长度骤减至旧窗口之前时，回退至尾部有效窗口，避免同步渲染帧出现空表闪烁
      endIndex = dataLength;
      startIndex = Math.max(0, dataLength - visibleCount);
    } else {
      startIndex = Math.max(0, startIndex);
      endIndex = Math.max(startIndex, endIndex);
    }

    // 计算固定行情况：三个切片区间严格互不相交，避免首尾固定行与主窗口重复或漏行
    const [fixedStart, fixedEnd] = tScroll.fixedRows;

    const firstIsFake = Boolean(data[0]?.__VIRTUAL_FAKE_DATA);
    const startOffset = firstIsFake ? 1 : 0;
    const fixedStartEnd = Math.min(startOffset + fixedStart, startIndex);
    const fixedStartData = fixedStart && startIndex > startOffset ? data.slice(startOffset, fixedStartEnd) : [];

    const lastIsFake = Boolean(data[dataLength - 1]?.__VIRTUAL_FAKE_DATA);
    const endOffset = lastIsFake ? 1 : 0;
    const fixedEndEnd = dataLength - endOffset;
    const fixedEndStart = Math.max(endIndex, fixedEndEnd - fixedEnd);
    const fixedEndData = fixedEnd && fixedEndStart < fixedEndEnd ? data.slice(fixedEndStart, fixedEndEnd) : [];

    return fixedStartData.concat(data.slice(startIndex, endIndex)).concat(fixedEndData);
  }, [isVirtualScroll, data, dataLength, windowRange, visibleCount, tScroll.fixedRows]);

  const getTrScrollTopHeightList = (heightList: number[]) => {
    const list: number[] = [];
    // 大数据场景不建议使用 forEach 一类函数迭代
    // 当前行滚动高度 = 上一行滚动高度 + 当前行高度
    for (let i = 0; i < dataLength; i++) {
      list[i] = (list[i - 1] || 0) + (heightList[i] || tScroll.rowHeight);
    }
    return list;
  };

  const updateVisibleData = (scrollTopHeightList: number[], scrollTop: number) => {
    if (!container?.current) return;
    let currentIndex = -1;
    // 获取当前滚动到哪一个元素（大数据场景不建议使用 forEach 一类函数迭代）
    for (let i = 0, len = scrollTopHeightList.length; i < len; i++) {
      if (scrollTopHeightList[i] >= scrollTop) {
        currentIndex = i;
        break;
      }
    }
    let lastIndex = scrollTopHeightList.length;
    const containerCurrentHeight = containerHeight.current || container.current.getBoundingClientRect().height;
    const scrollBottom = scrollTop + containerCurrentHeight;
    // 获取当前视窗的最后一个元素（大数据场景不建议使用 forEach 一类函数迭代）
    for (let i = currentIndex, len = scrollTopHeightList.length; i < len; i++) {
      if (scrollTopHeightList[i] >= scrollBottom) {
        lastIndex = i;
        break;
      }
    }

    if (currentIndex < 0) return;
    const startIndex = Math.max(currentIndex - tScroll.bufferSize, 0);
    const endIndex = Math.min(lastIndex + tScroll.bufferSize, scrollTopHeightList.length);

    const [fixedStart] = tScroll.fixedRows;
    const lastScrollTop = scrollTopHeightList[startIndex - 1];
    const top = lastScrollTop > 0 ? lastScrollTop : 0;
    const stickyHeight = scrollTopHeightList[Math.min(startIndex, fixedStart) - 1] || 0;
    const nextTranslateY = Math.max(0, top - stickyHeight);

    setTranslateY((prev) => (prev === nextTranslateY ? prev : nextTranslateY));
    setWindowRange((prev) =>
      prev.startIndex === startIndex && prev.endIndex === endIndex ? prev : { startIndex, endIndex },
    );
  };

  // 仅非固定高度场景需要
  const handleRowMounted = (rowData: RowMountedParams) => {
    if (!isVirtualScroll || !rowData || tScroll.isFixedRowHeight || !container?.current) return;
    const trHeight = rowData.ref.offsetHeight;
    const rowIndex = getRowIndex(rowData.data);
    if (typeof rowIndex !== 'number') return;
    const newTrHeightList = [...trHeightList];
    if (newTrHeightList[rowIndex] !== trHeight) {
      newTrHeightList[rowIndex] = trHeight;
      setTrHeightList(newTrHeightList);

      const scrollTopHeightList = getTrScrollTopHeightList(newTrHeightList);
      trScrollTopHeightList.current = scrollTopHeightList;

      const lastIndex = scrollTopHeightList.length - 1;
      setScrollHeight(scrollTopHeightList[lastIndex] - containerHeight.current);
      updateVisibleData(scrollTopHeightList, container.current.scrollTop);
    }
  };

  const handleScroll = () => {
    if (!isVirtualScroll || !container?.current) return;
    updateVisibleData(trScrollTopHeightList.current, container.current.scrollTop);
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
  const scrollToElement = (p: ScrollToElementParams) => {
    updateScrollTop(p);
    if (!tScroll.isFixedRowHeight) {
      requestAnimationFrame(() => {
        const duration = p.time ?? 60;
        const timer = setTimeout(() => {
          updateScrollTop(p);
          clearTimeout(timer);
        }, duration);
      });
    }
  };

  // 固定高度场景，可直接通过数据长度计算出最大滚动高度
  useEffect(
    () => {
      if (!isVirtualScroll) {
        prevIsVirtualRef.current = false;
        setTranslateY((prev) => (prev === 0 ? prev : 0));
        setScrollHeight((prev) => (prev === 0 ? prev : 0));
        setWindowRange((prev) =>
          prev.startIndex === 0 && prev.endIndex === 0 ? prev : { startIndex: 0, endIndex: 0 },
        );
        setTrHeightList((prev) => (prev.length ? [] : prev));
        dataRef.current = data;
        trScrollTopHeightList.current = enableVirtualScroll && dataLength ? getTrScrollTopHeightList([]) : [];
        return;
      }

      const wasVirtualScroll = prevIsVirtualRef.current;
      prevIsVirtualRef.current = true;

      const dataChanged = !isEqual(dataRef.current, data);
      const scrollTopHeightList = trScrollTopHeightList.current;
      let nextTrHeightList = trHeightList;

      if (wasVirtualScroll && scrollTopHeightList?.length === dataLength && !dataChanged) {
        // 正常滚动或行高更新时同步可见窗口与总高度
        const lastIndex = scrollTopHeightList.length - 1;
        setScrollHeight(scrollTopHeightList[lastIndex]);
        if (container?.current) {
          updateVisibleData(scrollTopHeightList, container.current.scrollTop);
        }
      } else {
        /**
         * 进入这个分支的场景可能有：
         * - 初始化或由非虚拟滚动切入虚拟滚动
         * - 外部数据动态更新（长度变化、内容结构变化等）
         */
        dataRef.current = data;
        if (dataChanged && trHeightList.length) {
          nextTrHeightList = [];
          setTrHeightList([]);
        }

        const nextScrollTopHeightList = getTrScrollTopHeightList(nextTrHeightList);
        trScrollTopHeightList.current = nextScrollTopHeightList;
        const totalScrollHeight = dataLength * tScroll.rowHeight;
        setScrollHeight(totalScrollHeight);

        // 如果之前存在滚动，数据内容未变时沿用累计行高表；数据变更后基于新数据默认行高估算，避免混用旧行高表导致 translateY > scrollHeight
        const currentScrollTop = container.current?.scrollTop || 0;
        let currentIndex = Math.floor(currentScrollTop / tScroll.rowHeight);
        if (!dataChanged && scrollTopHeightList?.length) {
          for (let i = 0; i < scrollTopHeightList.length; i++) {
            if (scrollTopHeightList[i] >= currentScrollTop) {
              currentIndex = i;
              break;
            }
          }
        }
        currentIndex = Math.min(currentIndex, Math.max(dataLength - 1, 0));

        const maxStartIndex = Math.max(0, dataLength - visibleCount);
        const startIndex = Math.min(Math.max(currentIndex - tScroll.bufferSize, 0), maxStartIndex);
        const endIndex = Math.min(startIndex + visibleCount, dataLength);

        const [fixedStart] = tScroll.fixedRows;
        let nextTranslateY = Math.max(0, (startIndex - Math.min(startIndex, fixedStart)) * tScroll.rowHeight);

        if (!dataChanged && scrollTopHeightList?.length > 0 && startIndex > 0) {
          const prevHeight = scrollTopHeightList[Math.min(startIndex - 1, scrollTopHeightList.length - 1)] || 0;
          const stickyHeight = scrollTopHeightList[Math.min(startIndex, fixedStart) - 1] || 0;
          nextTranslateY = Math.max(0, prevHeight - stickyHeight);
        }

        setTranslateY(nextTranslateY);
        setWindowRange((prev) =>
          prev.startIndex === startIndex && prev.endIndex === endIndex ? prev : { startIndex, endIndex },
        );
      }

      const timer = setTimeout(() => {
        if (container.current) {
          const tmpContainerHeight = container.current.getBoundingClientRect().height;
          containerHeight.current = tmpContainerHeight;
          const nextScrollTopHeightList = getTrScrollTopHeightList(nextTrHeightList);
          trScrollTopHeightList.current = nextScrollTopHeightList;
          clearTimeout(timer);
        }
      }, 1);

      return () => {
        clearTimeout(timer);
      };
    },
    // eslint-disable-next-line
    [
      container,
      data,
      dataLength,
      tScroll,
      enableVirtualScroll,
      isVirtualScroll,
      trHeightList,
    ],
  );

  return {
    visibleData,
    translateY,
    scrollHeight,
    isVirtualScroll,
    handleScroll,
    handleRowMounted,
    scrollToElement,
    getRowIndex,
  };
};

export type VirtualScrollConfig = ReturnType<typeof useVirtualScroll>;

export default useVirtualScroll;
