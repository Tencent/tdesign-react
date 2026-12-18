import React from 'react';
import dayjs from 'dayjs';
import { fireEvent, render, vi } from '@tdesign/internal-tests';

import { DatePickerPanel } from '..';

const disableTime = (time: Date) => {
  if (dayjs(time).format('YYYY-MM-DD') === dayjs('2024-11-26').format('YYYY-MM-DD')) {
    return {
      hour: [0, 1, 2, 3, 4, 5, 6],
    };
  }
  return {};
};

describe('DatePickerPanel', () => {
  beforeEach(() => {
    const mockDate = new Date(2023, 8, 1);
    vi.setSystemTime(mockDate);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('props', () => {
    it('defaultValue[DateValue]', async () => {
      const { container } = render(<DatePickerPanel defaultValue={'2023-09-14'} />);
      expect(container.querySelector('.t-date-picker__cell--active')).toBeInTheDocument();
      expect(container.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('14');

      // number 时间戳
      const timestamp = new Date(2023, 8, 16).getTime();
      const { container: container2 } = render(<DatePickerPanel defaultValue={timestamp} />);
      expect(container2.querySelector('.t-date-picker__cell--active')).toBeInTheDocument();
      expect(container2.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('16');

      // Date 对象
      const { container: container3 } = render(<DatePickerPanel defaultValue={new Date(2023, 8, 18)} />);
      expect(container3.querySelector('.t-date-picker__cell--active')).toBeInTheDocument();
      expect(container3.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('18');
    });

    it('defaultValue[DateMultipleValue]', async () => {
      const { container } = render(<DatePickerPanel defaultValue={['2023-09-14']} />);
      expect(container.querySelector('.t-date-picker__panel')).toBeInTheDocument();
      expect(container.querySelector('.t-date-picker__cell--active')).toBeInTheDocument();
      expect(container.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('14');
    });

    it('value[DateValue]', async () => {
      const { container } = render(<DatePickerPanel value={'2023-09-12'} />);
      expect(container.querySelector('.t-date-picker__cell--active')).toBeInTheDocument();
      expect(container.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('12');

      const timestamp = new Date(2023, 8, 15).getTime();
      const { container: container2 } = render(<DatePickerPanel value={timestamp} />);
      expect(container2.querySelector('.t-date-picker__cell--active')).toBeInTheDocument();
      expect(container2.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('15');

      const { container: container3 } = render(<DatePickerPanel value={new Date(2023, 8, 17)} />);
      expect(container3.querySelector('.t-date-picker__cell--active')).toBeInTheDocument();
      expect(container3.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('17');
    });

    it('value[DateMultipleValue]', async () => {
      const { container } = render(<DatePickerPanel value={['2023-09-12']} />);
      expect(container.querySelector('.t-date-picker__panel')).toBeInTheDocument();
      expect(container.querySelector('.t-date-picker__cell--active')).toBeInTheDocument();
      expect(container.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('12');
    });

    it('disableDate[DisableDate] props', async () => {
      const { container: container1 } = render(
        <DatePickerPanel disableDate={[dayjs().subtract(1, 'day').format(), dayjs().subtract(2, 'day').format()]} />,
      );
      expect(container1.querySelector('.t-date-picker__cell--disabled')).toBeInTheDocument();
      expect(container1.querySelector('.t-date-picker__cell--disabled').firstChild).toHaveTextContent('30');

      const { container: container2 } = render(
        <DatePickerPanel
          disableDate={{
            from: dayjs().add(1, 'day').format(),
            to: dayjs().add(3, 'day').format(),
          }}
        />,
      );
      expect(container2.querySelector('.t-date-picker__cell--disabled')).toBeInTheDocument();
      expect(container2.querySelector('.t-date-picker__cell--disabled').firstChild).toHaveTextContent('2');

      const { container: container3 } = render(
        <DatePickerPanel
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
      const { container } = render(<DatePickerPanel enableTimePicker />);
      expect(container.querySelector('.t-time-picker__panel')).toBeInTheDocument();
    });

    it('firstDayOfWeek[number] props', async () => {
      const { container } = render(<DatePickerPanel firstDayOfWeek={2} />);
      expect(container.querySelector('.t-date-picker__table table thead tr').firstChild).toHaveTextContent('二');
    });

    it('format[string] props', async () => {
      const { container } = render(<DatePickerPanel defaultValue={'09/02/2023'} format="MM/DD/YYYY" />);
      expect(container.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('2');
    });

    it('mode[year/quarter/month/week/date] props', async () => {
      const { container: container1 } = render(<DatePickerPanel mode="date" defaultValue="2023-09-03" />);
      expect(container1.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('3');

      const { container: container2 } = render(<DatePickerPanel mode="week" defaultValue="2023-36周" />);
      expect(container2.querySelector('.t-date-picker__table-week-row--active')).toBeInTheDocument();
      expect(container2.querySelector('.t-date-picker__table-week-row--active td').firstChild).toHaveTextContent('36');

      const { container: container3 } = render(<DatePickerPanel mode="month" defaultValue="2023-11" />);
      expect(container3.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('11 月');

      const { container: container4 } = render(<DatePickerPanel mode="year" defaultValue="2024" />);
      expect(container4.querySelector('.t-date-picker__cell--active').firstChild).toHaveTextContent('2024');

      const { container: container5 } = render(<DatePickerPanel mode="quarter" defaultValue="2023-Q2" />);
      expect(container5.querySelector('.t-date-picker__cell--active')).toHaveTextContent('二季度');
    });

    it('disableTime[function]', async () => {
      const { container } = render(
        <DatePickerPanel value="2024-11-26 07:00:00" enableTimePicker disableTime={disableTime} />,
      );

      expect(container.querySelector('.t-date-picker__cell--active').firstChild.firstChild).toHaveTextContent('26');
      expect(container.querySelectorAll('.t-time-picker__panel-body-scroll')[0].children).toHaveLength(17);
    });

    it('presets[TNode/PresetDate] and presetsPlacement[left/top/right/bottom] render the footer', async () => {
      const presetDate = new Date();
      const { container, rerender } = render(
        <DatePickerPanel presets={{ 今天: presetDate }} presetsPlacement="left" />,
      );
      (['left', 'top', 'right', 'bottom'] as const).forEach((placement) => {
        rerender(<DatePickerPanel presets={{ 今天: presetDate }} presetsPlacement={placement} />);
        expect(container.querySelector('.t-date-picker__presets')).toBeInTheDocument();
        expect(container.querySelector('.t-date-picker__presets').firstChild.firstChild).toHaveTextContent('今天');
        expect(container.querySelector('.t-date-picker__presets').parentNode).toHaveClass(
          `t-date-picker__footer--${placement}`,
        );
      });

      rerender(<DatePickerPanel presets={<span className="custom-preset-node">自定义预设</span>} />);
      expect(container.querySelector('.custom-preset-node')).toHaveTextContent('自定义预设');

      rerender(<DatePickerPanel presets={() => <span className="custom-preset-fn">函数预设</span>} />);
      expect(container.querySelector('.custom-preset-fn')).toHaveTextContent('函数预设');
    });

    it('enableTimePicker[boolean] renders confirmation action', async () => {
      const { container, getByText } = render(<DatePickerPanel enableTimePicker />);

      expect(container.querySelector('.t-date-picker__panel-time')).toBeTruthy();
      expect(getByText('确定')).toBeTruthy();
    });
  });

  describe('events', () => {
    it('cell handleClick', async () => {
      const fn = vi.fn();
      const { container } = render(<DatePickerPanel onChange={fn} />);

      fireEvent.click(container.querySelector('.t-date-picker__cell'));
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('onJumperClick', async () => {
      const fn = vi.fn();
      const { container } = render(<DatePickerPanel onMonthChange={fn} />);

      const jumperPrev = container.querySelector('.t-pagination-mini__prev');
      fireEvent.click(jumperPrev);
      expect(fn).toHaveBeenCalledTimes(1);

      const jumperNext = container.querySelector('.t-pagination-mini__next');
      fireEvent.click(jumperNext);
      expect(fn).toHaveBeenCalledTimes(2);

      const jumperCurrent = container.querySelector('.t-pagination-mini__current');
      fireEvent.click(jumperCurrent);
    });

    it('onPresetClick', async () => {
      const fn = vi.fn();
      const { getByText } = render(
        <DatePickerPanel onChange={fn} presets={{ 圣诞节: dayjs('2023-12-25').toDate() }} />,
      );

      const christmasBtn = getByText('圣诞节');
      fireEvent.click(christmasBtn);
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  describe('scenarios', () => {
    it('panel coordinates year and month header controls', async () => {
      const { container } = render(<DatePickerPanel />);

      const yearSelect = container.querySelector('.t-date-picker__header-controller-year');
      fireEvent.click(yearSelect);
      const monthSelect = container.querySelector('.t-date-picker__header-controller-month');
      fireEvent.click(monthSelect);
    });
  });
});
