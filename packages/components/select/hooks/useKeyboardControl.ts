import { useEffect, useRef, useState } from 'react';

import { useInputComposition } from '../../hooks/useComposition';
import useConfig from '../../hooks/useConfig';
import { getCheckAllState, getKeyMapping, getSelectValueArr } from '../util/helper';

import type { SelectOption, SelectValue, SelectValueChangeTrigger, TdOptionProps, TdSelectProps } from '../type';

export type useKeyboardControlType = {
  max: number;
  multiple: boolean;
  keys: TdSelectProps['keys'];
  inputProps?: TdSelectProps['inputProps'];
  value: SelectValue<SelectOption>;
  valueType: TdSelectProps['valueType'];
  handleChange: (
    value: SelectValue,
    context: {
      e: React.KeyboardEvent<HTMLInputElement>;
      trigger: SelectValueChangeTrigger;
    },
  ) => void;
  innerPopupVisible: boolean;
  handlePopupVisibleChange: (visible: boolean, ctx: { e: React.KeyboardEvent<HTMLInputElement> }) => void;
  displayOptions: TdOptionProps[];
  onCheckAllChange: (checkAll: boolean, e?: React.KeyboardEvent<HTMLInputElement>) => void;
  selectInputRef: any;
  toggleIsScrolling: (isScrolling: boolean) => void;
  /** Whether keyboard navigation wraps around at the boundaries. Defaults to false. */
  circular?: boolean;
  /** Called when keyboard navigation reaches the first option. */
  onReachTop?: () => void;
  /** Called when keyboard navigation reaches the last option. */
  onReachBottom?: () => void;
};

