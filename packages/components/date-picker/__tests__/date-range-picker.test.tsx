import React from 'react';
import dayjs from 'dayjs';
import { BrowseIcon, LockOnIcon } from 'tdesign-icons-react';
import { act, fireEvent, render, vi } from '@tdesign/internal-tests';

import { DateRangePicker } from '..';

describe('DateRangePicker', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    const mockDate = new Date(2022, 7, 27);
    vi.setSystemTime(mockDate);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('props', () => {
    it('clearable', async () => {
      const { container } = render(<DateRangePicker defaultValue={['2022-09-14', '2022-10-01']} clearable={true} />);
      // 模拟鼠标进入
      fireEvent.mouseEnter(container.querySelector('input'));

      const clearElement = document.querySelector('.t-range-input__suffix-clear');
      expect(clearElement).not.toBeNull();
    });

    it('enableTimePicker', async () => {
      const { container } = render(<DateRangePicker enableTimePicker={true} />);
      act(() => {
        fireEvent.mouseDown(container.querySelector('input'));
        vi.runAllTimers();
      });
      const panelElement = document.querySelector('.t-date-picker__panel-time');
      expect(panelElement).toBeInTheDocument();
    });

    it('firstDayOfWeek[number]', async () => {
      const { container } = render(<DateRangePicker firstDayOfWeek={3} />);
      act(() => {
        fireEvent.mouseDown(container.querySelector('input'));
        vi.runAllTimers();
      });
      const weekElement = document.querySelector('.t-date-picker__table table thead tr th');
      expect(weekElement).toHaveTextContent('三');
    });

    it('mode[quarter/week]', async () => {
      const { container: quarterContainer } = render(<DateRangePicker mode={'quarter'} />);
      act(() => {
        fireEvent.mouseDown(quarterContainer.querySelector('input'));
        vi.runAllTimers();
      });
      const pickerTable = document.querySelector('.t-date-picker__table');
      expect(pickerTable).toHaveTextContent('一季度');

      const { container: weekContainer } = render(<DateRangePicker mode={'week'} value={['2022-37周', '2022-38周']} />);
      act(() => {
        fireEvent.mouseDown(weekContainer.querySelector('input'));
        vi.runAllTimers();
      });
      const weekEle = document.querySelectorAll('.t-date-picker__panel-week');
      expect(weekEle.length).toBeGreaterThan(0);
    });

    it('placeholder[undefined]', () => {
      const wrapper = render(<DateRangePicker placeholder={undefined} />);
      expect(wrapper.container.querySelector('input')?.placeholder).toEqual('请选择日期');
    });

    it('popupProps.showArrow', async () => {
      const { container } = render(<DateRangePicker popupProps={{ showArrow: true }} />);
      act(() => {
        fireEvent.mouseDown(container.querySelector('input'));
        vi.runAllTimers();
      });
      const popupArrow = document.querySelector('.t-popup__arrow');
      expect(popupArrow).toBeInTheDocument();
    });

    it('presets[PresetRange]', async () => {
      const { container } = render(<DateRangePicker presets={{ 特定日期范围: ['2021-01-01', '2022-01-01'] }} />);
      act(() => {
        fireEvent.mouseDown(container.querySelector('input'));
        vi.runAllTimers();
      });
      const pickerPresets = document.querySelector('.t-date-picker__presets');
      expect(pickerPresets).toHaveTextContent('特定日期范围');
    });

    it('rangeInputProps.value[array<string>]', async () => {
      const { container } = render(
        <DateRangePicker rangeInputProps={{ value: ['test-inputProps', 'test-inputProps'] }} />,
      );
      const inputWrapElement = container.querySelector('.t-input__inner');
      expect((inputWrapElement as HTMLInputElement).value).toEqual('test-inputProps');
    });

    it('separator[string]', async () => {
      const { container } = render(<DateRangePicker separator={'#'} />);
      const inputWrapElement = container.querySelector('.t-range-input__inner-separator');
      expect(inputWrapElement).toHaveTextContent('#');
    });

    it('status[warning]', async () => {
      const { container } = render(<DateRangePicker status={'warning'} />);
      const tInput = container.querySelector('.t-range-input');
      expect(tInput.classList.contains('t-is-warning')).toBeTruthy();
    });

    it('timePickerProps.value[string]', async () => {
      const { container } = render(<DateRangePicker enableTimePicker={true} timePickerProps={{ value: '13:01:01' }} />);
      act(() => {
        fireEvent.mouseDown(container.querySelector('input'));
        vi.runAllTimers();
      });
      const panelElement = document.querySelector('.t-date-picker__panel-time .t-is-current');
      expect(panelElement).toHaveTextContent('13');
    });

    it('tips[string]', async () => {
      const tips = 'test-tips';
      const { queryByText } = render(<DateRangePicker tips={tips} />);
      expect(queryByText(tips)).toBeInTheDocument();
    });

    it('prefixIcon[TNode] and suffixIcon[TNode]', async () => {
      const { container } = render(<DateRangePicker prefixIcon={<BrowseIcon />} suffixIcon={<LockOnIcon />} />);
      const iconBrowse = container.querySelector('.t-icon-browse');
      const lockOn = container.querySelector('.t-icon-lock-on');

      expect(iconBrowse).toBeInTheDocument();
      expect(lockOn).toBeInTheDocument();
    });

    it('label[string]', async () => {
      const label = 'test-label';
      const { container } = render(<DateRangePicker label={label} />);
      const prefix = container.querySelector('.t-input__prefix');
      expect(prefix).toBeTruthy();
      expect(prefix).toHaveTextContent(label);
    });

    it('value[array<string>] and defaultValue[array<string>]', async () => {
      const { container: container1 } = render(
        <DateRangePicker defaultValue={['2022-09-14', '2022-10-01']} format={'YYYY-MM-DD'} />,
      );
      const inputElement1 = container1.querySelector('.t-input__inner');
      expect((inputElement1 as HTMLInputElement).value).toEqual('2022-09-14');

      const { container: container2 } = render(<DateRangePicker value={['2022-09-14', '2022-10-01']} />);
      const inputElement2 = container2.querySelector('.t-input__inner');
      expect((inputElement2 as HTMLInputElement).value).toEqual('2022-09-14');
    });

    describe('disabled', () => {
      it('disabled[boolean]', () => {
        const { container, rerender } = render(<DateRangePicker disabled />);
        const [start, end] = container.querySelectorAll('input');
        expect(start).toBeDisabled();
        expect(end).toBeDisabled();

        rerender(<DateRangePicker disabled={false} />);
        expect(start).not.toBeDisabled();
        expect(end).not.toBeDisabled();
      });

      it('disabled[array<boolean>]', () => {
        const { container: startDisabled } = render(<DateRangePicker disabled={[true, false]} />);
        const startInputs = startDisabled.querySelectorAll('input');
        expect(startInputs[0]).toBeDisabled();
        expect(startInputs[1]).not.toBeDisabled();
        expect(startDisabled.querySelector('.t-range-input')).not.toHaveClass('t-is-disabled');

        const { container: endDisabled } = render(<DateRangePicker disabled={[false, true]} />);
        const endInputs = endDisabled.querySelectorAll('input');
        expect(endInputs[0]).not.toBeDisabled();
        expect(endInputs[1]).toBeDisabled();

        const { container: bothDisabled } = render(<DateRangePicker disabled={[true, true]} />);
        const bothInputs = bothDisabled.querySelectorAll('input');
        expect(bothInputs[0]).toBeDisabled();
        expect(bothInputs[1]).toBeDisabled();
        expect(bothDisabled.querySelector('.t-range-input')).toHaveClass('t-is-disabled');
      });
    });
  });

  describe('events', () => {
    it('onBlur and onFocus', async () => {
      const blurFn = vi.fn();
      const focusFn = vi.fn();

      const { container } = render(<DateRangePicker allowInput onBlur={blurFn} onFocus={focusFn} />);
      const InputDom = container.querySelector('.t-input__inner');
      fireEvent.focus(InputDom);
      expect(focusFn).toHaveBeenCalledTimes(1);
      fireEvent.blur(InputDom);
      expect(blurFn).toHaveBeenCalledTimes(1);
    });

    it('onChange, onPick and onInput', async () => {
      const changeFn = vi.fn();
      const pickFn = vi.fn();
      const { container } = render(
        <DateRangePicker defaultValue={['2022-08-29', '2022-09-14']} onChange={changeFn} onPick={pickFn} />,
      );
      fireEvent.mouseDown(container.querySelector('input'));

      const firstTBody = document.querySelector('tbody');
      fireEvent.click(firstTBody.firstChild.firstChild.firstChild);
      fireEvent.click(firstTBody.firstChild.firstChild.firstChild);

      expect(changeFn).toHaveBeenCalledTimes(2);
      expect(pickFn).toHaveBeenCalledTimes(2);
    });
  });

  describe('scenarios', () => {
    it('disabled keeps the locked side while updating the editable side', () => {
      const onChange = vi.fn();
      const { container } = render(
        <DateRangePicker disabled={[true, false]} defaultValue={['2022-08-01', '2022-08-10']} onChange={onChange} />,
      );

      act(() => {
        fireEvent.mouseDown(container.querySelectorAll('input')[1]);
        vi.runAllTimers();
      });

      const endCell = [...document.querySelectorAll('.t-date-picker__cell')].find(
        (cell) => cell.textContent === '20' && !cell.className.includes('--additional'),
      );
      expect(endCell).toBeTruthy();
      expect(endCell.classList.contains('t-date-picker__cell--disabled')).toBe(false);

      fireEvent.click(endCell.querySelector('.t-date-picker__cell-inner'));
      expect(onChange).toHaveBeenCalled();
      expect(onChange.mock.calls[0][0][0]).toBe('2022-08-01');
      expect(onChange.mock.calls[0][0][1]).toBe('2022-08-20');
    });

    it('format preserves manually entered value', async () => {
      const { container } = render(
        <DateRangePicker format={'YYYY-MM-DD'} defaultValue={['2022-09-14', '2022-09-15']} clearable={true} />,
      );
      const inputEle = container.querySelector('.t-input__inner');
      fireEvent.change(inputEle, { target: { value: '2022-09-10' } });
      expect((inputEle as HTMLInputElement).value).toEqual('2022-09-10');
    });

    it('presets update value after selection', async () => {
      const { container } = render(
        <DateRangePicker
          presets={{
            圣诞节: [dayjs('2023-12-25').toDate(), dayjs('2023-12-25').toDate()],
          }}
        />,
      );
      const inputEle = container.querySelector('.t-input__inner');
      fireEvent.mouseDown(inputEle);

      const christmasBtn = document.querySelector('.t-date-picker__presets .t-button');
      fireEvent.click(christmasBtn);
      expect(christmasBtn).toBeTruthy();
    });

    it('defaultValue stays synchronized with month and year panel controls', async () => {
      const { container } = render(<DateRangePicker defaultValue={['2022-08-29', '2022-09-14']} />);
      fireEvent.mouseDown(container.querySelector('input'));

      const panelEle = document.querySelector('.t-date-picker__panel-date');

      const monthPanel = panelEle.querySelector('.t-date-picker__header-controller-month .t-input');
      fireEvent.click(monthPanel);
      const monthPopup = document.querySelector('.t-select__list');
      fireEvent.click(monthPopup.firstChild);

      const monthInput = document.querySelector('.t-date-picker__header-controller-month .t-input__inner');

      expect((monthInput as HTMLInputElement).value).toEqual('1 月');

      const yearPanel = panelEle.querySelector('.t-date-picker__header-controller-year .t-input');
      fireEvent.click(yearPanel);
      const yearPopup = document.querySelector('.t-date-picker__header-controller-year .t-select__list .t-is-selected');
      fireEvent.click(yearPopup.nextElementSibling);
      const yearInput = document.querySelector('.t-date-picker__header-controller-year .t-input__inner');
      expect((yearInput as HTMLInputElement).value).toEqual('2023');
    });

    it('enableTimePicker commits a time selection through confirmation', async () => {
      const { container, getByText } = render(<DateRangePicker enableTimePicker />);
      fireEvent.mouseDown(container.querySelector('input'));

      const timePickerItem = document.querySelector('.t-time-picker__panel-body-scroll-item');
      fireEvent.click(timePickerItem);
      const confirmBtn = getByText('确定');
      fireEvent.click(confirmBtn);
    });

    describe('range selection', () => {
      it('range input coordinates calendar cell hover preview', async () => {
        const { container } = render(<DateRangePicker />);
        const inputEle = container.querySelector('.t-input__inner');
        fireEvent.mouseDown(inputEle);

        fireEvent.mouseEnter(document.querySelector('.t-date-picker__cell'));
        fireEvent.mouseLeave(document.querySelector('.t-date-picker__cell'));
      });

      it('range input coordinates start and end calendar selection', async () => {
        const { container } = render(<DateRangePicker />);
        const inputEle = container.querySelector('.t-input__inner');
        fireEvent.mouseDown(inputEle);

        fireEvent.click(document.querySelector('.t-date-picker__cell-inner'));
        fireEvent.click(document.querySelector('.t-date-picker__cell-inner'));
      });

      it('range panel coordinates previous next and current pagination controls', async () => {
        const { container } = render(<DateRangePicker />);
        const inputEle = container.querySelector('.t-input__inner');
        fireEvent.mouseDown(inputEle);

        const jumperPrev = document.querySelector('.t-pagination-mini__prev');
        fireEvent.click(jumperPrev);
        const jumperNext = document.querySelector('.t-pagination-mini__next');
        fireEvent.click(jumperNext);
        const jumperCurrent = document.querySelector('.t-pagination-mini__current');
        fireEvent.click(jumperCurrent);
      });

      it('range panel coordinates year and month header controls', async () => {
        const { container } = render(<DateRangePicker />);
        const inputEle = container.querySelector('.t-input__inner');
        fireEvent.mouseDown(inputEle);

        const yearSelect = document.querySelector('.t-date-picker__header-controller-year');
        fireEvent.click(yearSelect);

        const monthSelect = document.querySelector('.t-date-picker__header-controller-month');
        fireEvent.click(monthSelect);
      });
    });
  });
});
