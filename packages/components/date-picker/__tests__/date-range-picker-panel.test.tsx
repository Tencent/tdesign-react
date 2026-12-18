import React from 'react';
import dayjs from 'dayjs';
import { fireEvent, render, vi, waitFor } from '@tdesign/internal-tests';

import { DateRangePickerPanel } from '..';

describe('DateRangePickerPanel', () => {
  beforeEach(() => {
    const mockDate = new Date(2023, 8, 1);
    vi.setSystemTime(mockDate);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('props', () => {
    it('defaultValue[DateRangeValue]', async () => {
      const activeTexts = (target: HTMLElement) =>
        Array.from(target.querySelectorAll('.t-date-picker__cell--active')).map((el) => el.textContent.trim());

      const { container } = render(<DateRangePickerPanel defaultValue={['2023-09-12', '2023-09-14']} />);
      expect(activeTexts(container)).toEqual(expect.arrayContaining(['12', '14']));

      const start = new Date(2023, 8, 16).getTime();
      const end = new Date(2023, 8, 18).getTime();
      const { container: container2 } = render(<DateRangePickerPanel defaultValue={[start, end]} />);
      expect(activeTexts(container2)).toEqual(expect.arrayContaining(['16', '18']));

      const dateStart = new Date(2023, 8, 18);
      const dateEnd = new Date(2023, 8, 22);
      const { container: container3 } = render(<DateRangePickerPanel defaultValue={[dateStart, dateEnd]} />);
      expect(activeTexts(container3)).toEqual(expect.arrayContaining(['18', '22']));
    });

    it('value[DateRangeValue]', async () => {
      const activeTexts = (target: HTMLElement) =>
        Array.from(target.querySelectorAll('.t-date-picker__cell--active')).map((el) => el.textContent.trim());

      const { container } = render(<DateRangePickerPanel value={['2023-09-12', '2023-09-15']} />);
      expect(activeTexts(container)).toEqual(expect.arrayContaining(['12', '15']));

      const start = new Date(2023, 8, 15).getTime();
      const end = new Date(2023, 8, 19).getTime();
      const { container: container2 } = render(<DateRangePickerPanel value={[start, end]} />);
      expect(activeTexts(container2)).toEqual(expect.arrayContaining(['15', '19']));

      const dateStart = new Date(2023, 8, 17);
      const dateEnd = new Date(2023, 8, 21);
      const { container: container3 } = render(<DateRangePickerPanel value={[dateStart, dateEnd]} />);
      expect(activeTexts(container3)).toEqual(expect.arrayContaining(['17', '21']));
    });

    it('disableDate[DisableDate] props', async () => {
      const { container: container1 } = render(
        <DateRangePickerPanel
          disableDate={[dayjs().subtract(1, 'day').format(), dayjs().subtract(2, 'day').format()]}
        />,
      );
      expect(container1.querySelector('.t-date-picker__cell--disabled')).toBeInTheDocument();
      expect(container1.querySelector('.t-date-picker__cell--disabled').firstChild).toHaveTextContent('30');

      const { container: container2 } = render(
        <DateRangePickerPanel
          disableDate={{
            from: dayjs().add(1, 'day').format(),
            to: dayjs().add(3, 'day').format(),
          }}
        />,
      );
      expect(container2.querySelector('.t-date-picker__cell--disabled')).toBeInTheDocument();
      expect(container2.querySelector('.t-date-picker__cell--disabled').firstChild).toHaveTextContent('2');

      const { container: container3 } = render(
        <DateRangePickerPanel
          disableDate={{
            before: dayjs().subtract(3, 'day').format(),
            after: dayjs().add(3, 'day').format(),
          }}
        />,
      );
      expect(container3.querySelector('.t-date-picker__cell--disabled')).toBeInTheDocument();
      expect(container3.querySelector('.t-date-picker__cell--disabled').firstChild).toHaveTextContent('28');
    });

    it('enableTimePicker[boolean] props', async () => {
      const { container } = render(<DateRangePickerPanel enableTimePicker />);
      expect(container.querySelector('.t-time-picker__panel')).toBeInTheDocument();
    });

    it('firstDayOfWeek[number] props', async () => {
      const { container } = render(<DateRangePickerPanel firstDayOfWeek={2} />);
      expect(container.querySelector('.t-date-picker__table table thead tr').firstChild).toHaveTextContent('二');
    });

    it('format[string] props', async () => {
      const { container } = render(
        <DateRangePickerPanel defaultValue={['09/02/2023', '09/02/2023']} format="MM/DD/YYYY" />,
      );
      expect(container.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('2');
    });

    it('mode[year/quarter/month/week/date] props', async () => {
      const { container: container1 } = render(
        <DateRangePickerPanel mode="date" defaultValue={['2023-09-03', '2023-09-03']} />,
      );
      expect(container1.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('3');

      const { container: container2 } = render(
        <DateRangePickerPanel mode="week" defaultValue={['2023-36周', '2023-36周']} />,
      );
      expect(container2.querySelector('.t-date-picker__table-week-row--active')).toBeInTheDocument();
      expect(container2.querySelector('.t-date-picker__table-week-row--active td').firstChild).toHaveTextContent('36');

      const { container: container3 } = render(
        <DateRangePickerPanel mode="month" defaultValue={['2023-11', '2023-11']} />,
      );
      expect(container3.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('11 月');

      const { container: container4 } = render(<DateRangePickerPanel mode="year" defaultValue={['2024', '2024']} />);
      expect(container4.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('2024');

      const { container: container5 } = render(
        <DateRangePickerPanel mode="quarter" defaultValue={['2023-Q2', '2023-Q2']} />,
      );
      expect(container5.querySelector('.t-date-picker__cell--active')).toHaveTextContent('二季度');
    });

    it('presets[TNode/PresetRange] and presetsPlacement[left/top/right/bottom] render the footer', async () => {
      const presetRange: [Date, Date] = [new Date(2023, 8, 1), new Date(2023, 8, 7)];
      const { container, rerender } = render(
        <DateRangePickerPanel presets={{ 今天: presetRange }} presetsPlacement="left" />,
      );
      (['left', 'top', 'right', 'bottom'] as const).forEach((placement) => {
        rerender(<DateRangePickerPanel presets={{ 今天: presetRange }} presetsPlacement={placement} />);
        expect(container.querySelector('.t-date-picker__presets')).toBeInTheDocument();
        expect(container.querySelector('.t-date-picker__presets').firstChild.firstChild).toHaveTextContent('今天');
        expect(container.querySelector('.t-date-picker__presets').parentNode).toHaveClass(
          `t-date-picker__footer--${placement}`,
        );
      });

      rerender(<DateRangePickerPanel presets={<span className="custom-preset-node">自定义预设</span>} />);
      expect(container.querySelector('.custom-preset-node')).toHaveTextContent('自定义预设');

      rerender(<DateRangePickerPanel presets={() => <span className="custom-preset-fn">函数预设</span>} />);
      expect(container.querySelector('.custom-preset-fn')).toHaveTextContent('函数预设');
    });
  });

  describe('events', () => {
    it('cell handleClick', async () => {
      const fn = vi.fn();
      const { container } = render(<DateRangePickerPanel onChange={fn} />);

      fireEvent.click(container.querySelector('.t-date-picker__cell'));
      fireEvent.click(container.querySelector('.t-date-picker__cell'));
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('onJumperClick', async () => {
      const fn = vi.fn();
      const { container } = render(<DateRangePickerPanel onMonthChange={fn} />);

      const jumperPrev = container.querySelector('.t-pagination-mini__prev');
      fireEvent.click(jumperPrev);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('onPresetClick', async () => {
      const fn = vi.fn();
      const { getByText } = render(
        <DateRangePickerPanel
          onChange={fn}
          presets={{
            圣诞节: [dayjs('2023-12-25').toDate(), dayjs('2023-12-25').toDate()],
          }}
        />,
      );

      const christmasBtn = getByText('圣诞节');
      fireEvent.click(christmasBtn);
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  describe('scenarios', () => {
    it('range panel coordinates input focus and calendar cell hover', async () => {
      const { container } = render(<DateRangePickerPanel />);
      const inputEle = container.querySelector('.t-input__inner');
      fireEvent.mouseDown(inputEle);

      fireEvent.mouseEnter(document.querySelector('.t-date-picker__cell-inner'));
      fireEvent.mouseLeave(document.querySelector('.t-date-picker__cell-inner'));
    });

    it('range panel coordinates previous next and current pagination controls', async () => {
      const { container } = render(<DateRangePickerPanel />);
      const inputEle = container.querySelector('.t-input__inner');
      fireEvent.mouseDown(inputEle);

      const jumperPrev = await waitFor(() => document.querySelector('.t-pagination-mini__prev'));
      fireEvent.click(jumperPrev);
      const jumperNext = await waitFor(() => document.querySelector('.t-pagination-mini__next'));
      fireEvent.click(jumperNext);
      const jumperCurrent = await waitFor(() => document.querySelector('.t-pagination-mini__current'));
      fireEvent.click(jumperCurrent);
    });

    it('enableTimePicker coordinates time selection and confirmation', async () => {
      const { container, getByText } = render(<DateRangePickerPanel enableTimePicker />);
      expect(container.querySelector('.t-date-picker__panel-time')).toBeTruthy();
      fireEvent.mouseDown(container.querySelector('input'));

      const timePickerItem = await waitFor(() => document.querySelector('.t-time-picker__panel-body-scroll-item'));
      fireEvent.click(timePickerItem);
      const confirmBtn = getByText('确定');
      expect(confirmBtn).toBeTruthy();
      fireEvent.click(confirmBtn);
    });

    it('range panel coordinates year and month header controls', async () => {
      const { container } = render(<DateRangePickerPanel />);
      const inputEle = container.querySelector('.t-input__inner');
      fireEvent.mouseDown(inputEle);

      const yearSelect = await waitFor(() => document.querySelector('.t-date-picker__header-controller-year'));
      fireEvent.click(yearSelect);

      const monthSelect = await waitFor(() => document.querySelector('.t-date-picker__header-controller-month'));
      fireEvent.click(monthSelect);
    });
  });
});