export default function useKeyboardControl({
  max,
  multiple,
  keys,
  inputProps,
  value,
  valueType,
  handleChange,
  innerPopupVisible,
  handlePopupVisibleChange,
  displayOptions,
  onCheckAllChange,
  selectInputRef,
  toggleIsScrolling,
  circular = false,
  onReachTop,
  onReachBottom,
}: useKeyboardControlType) {
  const { classPrefix } = useConfig();
  const { onCompositionstart, onCompositionend, isComposingKey } = useInputComposition(inputProps);

  const isCheckAll = useRef(false);
  const [hoverIndex, changeHoverIndex] = useState(-1);

  const isObjectType = valueType === 'object';
  const { valueKey } = getKeyMapping(keys);

  // Track whether the user is actively navigating with keyboard
  const isKeyboardNavigating = useRef(false);
  const prevFirstOptionValueRef = useRef<unknown>(undefined);
  // Ref to handleKeyboardScroll so it can be called inside useEffect
  const handleKeyboardScrollRef = useRef<(targetIndex: number) => void>(null);

  useEffect(() => {
    if (!innerPopupVisible) {
      isKeyboardNavigating.current = false;
      prevFirstOptionValueRef.current = undefined;
      changeHoverIndex(-1);
      return;
    }

    const firstValue = displayOptions[0]?.value;

    if (isKeyboardNavigating.current) {
      // Options prepended at top:
      // first item changed → shift hoverIndex by the prepended count
      if (prevFirstOptionValueRef.current !== undefined && prevFirstOptionValueRef.current !== firstValue) {
        const prependedCount = displayOptions.findIndex((o) => o.value === prevFirstOptionValueRef.current);
        if (prependedCount > 0) {
          changeHoverIndex((prev) => prev + prependedCount);
          // Delay scroll until after React re-renders the hover class onto the DOM,
          // otherwise querySelector('.t-select-option__hover') returns null and scroll is skipped
          setTimeout(() => handleKeyboardScrollRef.current?.(hoverIndex + prependedCount), 0);
        }
      }
    } else if (!multiple) {
      // 单选时，hoverIndex 初始值为选中值的索引
      const index = displayOptions.findIndex((option) => option.value === value);
      changeHoverIndex(index >= 0 ? index : -1);
    } else {
      changeHoverIndex(-1);
    }

    prevFirstOptionValueRef.current = firstValue;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [innerPopupVisible, displayOptions]);

  useEffect(() => {
    isCheckAll.current = getCheckAllState(value, displayOptions, valueKey).checked;
  }, [value, displayOptions, valueKey]);

  const handleKeyboardScroll = (targetIndex: number) => {
    const popupContent = selectInputRef.current.getPopupContentElement();
    if (!popupContent) return;

    const optionSelector = `.${classPrefix}-select-option`;
    const allOptions: NodeListOf<HTMLDivElement> = popupContent.querySelectorAll(optionSelector);
    const targetNode = allOptions[targetIndex];
    if (!targetNode) return;

    // 避免与 updateScrollTop 冲突
    toggleIsScrolling(true);

    const { top: containerTop, bottom: containerBottom } = popupContent.getBoundingClientRect();
    const { top: optionTop, bottom: optionBottom } = targetNode.getBoundingClientRect();

    if (optionTop < containerTop) {
      // option 在可视区域上方，滚动使其出现在顶部
      popupContent.scrollTop -= containerTop - optionTop;
    } else if (optionBottom > containerBottom) {
      // option 在可视区域下方，滚动使其出现在底部
      popupContent.scrollTop += optionBottom - containerBottom;
    }
    // option 已在可视区域内，不滚动
  };
  handleKeyboardScrollRef.current = handleKeyboardScroll;

  const handleKeyDown = (_value: string, { e }: { e: React.KeyboardEvent<HTMLInputElement> }) => {
    if (isComposingKey(e)) return;

    const optionsListLength = displayOptions.length;

    const findEnabledIndex = (start: number, direction: -1 | 1) => {
      let index = start;
      for (let remaining = optionsListLength; remaining > 0; remaining -= 1) {
        if (index < 0 || index >= optionsListLength) {
          if (!circular) return hoverIndex;
          index = index < 0 ? optionsListLength - 1 : 0;
        }
        const option = displayOptions[index];
        if (option && !option.disabled) return index;
        index += direction;
      }
      return hoverIndex;
    };

    let newIndex = hoverIndex;

    switch (e.code) {
      case 'ArrowUp':
        e.preventDefault();
        isKeyboardNavigating.current = true;
        if (hoverIndex === -1) newIndex = 0;
        else if (hoverIndex === 0 || hoverIndex > optionsListLength - 1)
          newIndex = circular ? optionsListLength - 1 : 0;
        else newIndex -= 1;

        newIndex = findEnabledIndex(newIndex, -1);

        changeHoverIndex(newIndex);
        handleKeyboardScroll(newIndex);

        if (newIndex === 0) {
          onReachTop?.();
        }
        break;
      case 'ArrowDown':
        e.preventDefault();
        isKeyboardNavigating.current = true;
        if (hoverIndex === -1 || hoverIndex >= optionsListLength - 1) newIndex = circular ? 0 : optionsListLength - 1;
        else newIndex += 1;

        newIndex = findEnabledIndex(newIndex, 1);

        if (newIndex === optionsListLength - 1 && hoverIndex === optionsListLength - 1) {
          onReachBottom?.();
        }

        changeHoverIndex(newIndex);
        handleKeyboardScroll(newIndex);
        break;
      case 'Enter': {
        if (!innerPopupVisible) {
          handlePopupVisibleChange(true, { e });
          break;
        }

        const option = displayOptions[hoverIndex];
        if (!option || option.disabled) return;

        if (option.checkAll) {
          onCheckAllChange(!isCheckAll.current, e);
          return;
        }

        const optionValue = isObjectType ? option : option.value;

        if (!multiple) {
          handleChange(optionValue, {
            trigger: 'check',
            e,
          });
          handlePopupVisibleChange(false, { e });
          changeHoverIndex(-1);
          handleKeyboardScroll(0);
        } else {
          const isSelected = Array.isArray(value) && value.includes(optionValue);
          const values = getSelectValueArr(value, optionValue, isSelected, valueType, keys, option);

          if (max > 0 && values.length > max) return; // 如果已选达到最大值 则不处理

          handleChange(values, {
            trigger: !isSelected ? 'check' : 'uncheck',
            e,
          });
        }
        break;
      }
      case 'Escape':
        handlePopupVisibleChange(false, { e });
        changeHoverIndex(-1);
        handleKeyboardScroll(0);
    }
  };

  return {
    hoverIndex,
    isComposingKey,
    keyboardProps: {
      onCompositionstart,
      onCompositionend,
      onKeydown: handleKeyDown,
    },
  };
}
