import { useEffect, useRef, useState } from 'react';
import { resolveBreakpointValue } from '@tdesign/common-js/masonry/utils';

import type { RefObject } from 'react';
import type { BreakpointValue } from '@tdesign/common-js/masonry/utils';

export interface ContainerObserverResult {
  /** 根据容器宽度解析后的实际列数 */
  column: number;
  /** 根据容器宽度解析后的实际间距 */
  gap: number;
  /** 当前容器宽度 */
  containerWidth: number;
}

/**
 * 监听容器元素的尺寸变化，根据断点配置实时解析 column 和 gap。
 *
 * 内部使用 ResizeObserver 监听目标元素宽度，当容器宽度发生变化时
 * 自动从断点配置中解析出匹配的 column 和 gap 值。
 *
 * @param containerRef 容器元素 ref
 * @param column 列数配置，固定数值或断点对象
 * @param gap 间距配置，固定数值或断点对象
 * @param defaultColumn 列数默认值
 * @param defaultGap 间距默认值
 */
export default function useContainerObserver(
  containerRef: RefObject<HTMLElement | null>,
  column: BreakpointValue | undefined,
  gap: BreakpointValue | undefined,
  defaultColumn = 2,
  defaultGap = 0,
): ContainerObserverResult {
  const [result, setResult] = useState<ContainerObserverResult>({
    column: resolveBreakpointValue(0, column, defaultColumn),
    gap: resolveBreakpointValue(0, gap, defaultGap),
    containerWidth: 0,
  });

  // 用 ref 持有最新的 column/gap 配置，避免 ResizeObserver 回调中拿到旧闭包
  const columnRef = useRef(column);
  const gapRef = useRef(gap);
  columnRef.current = column;
  gapRef.current = gap;

  const defaultColumnRef = useRef(defaultColumn);
  const defaultGapRef = useRef(defaultGap);
  defaultColumnRef.current = defaultColumn;
  defaultGapRef.current = defaultGap;

  // 同步 ref.current 到 state，处理目标元素延迟挂载的场景
  const [target, setTarget] = useState<HTMLElement | null>(containerRef.current);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    setTarget(containerRef.current);
  });

  useEffect(() => {
    if (!target) return undefined;

    const updateValues = (width: number) => {
      const newColumn = resolveBreakpointValue(width, columnRef.current, defaultColumnRef.current);
      const newGap = resolveBreakpointValue(width, gapRef.current, defaultGapRef.current);

      setResult((prev) => {
        if (prev.column === newColumn && prev.gap === newGap && prev.containerWidth === width) {
          return prev;
        }
        return { column: newColumn, gap: newGap, containerWidth: width };
      });
    };

    // 初始化时立即计算一次
    updateValues(target.clientWidth);

    // 不支持 ResizeObserver 时降级为监听窗口尺寸变化
    if (typeof ResizeObserver === 'undefined') {
      if (typeof window === 'undefined') {
        return undefined;
      }
      const handleResize = () => updateValues(target.clientWidth);
      window.addEventListener('resize', handleResize);
      return () => {
        window.removeEventListener('resize', handleResize);
      };
    }

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        // 优先使用 borderBoxSize，兼容降级到 contentRect
        const width = entry.borderBoxSize?.[0] ? entry.borderBoxSize[0].inlineSize : entry.contentRect.width;
        updateValues(width);
      }
    });

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, [target]);

  // 当 column/gap 配置变化时（非断点触发），也需要重新计算
  useEffect(() => {
    if (!target) {
      return;
    }
    const width = target.clientWidth;
    const newColumn = resolveBreakpointValue(width, column, defaultColumn);
    const newGap = resolveBreakpointValue(width, gap, defaultGap);

    setResult((prev) => {
      if (prev.column === newColumn && prev.gap === newGap && prev.containerWidth === width) {
        return prev;
      }
      return { column: newColumn, gap: newGap, containerWidth: width };
    });
  }, [column, gap, defaultColumn, defaultGap, target]);

  return result;
}
