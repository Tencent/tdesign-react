import React from 'react';
import dayjs from 'dayjs';
import { BrowseIcon, LockOnIcon } from 'tdesign-icons-react';
import { fireEvent, mockResizeObserver, render, vi, waitFor } from '@tdesign/internal-tests';

import DatePicker from '..';

import type { DisableDate } from '../type';

const disableTime = (time: Date) => {
  if (dayjs(time).format('YYYY-MM-DD') === dayjs('2024-11-26').format('YYYY-MM-DD')) {
    return {
      hour: [0, 1, 2, 3, 4, 5, 6],
    };
  }
  return {};
};

describe('DatePicker', () => {
  beforeEach(() => {
    const mockDate = new Date(2022, 7, 27);
    vi.setSystemTime(mockDate);
    mockResizeObserver();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('props', () => {
    it('clearable', async () => {
      const { container } = render(<DatePicker defaultValue={'2022-09-14'} clearable={true} />);
      // 模拟鼠标进入
      fireEvent.mouseEnter(container.querySelector('input'));
      const clearElement = await waitFor(() => document.querySelector('.t-input__suffix-clear'));
      expect(clearElement).not.toBeNull();
      fireEvent.click(clearElement);
    });

    it('disabled', () => {
      const { container } = render(<DatePicker disabled />);
      const inputElement = container.querySelector('.t-input__inner');
      expect((inputElement as HTMLInputElement).disabled).toBe(true);
    });

    it('enableTimePicker', async () => {
      const { container } = render(<DatePicker enableTimePicker={true} />);
      fireEvent.mouseDown(container.querySelector('input'));
      const panelElement = await waitFor(() => document.querySelector('.t-date-picker__panel-time'));
      expect(panelElement).toBeInTheDocument();
    });

    it('firstDayOfWeek[number]', async () => {
      const { container } = render(<DatePicker firstDayOfWeek={3} />);
      fireEvent.mouseDown(container.querySelector('input'));
      const weekElement = await waitFor(() => document.querySelector('.t-date-picker__table table thead tr th'));
      expect(weekElement).toHaveTextContent('三');
    });

    it('inputProps.value[string]', async () => {
      const { container } = render(<DatePicker inputProps={{ value: 'test-inputProps' }} />);
      const inputWrapElement = container.querySelector('.t-input__inner');
      expect((inputWrapElement as HTMLInputElement).value).toEqual('test-inputProps');
    });

    it('placeholder[undefined]', () => {
      const wrapper = render(<DatePicker placeholder={undefined} />);
      expect(wrapper.container.querySelector('input')?.placeholder).toEqual('请选择日期');
    });

    it('popupProps.showArrow', async () => {
      const { container } = render(<DatePicker popupProps={{ showArrow: true }} />);
      fireEvent.mouseDown(container.querySelector('input'));
      const popupArrow = await waitFor(() => document.querySelector('.t-popup__arrow'));
      expect(popupArrow).toBeInTheDocument();
    });

    it('presets[PresetDate]', async () => {
      const presets = {
        昨天: dayjs().subtract(1, 'day').format('YYYY-MM-DD'),
      };
      const { container } = render(<DatePicker presets={presets} />);
      fireEvent.mouseDown(container.querySelector('input'));
      const table = await waitFor(() => document.querySelector('table'));
      fireEvent.mouseEnter(table);
      const pickerPresets = await waitFor(() => document.querySelector('.t-date-picker__presets'));
      expect(pickerPresets).toHaveTextContent('昨天');
    });

    it('status[warning]', async () => {
      const { container } = render(<DatePicker status={'warning'} />);
      const tInput = container.querySelector('.t-input');
      expect(tInput.classList.contains('t-is-warning')).toBeTruthy();
    });

    it('timePickerProps.value[string]', async () => {
      const { container } = render(<DatePicker enableTimePicker={true} timePickerProps={{ value: '13:01:01' }} />);
      fireEvent.mouseDown(container.querySelector('input'));
      const panelElement = await waitFor(() => document.querySelector('.t-date-picker__panel-time .t-is-current'));
      expect(panelElement).toHaveTextContent('13');
    });

    it('tips[string]', async () => {
      const tips = 'test-tips';
      const { queryByText } = render(<DatePicker tips={tips} />);
      expect(queryByText(tips)).toBeInTheDocument();
    });

    it('disableTime[function]', async () => {
      const { container } = render(
        <DatePicker value="2024-11-26 07:00:00" enableTimePicker disableTime={disableTime} />,
      );

      fireEvent.mouseDown(container.querySelector('input'));

      await waitFor(() => {
        expect(document.querySelector('.t-date-picker__cell--active')?.firstChild?.firstChild).toHaveTextContent('26');
        expect(document.querySelectorAll('.t-time-picker__panel-body-scroll')[0].children).toHaveLength(17);
      });
    });

    it('prefixIcon[TNode] and suffixIcon[TNode]', async () => {
      const { container } = render(<DatePicker prefixIcon={<BrowseIcon />} suffixIcon={<LockOnIcon />} />);
      const iconBrowse = container.querySelector('.t-icon-browse');
      const lockOn = container.querySelector('.t-icon-lock-on');

      expect(iconBrowse).toBeInTheDocument();
      expect(lockOn).toBeInTheDocument();
    });

    it('label[string]', async () => {
      const label = 'test-label';
      const { container } = render(<DatePicker label={label} />);
      const prefix = container.querySelector('.t-input__prefix');
      expect(prefix).toBeTruthy();
      expect(prefix).toHaveTextContent(label);
    });

    it('value[string] and defaultValue[string]', () => {
      const { container: uncontrolled } = render(<DatePicker defaultValue="2022-09-14" format="YYYY-MM-DD" />);
      expect(uncontrolled.querySelector('input')).toHaveValue('2022-09-14');

      const { container: controlled } = render(<DatePicker value="2022-09-14" />);
      expect(controlled.querySelector('input')).toHaveValue('2022-09-14');
    });

    it.each<[type: string, scenario: string, rule: DisableDate, disabled: string, enabled: string]>([
      ['function', 'future dates', (date) => dayjs().isBefore(date), '28', '26'],
      ['function', 'Saturdays', (date) => dayjs(date).day() === 6, '13', '14'],
      ['object', 'before and after', { before: '2022-08-12', after: '2022-08-16' }, '17', '14'],
      ['object', 'from and to', { from: '2022-08-12', to: '2022-08-16' }, '14', '17'],
      ['array<string>', 'specific dates', ['2022-08-14', '2022-08-16'], '14', '15'],
    ])('disableDate[%s] - %s', async (_, __, disableDate, disabled, enabled) => {
      const { container, findByRole } = render(<DatePicker disableDate={disableDate} />);
      fireEvent.mouseDown(container.querySelector('input'));

      expect(await findByRole('cell', { name: disabled })).toHaveClass('t-date-picker__cell--disabled');
      expect(await findByRole('cell', { name: enabled })).not.toHaveClass('t-date-picker__cell--disabled');
    });

    describe('mode', () => {
      it('mode[week]', async () => {
        const { container: container1 } = render(<DatePicker mode={'week'} value={'2022-37th'} />);
        fireEvent.mouseDown(container1.querySelector('input'));
        const weekEle = await waitFor(() => document.querySelector('.t-date-picker__panel-week'));
        expect(weekEle).not.toBeNull();
      });

      it('mode[month]', async () => {
        const { container } = render(<DatePicker mode={'month'} />);
        fireEvent.mouseDown(container.querySelector('input'));
        const pickerTable = await waitFor(() => document.querySelector('tbody'));
        expect(pickerTable.firstChild.firstChild.firstChild).toHaveTextContent('1 月');
      });

      it('mode[quarter]', async () => {
        const { container } = render(<DatePicker mode={'quarter'} />);
        fireEvent.mouseDown(container.querySelector('input'));
        const pickerTable = await waitFor(() => document.querySelector('.t-date-picker__table'));
        expect(pickerTable).toHaveTextContent('一季度');
      });

      it('mode[year]', async () => {
        const { container } = render(<DatePicker mode={'year'} />);
        fireEvent.mouseDown(container.querySelector('input'));
        const weekEle = await waitFor(() => document.querySelector('.t-date-picker__panel-year'));
        expect(weekEle).not.toBeNull();
      });
    });
  });

  describe('events', () => {
    it('onBlur and onFocus', async () => {
      const blurFn = vi.fn();
      const focusFn = vi.fn();

      const { container } = render(<DatePicker allowInput onBlur={blurFn} onFocus={focusFn} />);
      const InputDom = container.querySelector('.t-input__inner');
      fireEvent.focus(InputDom);
      expect(focusFn).toHaveBeenCalledTimes(1);
      fireEvent.blur(InputDom);
      expect(blurFn).toHaveBeenCalledTimes(1);
    });

    it('onChange and onPick', async () => {
      const changeFn = vi.fn();
      const pickFn = vi.fn();
      const { container } = render(<DatePicker format={'YYYY-MM-DD'} onChange={changeFn} onPick={pickFn} />);
      fireEvent.mouseDown(container.querySelector('input'));

      const firstDay = await waitFor(() => document.querySelector('.t-date-picker__cell--first-day-of-month'));
      fireEvent.click(firstDay);
      expect(changeFn).toHaveBeenCalledTimes(1);
      expect(pickFn).toHaveBeenCalledTimes(1);
    });

    it('onYearChange', async () => {
      const yearChangeFn = vi.fn();
      const { container } = render(<DatePicker format={'YYYY-MM-DD'} onYearChange={yearChangeFn} />);
      fireEvent.mouseDown(container.querySelector('input'));

      const yearInput = await waitFor(() =>
        document.querySelector('.t-popup .t-date-picker__header-controller-year .t-input'),
      );
      fireEvent.click(yearInput);

      const yearOptionNode = await waitFor(() =>
        document.querySelector('.t-popup .t-select-option span[title="2021"]'),
      );

      fireEvent.click(yearOptionNode);
      expect(yearChangeFn).toHaveBeenCalledTimes(1);
    });

    it('onMonthChange', async () => {
      const monthChangeFn = vi.fn();
      const { container } = render(<DatePicker format={'YYYY-MM-DD'} onMonthChange={monthChangeFn} />);
      fireEvent.mouseDown(container.querySelector('input'));

      // 先模拟点击某个过去的年份，保证不会在以后因为处于当前的年份和月份，导致 onMonthChange 事件不触发
      const yearInput = await waitFor(() =>
        document.querySelector('.t-popup .t-date-picker__header-controller-year .t-input'),
      );
      fireEvent.click(yearInput);
      const yearOptionNode = await waitFor(() =>
        document.querySelector('.t-popup .t-select-option span[title="2021"]'),
      );
      fireEvent.click(yearOptionNode);

      const monthInput = await waitFor(() =>
        document.querySelector('.t-popup .t-date-picker__header-controller-month .t-input'),
      );
      fireEvent.click(monthInput);

      const monthOptionNode = await waitFor(() =>
        document.querySelector('.t-popup .t-select-option span[title="1 月"]'),
      );

      fireEvent.click(monthOptionNode);
      expect(monthChangeFn).toHaveBeenCalledTimes(1);
    });
  });

  describe('scenarios', () => {
    it('pagination and calendar selection update the input value', async () => {
      const { container, getByText } = render(<DatePicker />);
      const inputEle = container.querySelector('.t-input__inner') as HTMLInputElement;
      fireEvent.mouseDown(inputEle);

      const jumperPrev = await waitFor(() => document.querySelector('.t-pagination-mini__prev'));
      fireEvent.click(jumperPrev);
      const cellBtn = getByText('25');
      fireEvent.click(cellBtn);
      expect(inputEle.value).toEqual('2022-07-25');
    });

    it('enableTimePicker commits a time selection through confirmation', async () => {
      const { container, getByText } = render(<DatePicker enableTimePicker />);
      fireEvent.mouseDown(container.querySelector('input'));

      const timePickerItem = await waitFor(() => document.querySelector('.t-time-picker__panel-body-scroll-item'));
      fireEvent.click(timePickerItem);
      const confirmBtn = getByText('确定');
      fireEvent.click(confirmBtn);
    });

    it('format preserves manually entered value', async () => {
      const defaultValue = '2022-09-14 20:08:08';
      const { container } = render(
        <DatePicker format={'YYYY-MM-DD HH:mm:ss'} defaultValue={defaultValue} clearable={true} enableTimePicker />,
      );
      const inputEle = container.querySelector('.t-input__inner');
      fireEvent.change(inputEle, { target: { value: '2022-09-16 20:08:08' } });
      expect((inputEle as HTMLInputElement).value).toEqual('2022-09-16 20:08:08');
    });

    it('presets update value after selection', async () => {
      const { container, getByText } = render(<DatePicker presets={{ 圣诞节: dayjs('2023-12-25').toDate() }} />);
      const inputEle = container.querySelector('.t-date-picker .t-input__inner');
      fireEvent.mouseDown(inputEle);

      const christmasBtn = await waitFor(() => getByText('圣诞节'));
      fireEvent.click(christmasBtn);
      expect((inputEle as HTMLInputElement).value).toEqual('2023-12-25');
    });

    describe('defaultValue', () => {
      it('defaultValue stays synchronized with month and year panel controls', async () => {
        const { container } = render(<DatePicker defaultValue={'2022-09-14'} />);
        fireEvent.mouseDown(container.querySelector('input'));

        const panelEle = await waitFor(() => document.querySelector('.t-date-picker__panel-date'));

        const monthPanel = panelEle.querySelector('.t-date-picker__header-controller-month .t-input');
        fireEvent.click(monthPanel);
        const monthPopup = await waitFor(() => document.querySelector('.t-select__list'));
        fireEvent.click(monthPopup.firstChild);

        const monthInput = await waitFor(() =>
          document.querySelector('.t-date-picker__header-controller-month .t-input__inner'),
        );
        expect((monthInput as HTMLInputElement).value).toEqual('1 月');

        const yearPanel = panelEle.querySelector('.t-date-picker__header-controller-year .t-input');
        fireEvent.click(yearPanel);

        const yearPopup = await waitFor(() =>
          document.querySelector('.t-date-picker__header-controller-year .t-select__list .t-is-selected'),
        );
        fireEvent.click(yearPopup.nextElementSibling);
        const yearInput = await waitFor(() =>
          document.querySelector('.t-date-picker__header-controller-year .t-input__inner'),
        );
        expect((yearInput as HTMLInputElement).value).toEqual('2023');
      });

      it('defaultValue supports scrolling the year panel control', async () => {
        const { container } = render(<DatePicker defaultValue={'2022-09-14'} />);
        fireEvent.mouseDown(container.querySelector('input'));

        const panelEle = await waitFor(() => document.querySelector('.t-date-picker__panel-date'));
        const yearPanel = panelEle.querySelector('.t-date-picker__header-controller-year .t-input');
        fireEvent.click(yearPanel);
        const popupContent = panelEle.querySelector('.t-date-picker__header-controller-year-popup .t-popup__content');
        fireEvent.scroll(popupContent, {
          target: { scrollY: 100, scrollTop: 0 },
        });
      });
    });

    describe('calendar input', () => {
      it('input value previews hovered calendar cells before selection', async () => {
        const { container, getByText } = render(<DatePicker />);
        const inputEle = container.querySelector('.t-input__inner') as HTMLInputElement;
        fireEvent.mouseDown(inputEle);

        const cellBtn = getByText('25');
        fireEvent.mouseEnter(cellBtn);
        expect(inputEle.value).toEqual('2022-08-25');
        fireEvent.mouseLeave(cellBtn);
        expect(inputEle.value).not.toEqual('2022-08-25');
      });

      it('input value commits the selected calendar cell', async () => {
        const { container, getByText } = render(<DatePicker />);
        const inputEle = container.querySelector('.t-input__inner') as HTMLInputElement;
        fireEvent.mouseDown(inputEle);

        const cellBtn = getByText('25');
        fireEvent.click(cellBtn);
        expect(inputEle.value).toEqual('2022-08-25');
      });
    });
  });
});
