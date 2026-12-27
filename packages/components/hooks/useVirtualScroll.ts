/* eslint-disable no-underscore-dangle */
/**
 * 通用虚拟滚动，可支持 Select/List/Table/TreeSelect/Cascader 等组件
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { isEqual } from 'lodash-es';

import { usePersistFn } from './usePersistFn';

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

const requestAnimationFrame =
  (typeof window === 'undefined' ? false : window.requestAnimationFrame) || ((cb) => setTimeout(cb, 16.6));

const getContainerHeight = (el: HTMLElement | null) => {
  if (!el) return 0;
  // 优先使用布局坐标系下的 clientHeight / offsetHeight，避免祖先存在 transform: scale() 动画时
  // getBoundingClientRect().height 被缩放扭曲而与 row.offsetHeight / scrollTop 坐标系不一致；
  // 仅当二者均为 0 时回退至 getBoundingClientRect().height，兼容仅 mock 该方法的测试环境。
  return el.clientHeight || el.offsetHeight || el.getBoundingClientRect().height || 0;
};

const useVirtualScroll = (container: React.MutableRefObject<HTMLElement>, params: UseVirtualScrollParams) => {
  const { enable = true, data, scroll } = params;

  const dataRef = useRef(data);
  const lastVisibleDataRef = useRef(data);
  const containerHeight = useRef(0);
  const lastMeasureRef = useRef({ height: 0, contentHeight: 0, autoHeight: 0 });
  const mountedRowRefs = useRef<Map<HTMLElement, RowMountedParams['data']>>(new Map());
  const observedElementRef = useRef<HTMLElement | null>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);

  /** 注意测试：数据长度为空；数据长度小于表格高度等情况。即期望只有数据量达到一定程度才允许开启虚拟滚动 */
  const [visibleData, setVisibleData] = useState<any[]>([]);
  // 滚动过程中表格顶部占位距离
  const [translateY, setTranslateY] = useState(0);
  // 滚动高度，用于显示滚动条
  const [scrollHeight, setScrollHeight] = useState(0);
  // 每一行到顶部的距离总和
  const trScrollTopHeightList = useRef<number[]>([]);
  // 上次同步时的总高度，用于判断总高度是否变小
  const lastTotalHeightRef = useRef(0);
  // 每一行的实际高度
  const [trHeightList, setTrHeightList] = useState<number[]>([]);
  // 同一次提交会挂载多行，需基于最新值逐行累积，避免相互覆盖
  const trHeightListRef = useRef<number[]>(trHeightList);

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
  const [startAndEndIndex, setStartAndEndIndex] = useState<[number, number]>(() => [0, visibleCount]);

  const getTrScrollTopHeightList = (trHeightList: number[]) => {
    const list: number[] = [];
    // 大数据场景不建议使用 forEach 一类函数迭代
    // 当前行滚动高度 = 上一行滚动高度 + 当前行高度
    for (let i = 0, len = data.length; i < len; i++) {
      list[i] = (list[i - 1] || 0) + (trHeightList[i] || tScroll.rowHeight);
    }
    return list;
  };

  // 容器没有限高时会被渲染的行撑高，若据此继续增加行数会循环增长，此时沿用被撑高前的高度
  const measureContainerHeight = (el: HTMLElement) => {
    const height = getContainerHeight(el);
    if (height <= 0) return 0;
    const contentHeight = Array.from(el.children || []).reduce(
      (total, child) => total + ((child as HTMLElement).offsetHeight || 0),
      0,
    );
    const last = lastMeasureRef.current;
    const heightDiff = height - last.height;
    const contentDiff = contentHeight - last.contentHeight;
    // 2px 以内视为取整误差
    if (Math.abs(heightDiff) > 2 || Math.abs(contentDiff) > 2) {
      const resizedByContent = Math.abs(contentDiff) > 2 && Math.abs(heightDiff - contentDiff) <= 2;
      let autoHeight = 0;
      // max-height 为具体数值时，高度增长有上限，按实际高度处理即可
      const isUnlimited = !window.getComputedStyle(el).maxHeight.endsWith('px');
      if (last.height > 0 && resizedByContent && isUnlimited) {
        // 高度上限为百分比等情况时也会先随内容增高，至少按窗口高度渲染，才能撑到上限
        autoHeight = last.autoHeight || Math.max(last.height, window.innerHeight, visibleCount * tScroll.rowHeight);
      }
      lastMeasureRef.current = { height, contentHeight, autoHeight };
    }
    return lastMeasureRef.current.autoHeight || height;
  };

  const updateVisibleData = (trScrollTopHeightList: number[], scrollTop: number) => {
    if (!container?.current) return;
    const measuredContainerHeight = measureContainerHeight(container.current);
    const containerCurrentHeight = measuredContainerHeight || containerHeight.current;
    if (measuredContainerHeight > 0) {
      containerHeight.current = measuredContainerHeight;
    } else if (containerCurrentHeight <= 0 && scrollTop === 0) {
      // 容器尚不可见（如 display: none）且位于顶部，避免按 0 高度将首屏数据误裁为仅剩 bufferSize 行
      return;
    }

    let startTop = scrollTop;
    let scrollBottom = scrollTop + containerCurrentHeight;
    // 容器被行撑高时，上方的缓冲行也会计入容器高度，导致末尾几行滚动不到，因此不保留
    const { height: actualHeight, autoHeight } = lastMeasureRef.current;
    const isAutoHeight = autoHeight > 0;
    if (isAutoHeight) {
      startTop += 1;
      const dataLength = trScrollTopHeightList.length;
      const totalHeight = trScrollTopHeightList[dataLength - 1];
      // 占位元素更新前 scrollHeight 会偏小，需同时满足已滚过估算总高
      if (scrollTop + actualHeight >= Math.max(container.current.scrollHeight, totalHeight) - 1) {
        const [start, end] = startAndEndIndex;
        const renderedHeight = totalHeight - (trScrollTopHeightList[start - 1] || 0);
        // 已渲染到末尾时保持不变，避免行数与容器高度互相推高
        if (end === dataLength && lastVisibleDataRef.current === data && renderedHeight >= containerCurrentHeight) {
          return;
        }
        startTop = Math.min(startTop, totalHeight - containerCurrentHeight + 1);
        scrollBottom = Infinity;
      }
    }

    let currentIndex = -1;
    // 获取当前滚动到哪一个元素（大数据场景不建议使用 forEach 一类函数迭代）
    for (let i = 0, len = trScrollTopHeightList.length; i < len; i++) {
      if (trScrollTopHeightList[i] >= startTop) {
        currentIndex = i;
        break;
      }
    }
    let lastIndex = trScrollTopHeightList.length;
    // 获取当前视窗的最后一个元素（大数据场景不建议使用 forEach 一类函数迭代）
    for (let i = currentIndex, len = trScrollTopHeightList.length; i < len; i++) {
      if (trScrollTopHeightList[i] >= scrollBottom) {
        lastIndex = i;
        break;
      }
    }

    if (currentIndex < 0) return;
    const startIndex = isAutoHeight ? currentIndex : Math.max(currentIndex - tScroll.bufferSize, 0);
    const endIndex = Math.min(lastIndex + tScroll.bufferSize, trScrollTopHeightList.length);

    // 计算固定行情况
    const { fixedRows } = tScroll;
    const [fixedStart, fixedEnd] = fixedRows;

    const firstIsFake = data[0]?.__VIRTUAL_FAKE_DATA;
    const isScrollStart = lastIndex - visibleCount <= 0; // 首行开始出现在可视区域
    const startOffset = firstIsFake && !isScrollStart ? 1 : 0;

    let fixedStartData = fixedStart ? data.slice(startOffset, fixedStart + startOffset) : [];
    if (fixedStart && startIndex < fixedStart) {
      fixedStartData = fixedStartData.slice(0, startIndex);
    }

    const lastIsFake = data[data.length - 1]?.__VIRTUAL_FAKE_DATA;
    const isScrollEnd = lastIndex === trScrollTopHeightList.length;
    const endOffset = lastIsFake && !isScrollEnd ? 1 : 0;

    let fixedEndData = fixedEnd ? data.slice(data.length - fixedEnd - endOffset) : [];
    const bottomStartIndex = endIndex - data.length + 1 + (fixedEnd ?? 0);
    if (fixedEnd && bottomStartIndex > 0) {
      fixedEndData = fixedEndData.slice(bottomStartIndex);
    }

    // 渲染范围不变时，前面行的高度也可能已更新，需始终按最新行高计算
    const lastScrollTop = trScrollTopHeightList[startIndex - 1];
    const top = lastScrollTop > 0 ? lastScrollTop : 0;
    const stickyHeight = trScrollTopHeightList[Math.min(startIndex, fixedStart) - 1] || 0;
    setTranslateY(top - stickyHeight);

    // 除了视口起止下标发生变化外，还需要考虑底层 data 引用的变化
    const indexChanged = startAndEndIndex.join() !== [startIndex, endIndex].join();
    const dataSourceChanged = lastVisibleDataRef.current !== data;
    if ((indexChanged || dataSourceChanged) && startIndex >= 0) {
      const tmpVisibleData = fixedStartData.concat(data.slice(startIndex, endIndex)).concat(fixedEndData);
      setVisibleData(tmpVisibleData);
      lastVisibleDataRef.current = data;
      if (indexChanged) {
        setStartAndEndIndex([startIndex, endIndex]);
      }
    }
  };

  const addIndexToData = (data: any[]) => {
    data.forEach((item, index) => {
      Reflect.set(item, '__VIRTUAL_SCROLL_INDEX', index);
    });
  };

  // 已挂载的行可能因容器变宽、内容折叠等改变高度，同步时统一重测
  const measureMountedRows = () => {
    if (tScroll.isFixedRowHeight || !mountedRowRefs.current.size) return;
    // 行数据可能被多个列表共用，下标会被其他列表改写，重测前先写回
    addIndexToData(data);
    let updated = false;
    const newTrHeightList = [...trHeightListRef.current];
    mountedRowRefs.current.forEach((rowData, rowEl) => {
      if (rowEl.isConnected === false) {
        mountedRowRefs.current.delete(rowEl);
        resizeObserverRef.current?.unobserve?.(rowEl);
        return;
      }
      const rowIndex = rowData.__VIRTUAL_SCROLL_INDEX;
      const trHeight = rowEl.offsetHeight;
      if (trHeight > 0 && rowIndex < data.length && newTrHeightList[rowIndex] !== trHeight) {
        newTrHeightList[rowIndex] = trHeight;
        updated = true;
      }
    });
    if (updated) {
      trHeightListRef.current = newTrHeightList;
      setTrHeightList(newTrHeightList);
    }
  };

  const syncContainerHeight = usePersistFn(() => {
    if (!isVirtualScroll || !container?.current) return;
    if (getContainerHeight(container.current) <= 0) {
      containerHeight.current = 0;
      if (trScrollTopHeightList.current.length !== data.length) {
        trScrollTopHeightList.current = getTrScrollTopHeightList(trHeightListRef.current);
      }
      return;
    }

    measureMountedRows();
    // 行数、行高或 rowHeight 变化后都需重建
    const scrollTopHeightList = getTrScrollTopHeightList(trHeightListRef.current);
    trScrollTopHeightList.current = scrollTopHeightList;
    const totalHeight = scrollTopHeightList[scrollTopHeightList.length - 1];
    const isShrunk = totalHeight < lastTotalHeightRef.current;
    lastTotalHeightRef.current = totalHeight;
    setScrollHeight(totalHeight);
    // 总高度变小后 scrollTop 可能超出范围，需收回到末尾；展开行也会使其超出，但不改变总高度，保持原位置
    const { scrollTop } = container.current;
    updateVisibleData(scrollTopHeightList, isShrunk ? Math.min(scrollTop, totalHeight - 1) : scrollTop);
  });

  // 仅非固定高度场景需要
  const handleRowMounted = (rowData: RowMountedParams) => {
    if (!isVirtualScroll || !rowData || tScroll.isFixedRowHeight || !container?.current) return;
    const trHeight = rowData.ref.offsetHeight;
    const rowIndex = rowData.data.__VIRTUAL_SCROLL_INDEX;
    if (!mountedRowRefs.current.has(rowData.ref)) {
      resizeObserverRef.current?.observe(rowData.ref);
    }
    mountedRowRefs.current.set(rowData.ref, rowData.data);
    // 隐藏容器内挂载时行高为 0，数据刚超过 threshold 时行下标还未写入，均留待同步时补测
    if (trHeight <= 0 || typeof rowIndex !== 'number') return;
    if (trHeightListRef.current[rowIndex] !== trHeight) {
      const newTrHeightList = [...trHeightListRef.current];
      newTrHeightList[rowIndex] = trHeight;
      trHeightListRef.current = newTrHeightList;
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
      if (!enableVirtualScroll) return;

      if (!isVirtualScroll) {
        mountedRowRefs.current.clear();
        if (!data.length) return;
        // 避免从非虚拟滚动切换到虚拟滚动时，数据瞬间为[]，导致滚动位置重置的问题
        setVisibleData(data);
        dataRef.current = data;
        trScrollTopHeightList.current = getTrScrollTopHeightList(trHeightList);
        return;
      }

      // 给数据添加下标
      addIndexToData(data);

      const dataChanged = !isEqual(dataRef.current, data);
      const scrollTopHeightList = trScrollTopHeightList.current;
      if (scrollTopHeightList?.length === data?.length && !dataChanged) {
        // 正常滚动时更新可见数据
        const lastIndex = scrollTopHeightList.length - 1;
        setScrollHeight(scrollTopHeightList[lastIndex]);
        updateVisibleData(scrollTopHeightList, container.current.scrollTop);
      } else {
        /**
        /* 进入这个分支的场景可能有：
         * - 初始化
         * - 外部数据动态更新（长度变化、内容结构变化等）
         */
        dataRef.current = data;
        // 沿用已测得的行高估算，避免总高度短暂变小导致滚动位置被浏览器收回
        setScrollHeight(getTrScrollTopHeightList(trHeightListRef.current)[data.length - 1]);

        // 如果之前存在滚动，基于原先数据计算位置
        const currentScrollTop = container.current?.scrollTop || 0;
        let currentIndex = Math.floor(currentScrollTop / tScroll.rowHeight);
        for (let i = 0; i < scrollTopHeightList?.length; i++) {
          if (scrollTopHeightList[i] >= currentScrollTop) {
            currentIndex = i;
            break;
          }
        }

        // currentIndex 来自旧数据，行数骤减时可能超出新数据范围
        const startIndex = Math.max(Math.min(currentIndex, data.length - 1) - tScroll.bufferSize, 0);
        const endIndex = Math.min(startIndex + visibleCount, data.length);
        const tmpData = data.slice(startIndex, endIndex);

        let translateY = startIndex * tScroll.rowHeight;

        if (scrollTopHeightList?.length > 0 && startIndex > 0) {
          const prevHeight = scrollTopHeightList[Math.min(startIndex - 1, scrollTopHeightList.length - 1)] || 0;
          translateY = Math.max(0, prevHeight);
        }

        setVisibleData(tmpData);
        setTranslateY(translateY);
        lastVisibleDataRef.current = data;
        if (startAndEndIndex.join() !== [startIndex, endIndex].join()) {
          setStartAndEndIndex([startIndex, endIndex]);
        }
      }

      const timer = setTimeout(() => {
        syncContainerHeight();
      }, 1);

      return () => {
        clearTimeout(timer);
      };
    },
    // eslint-disable-next-line
    [container, data, tScroll, isVirtualScroll, startAndEndIndex, trHeightList],
  );

  useEffect(() => {
    if (!isVirtualScroll || typeof window === 'undefined' || typeof window.ResizeObserver === 'undefined') {
      resizeObserverRef.current?.disconnect();
      resizeObserverRef.current = null;
      observedElementRef.current = null;
      return;
    }

    const el = container?.current;
    if (!el || !(el instanceof Element)) {
      resizeObserverRef.current?.disconnect();
      resizeObserverRef.current = null;
      observedElementRef.current = null;
      return;
    }

    if (observedElementRef.current === el && resizeObserverRef.current) return;

    resizeObserverRef.current?.disconnect();
    // 延后到下一帧，避免在回调内同步挂载新行，触发 ResizeObserver loop 报错
    const observer = new ResizeObserver(() => {
      requestAnimationFrame(syncContainerHeight);
    });
    observer.observe(el);
    mountedRowRefs.current.forEach((_, rowEl) => observer.observe(rowEl));
    resizeObserverRef.current = observer;
    observedElementRef.current = el;
  });

  useEffect(
    () => () => {
      resizeObserverRef.current?.disconnect();
      resizeObserverRef.current = null;
      observedElementRef.current = null;
      mountedRowRefs.current.clear();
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
