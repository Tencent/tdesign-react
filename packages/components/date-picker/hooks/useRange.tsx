import React, { useEffect, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import { isArray, isObject } from 'lodash-es';
import { CalendarIcon as TdCalendarIcon } from 'tdesign-icons-react';
import { formatDate, getDefaultFormat, isValidDate, parseToDayjs } from '@tdesign/common-js/date-picker/format';

import useComposition from '../../hooks/useComposition';
import useConfig from '../../hooks/useConfig';
import useGlobalIcon from '../../hooks/useGlobalIcon';
import useInnerPopupVisible from '../../hooks/useInnerPopupVisible';
import useIsFirstRender from '../../hooks/useIsFirstRender';
import useLayoutEffect from '../../hooks/useLayoutEffect';
import { isRangeFullyDisabled } from '../utils';
import useRangeValue from './useRangeValue';

import type { TdPopupProps } from '../../popup/type';
import type { RangeInputProps, RangeInputRefInterface } from '../../range-input';
import type { DateValue, TdDateRangePickerProps } from '../type';

export const PARTIAL_MAP = { first: 'start', second: 'end' };

export default function useRange(props: TdDateRangePickerProps) {
  const { classPrefix, datePicker: globalDatePickerConfig } = useConfig();
  const { CalendarIcon } = useGlobalIcon({ CalendarIcon: TdCalendarIcon });
  const name = `${classPrefix}-date-range-picker`;

  const { compositionProps, isComposingKey } = useComposition();

  const isMountedRef = useRef(false);
  const inputRef = useRef<RangeInputRefInterface>(null);

  const isSwitchTimeMode = useMemo(
    () => isObject(props.enableTimePicker) && props.enableTimePicker.mode === 'switch',
    [props.enableTimePicker],
  );

  const {
    value,
    onChange,
    time,
    setTime,
    month,
    setMonth,
    year,
    setYear,
    cacheValue,
    setCacheValue,
    isFirstValueSelected,
    setIsFirstValueSelected,
  } = useRangeValue(props);

  const { format, timeFormat, valueType } = getDefaultFormat({
    mode: props.mode,
    format: props.format,
    valueType: props.valueType,
    enableTimePicker: props.enableTimePicker,
  });

  const [popupVisible, setPopupVisible] = useState(false);
  const isFirstRender = useIsFirstRender();
  const [isHoverCell, setIsHoverCell] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0); // 确定当前选中的输入框序号
  // 未真正选中前可能不断变更输入框的内容
  const [inputValue, setInputValue] = useState(() => formatDate(value, { format }));

  const handlePopupInvisible = () => {
    setPopupVisible(false);
    props.popupProps?.onVisibleChange?.(false, {});
  };

  useLayoutEffect(() => {
    if (isFirstRender || !isRangeFullyDisabled(props.disabled) || !popupVisible) return;
    handlePopupInvisible();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.disabled]);

  // input 设置
  const rangeInputProps: RangeInputProps = {
    ...props.rangeInputProps,
    // @ts-ignore
    ref: inputRef,
    borderless: props.borderless,
    size: props.size,
    separator: props.separator ?? globalDatePickerConfig.rangeSeparator,
    clearable: props.clearable,
    prefixIcon: props.prefixIcon,
    readOnly: !props.allowInput,
    placeholder: props.placeholder ?? globalDatePickerConfig.placeholder[props.mode],
    activeIndex: popupVisible ? activeIndex : undefined,
    suffixIcon: props.suffixIcon ?? <CalendarIcon />,
    label: props.label,
    className: classNames({
      [`${name}__input--placeholder`]: isHoverCell,
    }),
    onClick: ({ position }) => {
      const index = position === 'first' ? 0 : 1;
      if (isArray(props.disabled) && props.disabled[index]) return;
      setActiveIndex(index);
    },
    onClear: ({ e }) => {
      e.stopPropagation();
      handlePopupInvisible();
      onChange([], { dayjsValue: [], trigger: 'clear' });
      props.onClear?.({ e: e as React.MouseEvent<SVGSVGElement, MouseEvent> });
    },
    onBlur: (newVal: string[], { e, position }) => {
      props.onBlur?.({ value: newVal, partial: PARTIAL_MAP[position], e });
    },
    onFocus: (newVal: string[], { e, position }) => {
      props.onFocus?.({ value: newVal, partial: PARTIAL_MAP[position], e });
      const index = position === 'first' ? 0 : 1;
      if (isArray(props.disabled) && props.disabled[index]) return;
      setActiveIndex(index);
    },
    onChange: (newVal: string[], { e, position }) => {
      const index = position === 'first' ? 0 : 1;

      props.onInput?.({
        input: newVal[index],
        value,
        partial: PARTIAL_MAP[position],
        e: e as React.FormEvent<HTMLInputElement>,
      });
      setInputValue(newVal);

      // 跳过不符合格式化的输入框内容
      if (!isValidDate(newVal, format)) return;
      setCacheValue(newVal);
      const newYear = [];
      const newMonth = [];
      const newTime = [];
      newVal.forEach((v) => {
        newYear.push(parseToDayjs(v, format).year());
        newMonth.push(parseToDayjs(v, format).month());
        newTime.push(parseToDayjs(v, format).format(timeFormat));
      });
      setYear(newYear);
      setMonth(newMonth);
      setTime(newTime);
    },
    onEnter: (newVal: string[], { e }) => {
      if (isComposingKey(e.nativeEvent as KeyboardEvent)) return;
      if (!isValidDate(newVal, format) && !isValidDate(value, format)) return;

      handlePopupInvisible();
      if (isValidDate(newVal, format)) {
        onChange(
          formatDate(newVal, {
            format,
            targetFormat: valueType,
            autoSwap: true,
          }) as DateValue[],
          {
            dayjsValue: newVal.map((v) => parseToDayjs(v, format)),
            trigger: 'enter',
          },
        );
      } else if (isValidDate(value, format)) {
        setInputValue(formatDate(value, { format }));
      } else {
        setInputValue([]);
      }
    },
  };

  const handleInnerVisibleChange = useInnerPopupVisible((visible, context) => {
    if (isRangeFullyDisabled(props.disabled) && visible) return;
    // 这里劫持了进一步向 popup 传递的 onVisibleChange 事件，为了保证可以在 Datepicker 中使用 popupProps.onVisibleChange，故此处理
    props.popupProps?.onVisibleChange?.(visible, context);
    // 输入框点击不关闭面板
    if (context.trigger === 'trigger-element-mousedown') {
      const indexMap = { 0: 'first', 1: 'second' };
      inputRef.current.focus({ position: indexMap[activeIndex] });
      return setPopupVisible(true);
    }
    setPopupVisible(visible);
  });

  // popup 设置
  const popupProps = {
    expandAnimation: true,
    ...props.popupProps,
    trigger: 'mousedown' as TdPopupProps['trigger'],
    overlayInnerStyle: props.popupProps?.overlayInnerStyle ?? { width: 'auto' },
    overlayClassName: classNames(props.popupProps?.overlayClassName, `${name}__panel-container`),
    onVisibleChange: handleInnerVisibleChange,
  };

  // 输入框响应 value 变化
  useEffect(() => {
    if (!value) {
      setInputValue([]);
      return;
    }
    if (!isValidDate(value, format)) return;

    setInputValue(formatDate(value, { format }));
    // eslint-disable-next-line
  }, [value]);

  // activeIndex 变化自动 focus 对应输入框
  useEffect(() => {
    if (!popupVisible) return;
    if (!isMountedRef.current) {
      isMountedRef.current = true;
      return;
    }
    const indexMap = { 0: 'first', 1: 'second' };
    inputRef.current.focus({ position: indexMap[activeIndex] });
    // eslint-disable-next-line
  }, [activeIndex]);

  return {
    year,
    month,
    value,
    time,
    inputValue,
    popupVisible,
    rangeInputProps,
    compositionProps,
    popupProps,
    isHoverCell,
    onChange,
    setYear,
    setMonth,
    setTime,
    setIsHoverCell,
    setInputValue,
    setPopupVisible,
    activeIndex,
    setActiveIndex,
    isFirstValueSelected,
    setIsFirstValueSelected,
    cacheValue,
    setCacheValue,
    isSwitchTimeMode,
  };
}
