import React from 'react';
import MockDate from 'mockdate';
import { act, fireEvent, render, vi } from '@tdesign/internal-tests';

import Calendar from '../Calendar';

import type { CalendarMethods } from '../Calendar';

// 使用本地日期，避免 UTC 午夜在负时区落到前一天。
beforeAll(() => MockDate.set(new Date(2021, 7, 27)));
afterAll(() => MockDate.reset());

describe('Calendar', () => {
  describe('props', () => {
    test('theme[card]', () => {
      const { container } = render(<Calendar theme={'card'}></Calendar>);
      expect(container.children[0].classList.contains('t-calendar--card')).toBeTruthy();
    });

    test('fillWithZero', () => {
      const { getAllByText } = render(<Calendar fillWithZero={true} />);
      const tableCell = getAllByText(/^0/i);
      expect(tableCell[0]).toBeInTheDocument();
    });
  });

  describe('events', () => {
    test('onCellClick', async () => {
      const mockFn = vi.fn();
      const { container } = render(<Calendar onCellClick={mockFn}></Calendar>);
      fireEvent.click(container.querySelector('.t-calendar__table-body-cell'));
      expect(mockFn).toHaveBeenCalled();
    });

    test('onCellDoubleClick', async () => {
      const mockFn = vi.fn();
      const { container } = render(<Calendar onCellDoubleClick={mockFn}></Calendar>);
      fireEvent.doubleClick(container.querySelector('.t-calendar__table-body-cell'));
      expect(mockFn).toHaveBeenCalledTimes(1);
    });

    test('onCellRightClick respects preventCellContextmenu and reports the cell date', () => {
      const onCellRightClick = vi.fn();
      const props = {
        value: '2024-02-01',
        controllerConfig: false,
        onCellRightClick,
      };
      const view = (preventCellContextmenu: boolean) => (
        <Calendar
          {...props}
          preventCellContextmenu={preventCellContextmenu}
          cell={({ formattedDate }) => formattedDate}
        />
      );
      const { getByText, rerender } = render(view(false));
      expect(fireEvent.contextMenu(getByText('2024-02-29'))).toBe(true);

      rerender(view(true));
      expect(fireEvent.contextMenu(getByText('2024-02-29'))).toBe(false);
      expect(onCellRightClick).toHaveBeenCalledTimes(2);
      expect(onCellRightClick.mock.calls[1][0].cell).toMatchObject({
        formattedDate: '2024-02-29',
        formattedFilterDate: '2024-02-01',
        day: 4,
        mode: 'month',
      });
    });

    test('year view reports the same month for click, double click and context menu', () => {
      const onCellClick = vi.fn();
      const onCellDoubleClick = vi.fn();
      const onCellRightClick = vi.fn();
      const { getByText } = render(
        <Calendar
          mode="year"
          value="2024-01-01"
          controllerConfig={false}
          onCellClick={onCellClick}
          onCellDoubleClick={onCellDoubleClick}
          onCellRightClick={onCellRightClick}
        />,
      );
      const february = getByText('2 月');
      fireEvent.click(february);
      fireEvent.doubleClick(february);
      fireEvent.contextMenu(february);

      expect(february.closest('td')).toHaveClass('t-is-checked');
      [onCellClick, onCellDoubleClick, onCellRightClick].forEach((handler) => {
        expect(handler).toHaveBeenCalledTimes(1);
        expect(handler.mock.calls[0][0].cell).toMatchObject({
          mode: 'year',
          formattedDate: '2024-02-01',
        });
      });
    });
  });

  describe('instanceFunctions', () => {
    test('toCurrent moves the selection across years and restores today', () => {
      const ref = React.createRef<CalendarMethods>();
      const { getByText, queryByText } = render(
        <Calendar
          ref={ref}
          value="2023-12-31"
          head={({ formattedFilterDate }) => formattedFilterDate}
          cellAppend={({ isCurrent, formattedDate }) => (isCurrent ? `Selected ${formattedDate}` : null)}
        />,
      );
      expect(getByText('Selected 2023-12-31')).toBeInTheDocument();

      act(() => ref.current.toCurrent(new Date(2024, 1, 29)));
      expect(getByText('2024-02-01')).toBeInTheDocument();
      expect(getByText('Selected 2024-02-29')).toBeInTheDocument();
      expect(queryByText('Selected 2023-12-31')).not.toBeInTheDocument();

      fireEvent.click(getByText('今天'));
      expect(getByText('2021-08-01')).toBeInTheDocument();
      expect(getByText('Selected 2021-08-27')).toBeInTheDocument();
    });
  });

  describe('scenarios', () => {
    test('keeps headers and dates aligned when toggling weekends with a Sunday start', () => {
      const onControllerChange = vi.fn();
      const { getByText, getAllByRole } = render(
        <Calendar
          firstDayOfWeek={7}
          value="2024-01-01"
          week={({ day }) => `Day ${day}`}
          cell={({ formattedDate }) => formattedDate}
          onControllerChange={onControllerChange}
        />,
      );
      const headers = () => getAllByRole('columnheader').map((el) => el.textContent);
      const firstWeek = () => Array.from(getAllByRole('row')[1].children, (el) => el.textContent);
      const allDays = ['Day 7', 'Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6'];
      expect(headers()).toEqual(allDays);
      expect(firstWeek()[0]).toBe('2023-12-31');

      fireEvent.click(getByText('隐藏周末'));
      expect(headers()).toEqual(allDays.slice(1, 6));
      expect(firstWeek()).toEqual(['2024-01-01', '2024-01-02', '2024-01-03', '2024-01-04', '2024-01-05']);
      expect(onControllerChange).toHaveBeenLastCalledWith(expect.objectContaining({ isShowWeekend: false }));

      fireEvent.click(getByText('显示周末'));
      expect(headers()).toEqual(allDays);
      expect(firstWeek()[6]).toBe('2024-01-06');
    });

    test('switches to the year view and back without losing the selected day', () => {
      const onCellClick = vi.fn();
      const { getByText, getAllByRole, queryByRole } = render(
        <Calendar value="2024-02-29" cell={({ formattedDate }) => formattedDate} onCellClick={onCellClick} />,
      );
      fireEvent.click(getByText('年'));
      expect(queryByRole('columnheader')).not.toBeInTheDocument();
      expect(getAllByRole('cell')).toHaveLength(12);
      expect(getByText('2024-02-01')).toHaveClass('t-is-checked');

      fireEvent.click(getByText('月'));
      expect(getByText('2024-02-29')).toHaveClass('t-is-checked');
      expect(onCellClick).not.toHaveBeenCalled();
    });

    test('limits the selectable months after changing year in a reversed range', async () => {
      const onMonthChange = vi.fn();
      const { getAllByRole, findByText, getByText } = render(
        <Calendar
          value="2023-12-01"
          range={['2024-02-29', '2023-11-01']}
          head={({ formattedFilterDate }) => formattedFilterDate}
          onMonthChange={onMonthChange}
        />,
      );
      const [year, month] = getAllByRole('textbox');
      fireEvent.click(year);
      fireEvent.click(await findByText('2024 年'));
      fireEvent.click(month);
      fireEvent.click(await findByText('3 月'));
      expect(onMonthChange).not.toHaveBeenCalled();

      fireEvent.click(getByText('2 月'));
      expect(onMonthChange).toHaveBeenCalledTimes(1);
      expect(onMonthChange).toHaveBeenCalledWith({ year: '2024', month: '2' });
      expect(getByText('2024-02-01')).toBeInTheDocument();
    });
  });
});
