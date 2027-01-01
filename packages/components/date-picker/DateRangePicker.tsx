import React, { forwardRef, useEffect, useState } from 'react';
import classNames from 'classnames';
import dayjs from 'dayjs';
import { isArray, isFunction } from 'lodash-es';
import {
  formatDate,
  formatTime,
  getDefaultFormat,
  initYearMonthTime,
  isValidDate,
  parseToDayjs,
} from '@tdesign/common-js/date-picker/format';
import { addMonth, extractTimeObj, getRangeBounds, subtractMonth } from '@tdesign/common-js/date-picker/utils';
import log from '@tdesign/common-js/log/index';

import useConfig from '../hooks/useConfig';
import useDefaultProps from '../hooks/useDefaultProps';
import useLatest from '../hooks/useLatest';
import useUpdateEffect from '../hooks/useUpdateEffect';
import { RangeInputPopup } from '../range-input';
import { dateRangePickerDefaultProps } from './defaultProps';
import useRange from './hooks/useRange';
import RangePanel from './panel/RangePanel';
import { dateCorrection, getEnabledRangeIndex, isSingleSideDisabled, triggerMap } from './utils';

import type { StyledProps } from '../common';
import type {
  DatePickerMonthChangeTrigger,
  DatePickerYearChangeTrigger,
  DateRangeValue,
  PickerDateRange,
  PresetDate,
  TdDateRangePickerProps,
} from './type';

export interface DateRangePickerProps extends TdDateRangePickerProps, StyledProps {}

