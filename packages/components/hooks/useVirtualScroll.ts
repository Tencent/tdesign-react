/* eslint-disable no-underscore-dangle */
/**
 * 通用虚拟滚动，可支持 Select/List/Table/TreeSelect/Cascader 等组件
 */
import { useMemo, useRef, useState } from 'react';
import { isEqual } from 'lodash-es';

import useIsomorphicLayoutEffect from './useLayoutEffect';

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
  const { visibleData, renderTranslateY } = useMemo<{
    visibleData: any[];
    renderTranslateY: number;
  }>(() => {
    if (!isVirtualScroll) {
      return { visibleData: data, renderTranslateY: 0 };
    }
    if (!dataLength) {
      return { visibleData: [], renderTranslateY: 0 };
    }

    let { startIndex, endIndex } = windowRange;
    const enteringVirtualScroll = !prevIsVirtualRef.current;
    const [fixedStart, fixedEnd] = tScroll.fixedRows;
    let nextTranslateY = translateY;

    if (enteringVirtualScroll || !Number.isFinite(startIndex) || !Number.isFinite(endIndex) || endIndex <= 0) {
      startIndex = 0;
      endIndex = visibleCount;
      nextTranslateY = 0;
    } else if (endIndex > dataLength || startIndex >= dataLength) {
      // 数据长度骤减至旧窗口之前时，回退至尾部有效窗口并同步对齐 render 期偏移，避免首帧空表或偏移越界
      endIndex = dataLength;
      startIndex = Math.max(0, dataLength - visibleCount);
      nextTranslateY = Math.max(0, (startIndex - Math.min(startIndex, fixedStart)) * tScroll.rowHeight);
    } else {
      startIndex = Math.max(0, startIndex);
      endIndex = Math.max(startIndex, endIndex);
    }

    // 计算固定行情况：三个切片区间严格互不相交，避免首尾固定行与主窗口重复或漏行
    const firstIsFake = Boolean(data[0]?.__VIRTUAL_FAKE_DATA);
    const startOffset = firstIsFake ? 1 : 0;
    const fixedStartEnd = Math.min(startOffset + fixedStart, startIndex);
    const fixedStartData = fixedStart && startIndex > startOffset ? data.slice(startOffset, fixedStartEnd) : [];

    const lastIsFake = Boolean(data[dataLength - 1]?.__VIRTUAL_FAKE_DATA);
    const endOffset = lastIsFake ? 1 : 0;
    const fixedEndEnd = dataLength - endOffset;
    const fixedEndStart = Math.max(endIndex, fixedEndEnd - fixedEnd);
    const fixedEndData = fixedEnd && fixedEndStart < fixedEndEnd ? data.slice(fixedEndStart, fixedEndEnd) : [];

    return {
      visibleData: fixedStartData.concat(data.slice(startIndex, endIndex)).concat(fixedEndData),
      renderTranslateY: nextTranslateY,
    };
  }, [isVirtualScroll, data, dataLength, windowRange, visibleCount, tScroll.fixedRows, tScroll.rowHeight, translateY]);

  const getContainerViewportHeight = () => {
    if (!container?.current) return containerHeight.current;
    return containerHeight.current || container.current.getBoundingClientRect().height || 0;
  };

  const getTrScrollTopHeightList = (heightList: number[]) => {
    const list: number[] = [];
    // 大数据场景不建议使用 forEach 一类函数迭代
    // 当前行滚动高度 = 上一行滚动高度 + 当前行高度
    for (let i = 0; i < dataLength; i++) {
      list[i] = (list[i - 1] || 0) + (heightList[i] || tScroll.rowHeight);
    }
    return list;
  };

  // 主窗口之前实际渲染的首部固定行总高度，需与 visibleData 的切片保持一致（不含 firstFullRow 占位行）
  const getStickyHeight = (scrollTopHeightList: number[], startIndex: number) => {
    const startOffset = data[0]?.__VIRTUAL_FAKE_DATA ? 1 : 0;
    const fixedStartEnd = Math.min(startOffset + tScroll.fixedRows[0], startIndex);
    if (fixedStartEnd <= startOffset) return 0;
    return (scrollTopHeightList[fixedStartEnd - 1] || 0) - (scrollTopHeightList[startOffset - 1] || 0);
  };

  const updateVisibleData = (scrollTopHeightList: number[], scrollTop: number) => {
    if (!container?.current || !scrollTopHeightList.length) return;
    const containerCurrentHeight = getContainerViewportHeight();
    const totalHeight = scrollTopHeightList[scrollTopHeightList.length - 1] || 0;
    let effectiveScrollTop = scrollTop;

    // totalHeight 不含展开行、未测量行的真实高度，scrollTop 越过它可能是合法位置，因此仅按尾部计算窗口，
    // 既避免空白死锁，又不改写容器 scrollTop，否则用户将无法滚动到底部
    if (effectiveScrollTop > totalHeight) {
      effectiveScrollTop = Math.max(0, totalHeight - containerCurrentHeight);
    }

    let currentIndex = -1;
    // 获取当前滚动到哪一个元素（大数据场景不建议使用 forEach 一类函数迭代）
    for (let i = 0, len = scrollTopHeightList.length; i < len; i++) {
      if (scrollTopHeightList[i] >= effectiveScrollTop) {
        currentIndex = i;
        break;
      }
    }
    if (currentIndex < 0) {
      currentIndex = scrollTopHeightList.length - 1;
    }

    let lastIndex = scrollTopHeightList.length;
    const scrollBottom = effectiveScrollTop + containerCurrentHeight;
    // 获取当前视窗的最后一个元素（大数据场景不建议使用 forEach 一类函数迭代）
    for (let i = currentIndex, len = scrollTopHeightList.length; i < len; i++) {
      if (scrollTopHeightList[i] >= scrollBottom) {
        lastIndex = i;
        break;
      }
    }

    const startIndex = Math.max(currentIndex - tScroll.bufferSize, 0);
    const endIndex = Math.min(lastIndex + tScroll.bufferSize, scrollTopHeightList.length);

    const lastScrollTop = scrollTopHeightList[startIndex - 1];
    const top = lastScrollTop > 0 ? lastScrollTop : 0;
    const stickyHeight = getStickyHeight(scrollTopHeightList, startIndex);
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

  // 使用 layout effect 在浏览器绘制前同步窗口、偏移、总高度与越界 scrollTop，避免首帧闪烁与空白死锁
  useIsomorphicLayoutEffect(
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
        const prevDataLength = dataRef.current?.length || 0;
        const dataShrank = wasVirtualScroll && dataLength < prevDataLength;
        dataRef.current = data;

        // 数据缩减时仅截断超出新长度的尾部缓存；同长更新（如深位置单元格编辑）或增量追加保留既有行高缓存，
        // 避免回退默认 rowHeight 估算造成窗口前移与输入框失焦，后续挂载行仍会通过 handleRowMounted 修正自身高度
        if (dataChanged && trHeightList.length > dataLength) {
          nextTrHeightList = trHeightList.slice(0, dataLength);
          setTrHeightList(nextTrHeightList);
        }

        const nextScrollTopHeightList = getTrScrollTopHeightList(nextTrHeightList);
        trScrollTopHeightList.current = nextScrollTopHeightList;
        const totalScrollHeight = nextScrollTopHeightList[dataLength - 1] || 0;
        setScrollHeight(totalScrollHeight);

        const containerCurrentHeight = getContainerViewportHeight();
        const maxScrollTop = Math.max(0, totalScrollHeight - containerCurrentHeight);
        let currentScrollTop = container.current?.scrollTop || 0;

        // 仅在数据缩减导致容器 scrollTop 超出新内容高度时主动 clamp，避免 Chromium 因 cursor transition 未自动收敛而停留在空白区域；
        // 等长更新或增量追加时，超出部分可能来自展开行等未计入的高度，不应改写用户的滚动位置
        if (container.current && dataShrank && currentScrollTop > maxScrollTop) {
          currentScrollTop = maxScrollTop;
          container.current.scrollTop = maxScrollTop;
        }

        // totalScrollHeight 与 nextTranslateY 均基于同一份 nextScrollTopHeightList 派生，确保 translateY 始终严格小于 scrollHeight
        let currentIndex = -1;
        for (let i = 0, len = nextScrollTopHeightList.length; i < len; i++) {
          if (nextScrollTopHeightList[i] >= currentScrollTop) {
            currentIndex = i;
            break;
          }
        }
        if (currentIndex < 0) {
          currentIndex = Math.max(dataLength - 1, 0);
        }

        let lastIndex = nextScrollTopHeightList.length;
        const scrollBottom = currentScrollTop + containerCurrentHeight;
        for (let i = currentIndex, len = nextScrollTopHeightList.length; i < len; i++) {
          if (nextScrollTopHeightList[i] >= scrollBottom) {
            lastIndex = i;
            break;
          }
        }

        const maxStartIndex = Math.max(0, dataLength - visibleCount);
        const startIndex = Math.min(Math.max(currentIndex - tScroll.bufferSize, 0), maxStartIndex);
        const endIndex = Math.min(Math.max(startIndex + visibleCount, lastIndex + tScroll.bufferSize), dataLength);

        const prevHeight = startIndex > 0 ? nextScrollTopHeightList[startIndex - 1] || 0 : 0;
        const stickyHeight = getStickyHeight(nextScrollTopHeightList, startIndex);
        const nextTranslateY = Math.max(0, prevHeight - stickyHeight);

        setTranslateY((prev) => (prev === nextTranslateY ? prev : nextTranslateY));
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
    translateY: renderTranslateY,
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
