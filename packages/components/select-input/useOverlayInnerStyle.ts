import { useMemo, useRef } from 'react';
import { isFunction, isObject } from 'lodash-es';

import useControlled from '../hooks/useControlled';
import useInnerPopupVisible from '../hooks/useInnerPopupVisible';
import useIsFirstRender from '../hooks/useIsFirstRender';
import useLayoutEffect from '../hooks/useLayoutEffect';

import type * as React from 'react';
import type { PopupVisibleChangeContext, TdPopupProps } from '../popup';
import type { TdSelectInputProps } from './type';

export type overlayStyleProps = Pick<
  TdSelectInputProps,
  | 'popupProps'
  | 'autoWidth'
  | 'readonly'
  | 'readOnly'
  | 'onPopupVisibleChange'
  | 'disabled'
  | 'allowInput'
  | 'popupVisible'
  | 'defaultPopupVisible'
>;

// 单位：px
const MAX_POPUP_WIDTH = 1000;

export default function useOverlayInnerStyle(
  props: overlayStyleProps,
  extra?: {
    afterHidePopup?: (ctx: PopupVisibleChangeContext) => void;
  },
) {
  const { popupProps, autoWidth, disabled, onPopupVisibleChange, allowInput } = props;
  const readonly = props.readOnly || props.readonly;

  const [innerPopupVisible, setInnerPopupVisible] = useControlled(props, 'popupVisible', onPopupVisibleChange);

  const skipNextBlur = useRef(false);
  const isFirstRender = useIsFirstRender();

  const matchWidthFunc = (triggerElement: HTMLElement, popupElement: HTMLElement) => {
    if (!triggerElement || !popupElement?.firstElementChild) return;

    const content = popupElement.firstElementChild as HTMLElement;
    const prevWidth = content.style.width;
    const prevDisplay = popupElement.style.display;
    // 浮层关闭后会复用内容节点，测量自然宽度时要排除上一次写入的宽度
    content.style.width = '';
    // eslint-disable-next-line no-param-reassign
    popupElement.style.display = '';

    const triggerWidth = triggerElement.offsetWidth;
    const contentWidth = popupElement.scrollWidth;
    const scrollbarWidth = popupElement.offsetWidth - contentWidth;
    const width = contentWidth > triggerWidth ? contentWidth : triggerWidth - scrollbarWidth;

    content.style.width = prevWidth;
    // eslint-disable-next-line no-param-reassign
    popupElement.style.display = prevDisplay;
    let otherOverlayInnerStyle: React.CSSProperties = {};
    if (popupProps && typeof popupProps.overlayInnerStyle === 'object' && !popupProps.overlayInnerStyle.width) {
      otherOverlayInnerStyle = popupProps.overlayInnerStyle;
    }
    return {
      width: `${Math.min(width, MAX_POPUP_WIDTH)}px`,
      ...otherOverlayInnerStyle,
    };
  };

  const onInnerPopupVisibleChange = useInnerPopupVisible((visible: boolean, context: PopupVisibleChangeContext) => {
    skipNextBlur.current = false;
    if (readonly || (disabled && visible)) return;
    // 如果点击触发元素（输入框）且为可输入状态，则继续显示下拉框
    const newVisible = context.trigger === 'trigger-element-click' && allowInput ? true : visible;
    if (props.popupVisible !== newVisible) {
      setInnerPopupVisible(newVisible, context);
      if (!newVisible) {
        extra?.afterHidePopup?.(context);
        skipNextBlur.current = true;
      }
    }
  });

  useLayoutEffect(() => {
    if (isFirstRender || !disabled || !innerPopupVisible) return;
    onInnerPopupVisibleChange(false, {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]);

  const tOverlayInnerStyle = useMemo(() => {
    let result: TdPopupProps['overlayInnerStyle'] = {};
    const overlayInnerStyle = popupProps?.overlayInnerStyle || {};
    if (isFunction(overlayInnerStyle) || (isObject(overlayInnerStyle) && overlayInnerStyle.width)) {
      result = overlayInnerStyle;
    } else if (!autoWidth) {
      result = matchWidthFunc;
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoWidth, popupProps?.overlayInnerStyle]);

  return {
    tOverlayInnerStyle,
    innerPopupVisible,
    skipNextBlur,
    onInnerPopupVisibleChange,
  };
}
