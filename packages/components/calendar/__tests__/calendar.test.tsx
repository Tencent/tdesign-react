import React from 'react';
import MockDate from 'mockdate';
import { fireEvent, render, vi } from '@tdesign/internal-tests';

import Calendar from '../Calendar';
// 固定时间，当使用 new Date() 时，返回固定时间，防止“当前时间”的副作用影响，导致 snapshot 变更，mockdate 插件见 https://github.com/boblauer/MockDate
MockDate.set('2021-08-27');

describe('Calendar', () => {
  const renderWithFormattedDates = (props: React.ComponentProps<typeof Calendar>) =>
    render(<Calendar controllerConfig={false} cell={({ formattedDate }) => formattedDate} {...props} />);

  afterAll(() => MockDate.reset());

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

    test('value[Date]', () => {
      const { getByText } = renderWithFormattedDates({
        value: new Date(2024, 1, 10, 14, 15),
      });
      expect(getByText('2024-02-10')).toHaveClass('t-is-checked');
    });
  });

  describe('events', () => {
    test('onCellClick', () => {
      const onCellClick = vi.fn();
      const { getByText } = renderWithFormattedDates({
        value: '2024-02-10',
        format: 'DD/MM/YYYY',
        onCellClick,
      });

      fireEvent.click(getByText('29/02/2024'));

      expect(onCellClick).toHaveBeenCalledTimes(1);
      expect(onCellClick.mock.calls[0][0].cell).toMatchObject({
        date: new Date(2024, 1, 29),
        formattedDate: '29/02/2024',
        formattedFilterDate: '01/02/2024',
      });
    });

    test('onCellDoubleClick', async () => {
      const mockFn = vi.fn();
      const { container } = render(<Calendar onCellDoubleClick={mockFn}></Calendar>);
      fireEvent.doubleClick(container.querySelector('.t-calendar__table-body-cell'));
      expect(mockFn).toHaveBeenCalledTimes(1);
    });
  });

  describe('scenarios', () => {
    describe('custom format', () => {
      beforeAll(() => {
        const previousDate = new Date();
        MockDate.set(new Date(2024, 1, 20, 12));
        return () => MockDate.set(previousDate);
      });

      test.each([
        {
          mode: 'month',
          format: 'DD/MM/YYYY',
          value: '2024-02-10',
          selected: '29/02/2024',
          current: '20/02/2024',
        },
        {
          mode: 'year',
          format: 'MM/YYYY',
          value: '2024-01-01',
          selected: '03/2024',
          current: '02/2024',
        },
      ] as const)(
        'mode[$mode] keeps the selected and current cells distinct after a click',
        ({ mode, format, value, selected, current }) => {
          const { container, getByText } = renderWithFormattedDates({
            mode,
            value,
            format,
          });
          const getCellLabels = (selector: string) =>
            Array.from(container.querySelectorAll(selector), (cell) => cell.textContent);

          fireEvent.click(getByText(selected));

          expect(getCellLabels('.t-is-checked')).toEqual([selected]);
          expect(getCellLabels('.t-calendar__table-body-cell--now')).toEqual([current]);
        },
      );
    });
  });
});
