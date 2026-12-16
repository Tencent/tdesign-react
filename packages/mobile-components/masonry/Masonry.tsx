import React, { Children, Fragment, isValidElement, useEffect, useMemo, useRef } from 'react';
import classNames from 'classnames';
import { isEqual } from 'lodash-es';
import { computeMasonryLayout, needMeasure } from '@tdesign/common-js/masonry/utils';

import parseTNode from '../_util/parseTNode';
import { usePrefixClass } from '../hooks/useClass';
import useDefaultProps from '../hooks/useDefaultProps';
import useLatest from '../hooks/useLatest';
import { masonryDefaultProps } from './defaultProps';
import useContainerObserver from './hooks/useContainerObserver';
import useItemSizes from './hooks/useItemSizes';

import type { MasonryKey, MasonryRect, MasonrySizeItem } from '@tdesign/common-js/masonry/utils';
import type { StyledProps } from '../common';
import type { MasonryItemLayout, TdMasonryProps } from './type';

export interface MasonryProps extends TdMasonryProps, StyledProps {}

interface NormalizedItem extends MasonrySizeItem {
  node: React.ReactNode;
}

interface ChildEntry {
  key: MasonryKey;
  element: React.ReactElement;
}

const toPositiveNumber = (value: unknown): number | undefined => {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : undefined;
};

/**
 * 展开 children 中的 Fragment（含嵌套），每个非 Fragment 元素为一项。
 * 优先使用元素自身的 key；未设置 key 时以所在层级的路径作为兜底 key。
 */
const flattenChildren = (nodes: React.ReactNode, path = ''): ChildEntry[] => {
  const result: ChildEntry[] = [];
  Children.forEach(nodes, (child, index) => {
    if (!isValidElement(child)) return;
    const fallbackKey: MasonryKey = path ? `${path}.${index}` : index;
    if (child.type === Fragment) {
      const fragmentChildren = (child.props as { children?: React.ReactNode }).children;
      result.push(...flattenChildren(fragmentChildren, String(child.key ?? fallbackKey)));
      return;
    }
    result.push({ key: child.key ?? fallbackKey, element: child });
  });
  return result;
};

const Masonry: React.FC<MasonryProps> = (originProps) => {
  const props = useDefaultProps<MasonryProps>(originProps, masonryDefaultProps);
  const { className, style, column, children, gap, items, renderItem, strategy, type, onLayoutChange } = props;
  const masonryClass = usePrefixClass('masonry');
  const containerRef = useRef<HTMLDivElement>(null);
  const isRowLayout = type === 'fixed-height';

  const {
    column: resolvedColumn,
    gap: resolvedGap,
    containerWidth,
  } = useContainerObserver(
    containerRef,
    column,
    gap,
    masonryDefaultProps.column as number,
    masonryDefaultProps.gap as number,
  );

  const normalizedItems = useMemo<NormalizedItem[]>(() => {
    if (children) {
      return flattenChildren(parseTNode(children)).map(({ key, element }) => {
        const { width, height } = (element.props || {}) as {
          width?: unknown;
          height?: unknown;
        };
        return {
          key,
          width: toPositiveNumber(width),
          height: toPositiveNumber(height),
          node: element,
        };
      });
    }
    if (!items?.length || !renderItem) {
      return [];
    }
    return items.map((item, index) => ({
      key: item.key,
      width: toPositiveNumber(item.width),
      height: toPositiveNumber(item.height),
      node: renderItem(item, index) as React.ReactNode,
    }));
  }, [children, items, renderItem]);

  const { sizes, getItemRef } = useItemSizes(normalizedItems.map((item) => item.key));

  const layout = useMemo(
    () =>
      computeMasonryLayout(
        normalizedItems.map(({ key, width, height }) => ({
          key,
          width,
          height,
          measuredWidth: sizes.get(key)?.width,
          measuredHeight: sizes.get(key)?.height,
        })),
        {
          type,
          strategy,
          containerWidth,
          column: resolvedColumn,
          gap: resolvedGap,
        },
      ),
    [normalizedItems, sizes, type, strategy, containerWidth, resolvedColumn, resolvedGap],
  );

  // 容器宽度已知且所有项尺寸已确定且结果变化时才触发 onLayoutChange
  const onLayoutChangeRef = useLatest(onLayoutChange);
  const lastLayoutRef = useRef<MasonryItemLayout[] | null>(null);

  useEffect(() => {
    if (!containerWidth || layout.pending) {
      return;
    }
    if (isEqual(layout.items, lastLayoutRef.current)) {
      return;
    }
    lastLayoutRef.current = layout.items;
    onLayoutChangeRef.current?.(layout.items);
  }, [layout, containerWidth, onLayoutChangeRef]);

  const getItemStyle = (item: NormalizedItem, rect: MasonryRect, measure: boolean): React.CSSProperties => {
    const visible = containerWidth > 0 && (!measure || sizes.has(item.key));
    const baseStyle: React.CSSProperties = {
      position: 'absolute',
      top: 0,
      left: 0,
      transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
      visibility: visible ? undefined : 'hidden',
    };
    // 行布局：高度固定，宽度由内容决定并测量，最大不超过容器宽度
    if (isRowLayout) {
      return {
        ...baseStyle,
        height: item.height,
        maxWidth: containerWidth || undefined,
      };
    }
    // 列布局：宽度为单列宽，需要测量的项高度由内容决定
    return {
      ...baseStyle,
      width: rect.width,
      height: measure ? undefined : rect.height,
    };
  };

  const renderMasonryBody = () =>
    normalizedItems.map((item, index) => {
      const rect = layout.items[index];
      const measure = needMeasure(type, item);
      return (
        <div
          key={item.key}
          ref={measure ? getItemRef(item.key) : undefined}
          className={`${masonryClass}__item`}
          style={getItemStyle(item, rect, measure)}
        >
          {item.node}
        </div>
      );
    });

  return (
    <div
      ref={containerRef}
      className={classNames(masonryClass, className)}
      style={{ position: 'relative', height: layout.height, ...style }}
    >
      {renderMasonryBody()}
    </div>
  );
};

Masonry.displayName = 'Masonry';

export default Masonry;
