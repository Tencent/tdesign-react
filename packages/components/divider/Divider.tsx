import React, { forwardRef, useCallback, useMemo, useRef } from 'react';
import classNames from 'classnames';
import { pxCompat } from '@tdesign/common-js/utils/helper';

import useConfig from '../hooks/useConfig';
import useDefaultProps from '../hooks/useDefaultProps';
import useLayoutEffect from '../hooks/useLayoutEffect';
import { dividerDefaultProps } from './defaultProps';

import type { StyledProps } from '../common';
import type { TdDividerProps } from './type';

const MARGIN_PROPERTY = /^margin(?:Top|Right|Bottom|Left|(?:Block|Inline)(?:Start|End)?)?$/;
const LOGICAL_MARGIN_PROPERTY = /^margin(?:Block|Inline)(?:Start|End)?$/;

/**
 * Divider 组件支持的属性。
 */
export interface DividerProps extends TdDividerProps, StyledProps {
  /**
   * 文本内容
   */
  children?: React.ReactNode;
}

/**
 * 分割线组件
 */
const Divider = forwardRef<HTMLDivElement, DividerProps>((props, ref) => {
  const { layout, dashed, align, className, style, children, content, size, ...restProps } = useDefaultProps(
    props,
    dividerDefaultProps,
  );

  const dividerRef = useRef<HTMLDivElement | null>(null);

  const setDividerRef = useCallback(
    (element: HTMLDivElement | null) => {
      dividerRef.current = element;
      if (typeof ref === 'function') {
        const cleanup: unknown = ref(element);
        if (typeof cleanup === 'function') {
          return () => {
            dividerRef.current = null;
            cleanup();
          };
        }
      } else if (ref) {
        (ref as React.MutableRefObject<HTMLDivElement | null>).current = element;
      }
    },
    [ref],
  );

  const { classPrefix } = useConfig();
  const childrenNode = content || children;
  const isHorizontal = layout !== 'vertical';

  const showText = isHorizontal && !!childrenNode;

  const dividerClassNames = classNames(`${classPrefix}-divider`, className, {
    [`${classPrefix}-divider--${layout}`]: layout,
    [`${classPrefix}-divider--dashed`]: !!dashed,
    [`${classPrefix}-divider--with-text`]: showText,
    [`${classPrefix}-divider--with-text-${align}`]: showText,
  });

  const dividerWrapperStyle = useMemo<React.CSSProperties>(() => {
    if (!size && size !== 0) return style;

    const spacing = pxCompat(size);
    const verticalMargin = isHorizontal ? spacing : 0;
    const horizontalMargin = isHorizontal ? 0 : spacing;
    if (
      !style ||
      Object.prototype.hasOwnProperty.call(style, 'margin') ||
      !Object.keys(style).some((property) => MARGIN_PROPERTY.test(property))
    ) {
      // 有 size 时先应用简写，再由调用方的单边边距覆盖
      return { margin: `${verticalMargin} ${horizontalMargin}`, ...style };
    }

    const spacingStyle = {
      marginTop: verticalMargin,
      marginRight: horizontalMargin,
      marginBottom: verticalMargin,
      marginLeft: horizontalMargin,
    };

    // 保留调用方的声明顺序，逻辑边距和物理边距可能作用于同一侧
    (Object.keys(spacingStyle) as (keyof typeof spacingStyle)[]).forEach((property) => {
      if (Object.prototype.hasOwnProperty.call(style, property)) delete spacingStyle[property];
    });
    return { ...spacingStyle, ...style };
  }, [isHorizontal, size, style]);

  useLayoutEffect(() => {
    const inlineStyle = dividerRef.current?.style;
    if (!inlineStyle || !style || !Object.keys(style).some((property) => LOGICAL_MARGIN_PROPERTY.test(property))) {
      return;
    }

    const declarations = Object.keys(dividerWrapperStyle)
      .filter((property) => MARGIN_PROPERTY.test(property) && Object.prototype.hasOwnProperty.call(style, property))
      .map((property) => {
        const value = dividerWrapperStyle[property as keyof React.CSSProperties];
        return {
          name: property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
          value: value == null || value === '' ? '' : pxCompat(value).trim(),
        };
      });

    // 重新按渲染时的声明顺序设置边距，避免新写入的物理边距覆盖逻辑边距。
    declarations.forEach(({ name }) => inlineStyle.removeProperty(name));
    declarations.forEach(({ name, value }) => inlineStyle.setProperty(name, value));
  }, [dividerWrapperStyle, style]);

  return (
    <div {...restProps} ref={setDividerRef} className={dividerClassNames} style={dividerWrapperStyle}>
      {showText ? <span className={`${classPrefix}-divider__inner-text`}>{childrenNode}</span> : null}
    </div>
  );
});

Divider.displayName = 'Divider';

export default Divider;