const DateRangePicker = forwardRef<HTMLDivElement, DateRangePickerProps>((originalProps, ref) => {
  const { classPrefix, datePicker: globalDatePickerConfig } = useConfig();

  const props = useDefaultProps<DateRangePickerProps>(originalProps, dateRangePickerDefaultProps);

  const {
    className,
    style,
    disabled,
    mode,
    enableTimePicker,
    disableDate,
    firstDayOfWeek = globalDatePickerConfig.firstDayOfWeek,
    presets,
    timePickerProps,
    presetsPlacement,
    panelPreselection,
    cancelRangeSelectLimit,
    range,
    panelActiveDate,
    cell,
    onPick,
    disableTime,
    needConfirm,
  } = props;

  const {
    inputValue,
    popupVisible,
    rangeInputProps,
    compositionProps,
    popupProps,
    value,
    year,
    month,
    time,
    activeIndex,
    isHoverCell,
    setActiveIndex,
    onChange,
    setIsHoverCell,
    setInputValue,
    setPopupVisible,
    setTime,
    setYear,
    setMonth,
    isFirstValueSelected,
    setIsFirstValueSelected,
    cacheValue,
    setCacheValue,
    isSwitchTimeMode,
  } = useRange(props);

  const { format, timeFormat, valueType } = getDefaultFormat({
    mode,
    enableTimePicker,
    format: props.format,
    valueType: props.valueType,
  });

  // 记录面板是否选中过
  const [isSelected, setIsSelected] = useState(false);

  const handleSyncPanelValue = (value: DateRangeValue) => {
    // 同年同月时，确保右侧面板月份比左侧大 避免两侧面板月份一致
    const nextMonth = value.map((v: string) => parseToDayjs(v, format).month());
    let nextYear = value.map((v: string) => parseToDayjs(v, format).year());
    if (nextYear[0] === nextYear[1] && nextMonth[0] === nextMonth[1]) {
      nextMonth[0] === 11 ? (nextMonth[0] -= 1) : (nextMonth[1] += 1);
    }
    // 月份、季度选择时需要确保右侧面板年份始终比左侧大
    if (['month', 'quarter'].includes(props.mode) && nextYear[0] === nextYear[1]) {
      nextYear = [nextYear[0], nextYear[0] + 1];
    }
    setMonth(nextMonth);
    setYear(nextYear);
  };

  const handlePopupInvisible = () => {
    setPopupVisible(false);
    props.popupProps?.onVisibleChange?.(false, {});
  };

  const onTriggerNeedConfirm = useLatest(() => {
    if (needConfirm || !enableTimePicker || popupVisible) return;

    const nextValue = [...inputValue];
    const notValidIndex = nextValue.findIndex((v) => !v || !isValidDate(v, format));

    // Only proceed when both ends have valid values
    if (notValidIndex === -1 && nextValue.length === 2) {
      const currentValue = formatDate(value || [], { format });

      // Only trigger onChange when value actually changes
      if (currentValue[0] !== nextValue[0] || currentValue[1] !== nextValue[1]) {
        const formattedValue = formatDate(nextValue, {
          format,
          targetFormat: valueType,
          autoSwap: true,
        });
        onChange(formattedValue, {
          dayjsValue: nextValue.map((v) => parseToDayjs(v, format)),
          trigger: 'confirm',
        });
      }
    } else {
      // If there's invalid input, restore to original value
      setInputValue(formatDate(value || [], { format }));
    }
  });

  useEffect(() => {
    if (value === cacheValue) return;
    // 面板展开重置数据
    if (popupVisible) {
      if (isSingleSideDisabled(disabled)) {
        setActiveIndex(isArray(disabled) && disabled[0] ? 1 : 0);
      }
      setIsSelected(false);
      setCacheValue(formatDate(value || [], { format }));
      setTime(
        formatTime(
          value || [dayjs().format(timeFormat), dayjs().format(timeFormat)],
          format,
          timeFormat,
          props.defaultTime,
        ),
      );

      // 空数据重置为当前年月
      if (!value.length) {
        if ((range && isArray(range)) || panelActiveDate) {
          let startRange = range as PickerDateRange;
          let endRange = range as PickerDateRange;
          if (isArray(range)) {
            const [first, second] = range;
            if (isArray(first) || isFunction(first) || isArray(second) || isFunction(second)) {
              startRange = first as PickerDateRange;
              endRange = second as PickerDateRange;
            }
          }

          const startRangeBounds = getRangeBounds(startRange);
          const endRangeBounds = getRangeBounds(endRange);

          const startYearFromRange = startRangeBounds.min?.getFullYear() ?? startRangeBounds.max?.getFullYear();
          const startMonthFromRange = startRangeBounds.min?.getMonth() ?? startRangeBounds.max?.getMonth();

          const endYearFromRange = endRangeBounds.min?.getFullYear() ?? endRangeBounds.max?.getFullYear();
          const endMonthFromRange = endRangeBounds.min?.getMonth() ?? endRangeBounds.max?.getMonth();

          let startPanelActiveDate = panelActiveDate as any;
          let endPanelActiveDate = panelActiveDate as any;
          if (isArray(panelActiveDate)) {
            [startPanelActiveDate, endPanelActiveDate] = panelActiveDate;
          }

          const leftYear = (startPanelActiveDate?.year ?? startYearFromRange) as number;
          const leftMonth = startPanelActiveDate?.month ? Number(startPanelActiveDate?.month) - 1 : startMonthFromRange;
          const rightYear = (endPanelActiveDate?.year ?? endYearFromRange) as number;
          const rightMonth = endPanelActiveDate?.month ? Number(endPanelActiveDate?.month) - 1 : endMonthFromRange;

          // 获取默认值作为兜底
          const { year: defaultYear, month: defaultMonth } = initYearMonthTime({
            value,
            mode,
            format,
            enableTimePicker,
          });

          const nextYear = [leftYear ?? defaultYear[0], rightYear ?? defaultYear[1]];
          const nextMonth = [leftMonth ?? defaultMonth[0], rightMonth ?? defaultMonth[1]];

          // 修正：如果左右面板年月完全一致且未显式指定不同范围，则偏移面板
          if (nextYear[0] === nextYear[1] && nextMonth[0] === nextMonth[1] && !enableTimePicker) {
            if (startRange === endRange) {
              if (mode === 'year') nextYear[1] += 10;
              else if (mode === 'month' || mode === 'quarter') nextYear[1] += 1;
              else nextMonth[1] += 1;
            }
          }
          setYear(nextYear);
          setMonth(nextMonth);
        } else {
          const { year: defaultYear, month: defaultMonth } = initYearMonthTime({
            value,
            mode,
            format,
            enableTimePicker,
          });

          setYear(defaultYear);
          setMonth(defaultMonth);
        }
      } else if (value.length === 2 && (!enableTimePicker || isSwitchTimeMode)) {
        handleSyncPanelValue(value);
      } else {
        let nextYear = value.map((v: string) => parseToDayjs(v, format).year());
        if (nextYear.length === 1) nextYear = [nextYear[0], nextYear[0]];

        let nextMonth = value.map((v: string) => parseToDayjs(v, format).month());
        if (nextMonth.length === 1) nextMonth = [nextMonth[0], Math.min(nextMonth[0] + 1, 11)];

        setYear(nextYear);
        setMonth(nextMonth);
      }
    } else {
      setActiveIndex(0);
      setIsHoverCell(false);
      setIsFirstValueSelected(false);
      setInputValue(formatDate(value || [], { format }));
    }
    // eslint-disable-next-line
    }, [popupVisible]);

  // Listen to popupVisible changes, handle auto-confirm for needConfirm=false
  useUpdateEffect(() => {
    onTriggerNeedConfirm.current();
  }, [popupVisible]);

  // 日期 hover
  function onCellMouseEnter(date: Date) {
    setIsHoverCell(true);
    const nextValue = [...inputValue];
    nextValue[activeIndex] = formatDate(date, { format });
    setInputValue(nextValue);
  }

  // 日期 leave
  function onCellMouseLeave() {
    setIsHoverCell(false);
    setInputValue(cacheValue);
  }

  function getInvalidIndex(nextValue: string[]) {
    return nextValue.findIndex((v, index) => {
      if (!v) return !(isArray(disabled) && disabled[index]);
      return !isValidDate(v, format);
    });
  }

  // 日期点击
  function onCellClick(date: Date, { e }) {
    const nextActiveIndex = getEnabledRangeIndex(disabled, activeIndex);
    setActiveIndex(nextActiveIndex);

    onPick?.(date, { e, partial: nextActiveIndex ? 'end' : 'start' });

    setIsHoverCell(false);
    setIsSelected(true);

    const nextValue = [...inputValue];
    nextValue[nextActiveIndex] = formatDate(date, { format });
    setCacheValue(nextValue);
    setInputValue(nextValue);

    // 有时间选择器且非 switch mode，走 confirm 逻辑
    if (enableTimePicker && !isSwitchTimeMode) return;

    // 禁用侧允许为空，只校验仍可编辑的一端
    const notValidIndex = getInvalidIndex(nextValue);

    // 当两端都有有效值时更改 value
    if (notValidIndex === -1 && nextValue.length === 2) {
      // 二次修改时当其中一侧不符合上次区间规范时，清空另一侧数据
      if (
        !isFirstValueSelected &&
        nextValue[0] &&
        nextValue[1] &&
        parseToDayjs(nextValue[0], format).isAfter(parseToDayjs(nextValue[1], format))
      ) {
        nextValue[nextActiveIndex ? 0 : 1] = '';
        setCacheValue(nextValue);
        setInputValue(nextValue);
      } else {
        onChange(
          formatDate(nextValue, {
            format,
            targetFormat: valueType,
            autoSwap: true,
          }),
          {
            dayjsValue: nextValue.map((v) => parseToDayjs(v, format)),
            trigger: 'pick',
          },
        );
      }
    }

    // 只禁用一侧时，选中可编辑日期后直接关闭
    if (isSingleSideDisabled(disabled)) {
      handlePopupInvisible();
      return;
    }

    // 首次点击不关闭、确保两端都有有效值并且无时间选择器时点击后自动关闭
    if (!isFirstValueSelected || !nextActiveIndex || isSwitchTimeMode) {
      let nextIndex = notValidIndex;
      if (isSwitchTimeMode && nextActiveIndex === 1 && isFirstValueSelected) return;
      if (nextIndex === -1) nextIndex = nextActiveIndex ? 0 : 1;
      setActiveIndex(nextIndex);
      setIsFirstValueSelected(!!nextValue[0]);
    } else {
      handlePopupInvisible();
    }
  }

  // 头部快速切换
  function onJumperClick({ trigger, partial }) {
    const partialIndex = partial === 'start' ? 0 : 1;

    const monthCountMap = {
      date: 1,
      week: 1,
      month: 12,
      quarter: 12,
      year: 120,
    };
    const monthCount = monthCountMap[mode] || 0;
    const current = new Date(year[partialIndex], month[partialIndex]);

    let next = null;
    if (trigger === 'prev') {
      next = subtractMonth(current, monthCount);
    } else if (trigger === 'current') {
      next = new Date();
    } else if (trigger === 'next') {
      next = addMonth(current, monthCount);
    }

    let nextYear = [...year];
    nextYear[partialIndex] = next.getFullYear();
    let nextMonth = [...month];
    nextMonth[partialIndex] = next.getMonth();
    const onlyYearSelect = ['year', 'quarter', 'month'].includes(mode);

    const correctedDate = dateCorrection(partialIndex, nextYear, nextMonth, onlyYearSelect);
    nextYear = correctedDate.nextYear;
    nextMonth = correctedDate.nextMonth;

    setYear(nextYear);
    setMonth(nextMonth);

    const yearChanged = year[partialIndex] !== nextYear[partialIndex];
    const monthChanged = month[partialIndex] !== nextMonth[partialIndex];
    // 触发年份变化事件
    if (yearChanged) {
      props.onYearChange?.({
        partial,
        year: nextYear[partialIndex],
        date: value.map((v) => dayjs(v).toDate()),
        trigger: trigger === 'current' ? 'today' : (`year-${triggerMap[trigger]}` as DatePickerYearChangeTrigger),
      });
    }

    // 触发月份变化事件
    if (monthChanged) {
      props.onMonthChange?.({
        partial,
        month: nextMonth[partialIndex],
        date: value.map((v) => dayjs(v).toDate()),
        trigger: trigger === 'current' ? 'today' : (`month-${triggerMap[trigger]}` as DatePickerMonthChangeTrigger),
      });
    }
  }

  // time-picker 点击
  function onTimePickerChange(val: string, context?: { activeIndex: 0 | 1 }) {
    const { hours, minutes, seconds, milliseconds, meridiem } = extractTimeObj(val);
    const currentIndex = context.activeIndex ?? activeIndex;
    const nextInputValue = [...inputValue];
    const changedInputValue = inputValue[currentIndex];
    const currentDate = !dayjs(changedInputValue, format).isValid()
      ? dayjs().year(year[currentIndex]).month(month[currentIndex])
      : dayjs(changedInputValue, format);
    // am pm 12小时制转化 24小时制
    let nextHours = hours;
    if (/am/i.test(meridiem) && nextHours === 12) nextHours -= 12;
    if (/pm/i.test(meridiem) && nextHours < 12) nextHours += 12;

    const nextDate = currentDate.hour(nextHours).minute(minutes).second(seconds).millisecond(milliseconds).toDate();
    nextInputValue[currentIndex] = nextDate;

    const nextTime = [...time];
    nextTime[currentIndex] = val;
    setTime(nextTime);

    setIsSelected(true);
    setInputValue(formatDate(nextInputValue, { format }));
    setCacheValue(formatDate(nextInputValue, { format }));
  }

  // 确定
  function onConfirmClick({ e }) {
    const nextValue = [...inputValue];
    props?.onConfirm?.({
      e,
      date: nextValue,
      partial: activeIndex ? 'end' : 'start',
    });

    const notValidIndex = getInvalidIndex(nextValue);

    // 当两端都有有效值时更改 value
    if (notValidIndex === -1 && nextValue.length === 2) {
      // 二次修改时当其中一侧不符合上次区间规范时，清空另一侧数据
      if (
        !isFirstValueSelected &&
        nextValue[0] &&
        nextValue[1] &&
        parseToDayjs(nextValue[0], format).isAfter(parseToDayjs(nextValue[1], format))
      ) {
        nextValue[activeIndex ? 0 : 1] = '';
        setCacheValue(nextValue);
        setInputValue(nextValue);
      } else {
        onChange(
          formatDate(nextValue, {
            format,
            targetFormat: valueType,
            autoSwap: true,
          }),
          {
            dayjsValue: nextValue.map((v) => parseToDayjs(v, format)),
            trigger: 'confirm',
          },
        );
      }
    }

    if (isSwitchTimeMode && nextValue.every(Boolean)) handlePopupInvisible();

    if (isSingleSideDisabled(disabled)) {
      handlePopupInvisible();
      return;
    }

    // 首次点击不关闭、确保两端都有有效值并且无时间选择器时点击后自动关闭
    if (!isFirstValueSelected || !activeIndex) {
      let nextIndex = notValidIndex;
      if (nextIndex === -1) nextIndex = activeIndex ? 0 : 1;
      setActiveIndex(nextIndex);
      setIsFirstValueSelected(!!nextValue[0]);
    } else if (nextValue.length === 2) {
      handlePopupInvisible();
    }
  }

  // 预设
  function onPresetClick(
    preset: DateRangeValue | (() => DateRangeValue),
    context: { preset: PresetDate; e: React.MouseEvent<HTMLDivElement> },
  ) {
    let presetValue = preset;
    if (typeof preset === 'function') {
      presetValue = preset();
    }
    if (!Array.isArray(presetValue)) {
      log.error('DateRangePicker', `preset: ${preset} must be Array!`);
    } else {
      const formattedPreset = formatDate(presetValue, {
        format,
        targetFormat: valueType,
      });
      setInputValue(formattedPreset);
      setCacheValue(formattedPreset);
      setTime(formatTime(formattedPreset, format, timeFormat, props.defaultTime));

      setIsSelected(true);
      setIsFirstValueSelected(true);

      handleSyncPanelValue(formattedPreset);
      handlePopupInvisible();
      onChange(formattedPreset, {
        dayjsValue: formattedPreset.map((p) => parseToDayjs(p, format)),
        trigger: 'preset',
      });
      props.onPresetClick?.(context);
    }
  }

  function onYearChange(nextVal: number, { partial }) {
    let partialIndex = partial === 'start' ? 0 : 1;
    if (enableTimePicker) partialIndex = activeIndex;

    let nextYear = [...year];
    let nextMonth = [...month];
    nextYear[partialIndex] = nextVal;
    // 年/季度/月份场景下，头部只有年选择器
    const onlyYearSelect = ['year', 'quarter', 'month'].includes(mode);

    const correctedDate = dateCorrection(partialIndex, nextYear, nextMonth, onlyYearSelect);
    nextYear = correctedDate.nextYear;
    nextMonth = correctedDate.nextMonth;

    setYear(nextYear);
    !onlyYearSelect && setMonth(nextMonth);
    props.onYearChange?.({
      partial,
      year: nextYear[partialIndex],
      date: value.map((v) => dayjs(v).toDate()),
      trigger: 'year-select',
    });
  }

  function onMonthChange(nextVal: number, { partial }) {
    let partialIndex = partial === 'start' ? 0 : 1;
    const nextMonth = [...month];
    if (enableTimePicker) partialIndex = activeIndex;

    setMonth(() => {
      nextMonth[partialIndex] = nextVal;
      // 保证左侧时间不大于右侧
      if (year[0] === year[1]) {
        if (partialIndex === 0) {
          // 操作了左侧区间, 处理右侧区间小于或等于左侧区间的场景，交互上始终报错右侧比左侧大 1
          if (nextMonth[1] <= nextMonth[0]) {
            nextMonth[1] = nextMonth[0] + 1;
            if (nextMonth[1] === 12) {
              // 处理跨年的边界场景
              nextMonth[1] = 0;
              setYear((currentYear) => [currentYear[0], currentYear[1] + 1]);
            }
          }
        }
        if (partialIndex === 1) {
          // 操作了右侧区间, 处理右侧区间小于或等于左侧区间的场景，交互上始终报错左侧比右侧小 1
          nextMonth[0] = Math.min(nextMonth[0], nextMonth[1]);
          if (nextMonth[0] >= nextMonth[1]) {
            nextMonth[0] -= 1;
            if (nextMonth[0] === -1) {
              // 处理跨年的边界场景
              nextMonth[0] = 11;
              setYear((currentYear) => [currentYear[0] - 1, currentYear[1]]);
            }
          }
        }
      }

      return nextMonth;
    });

    props.onMonthChange?.({
      partial,
      month: nextMonth[partialIndex],
      date: value.map((v) => dayjs(v).toDate()),
      trigger: 'month-select',
    });
  }

  const panelProps = {
    hoverValue: isHoverCell ? inputValue : [],
    value: isSelected ? cacheValue : value,
    isFirstValueSelected,
    panelPreselection,
    year,
    month,
    range,
    mode,
    format,
    presets,
    time,
    disableDate,
    firstDayOfWeek,
    timePickerProps,
    enableTimePicker,
    presetsPlacement,
    activeIndex,
    popupVisible,
    cancelRangeSelectLimit,
    needConfirm,
    disabled,
    cell,
    onCellClick,
    onCellMouseEnter,
    onCellMouseLeave,
    onJumperClick,
    onConfirmClick,
    onPresetClick,
    onYearChange,
    onMonthChange,
    onTimePickerChange,
    disableTime,
    isSwitchTimeMode,
  };

  return (
    <div
      className={classNames(`${classPrefix}-date-range-picker`, className)}
      style={style}
      ref={ref}
      {...compositionProps}
    >
      <RangeInputPopup
        disabled={disabled}
        status={props.status}
        tips={props.tips}
        inputValue={inputValue}
        popupProps={popupProps}
        rangeInputProps={rangeInputProps}
        popupVisible={popupVisible}
        panel={<RangePanel {...panelProps} />}
      />
    </div>
  );
});

DateRangePicker.displayName = 'DateRangePicker';

export default DateRangePicker;
