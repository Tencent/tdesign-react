import React from 'react';
import MockDate from 'mockdate';
import { fireEvent, render, vi } from '@tdesign/internal-tests';

import Calendar from '../Calendar';

describe('Calendar', () => {
  beforeAll(() => MockDate.set(new Date(2024, 1, 20, 12)));
  afterAll(() => MockDate.reset());

  describe('props', () => {
    test('value[Date] highlights the selected day even when the time is not midnight', () => {
      const { getByText } = render(
        <Calendar
          value={new Date(2024, 1, 10, 14, 15)}
          controllerConfig={false}
          cell={({ formattedDate }) => formattedDate}
        />,
      );
      expect(getByText('2024-02-10')).toHaveClass('t-is-checked');
    });
  });

  describe('scenarios', () => {
    test('keeps today and the selected leap day distinct with a day-first format', () => {
      const onCellClick = vi.fn();
      const { getByText } = render(
        <Calendar
          value="2024-02-10"
          controllerConfig={false}
          format="DD/MM/YYYY"
          cell={({ formattedDate }) => formattedDate}
          onCellClick={onCellClick}
        />,
      );
      const leapDay = getByText('29/02/2024');
      fireEvent.click(leapDay);

      expect(onCellClick.mock.calls[0][0].cell).toMatchObject({
        date: new Date(2024, 1, 29),
        formattedDate: '29/02/2024',
        formattedFilterDate: '01/02/2024',
      });
      expect(leapDay).toHaveClass('t-is-checked');
      expect(getByText('10/02/2024')).not.toHaveClass('t-is-checked');
      expect(getByText('20/02/2024')).toHaveClass('t-calendar__table-body-cell--now');
    });

    test('keeps the current month distinct from the selected month with a custom format', () => {
      const { getByText } = render(
        <Calendar
          mode="year"
          value="2024-01-01"
          controllerConfig={false}
          format="MM/YYYY"
          cell={({ formattedDate }) => formattedDate}
        />,
      );
      fireEvent.click(getByText('03/2024'));
      expect(getByText('03/2024')).toHaveClass('t-is-checked');
      expect(getByText('01/2024')).not.toHaveClass('t-is-checked');
      expect(getByText('02/2024')).toHaveClass('t-calendar__table-body-cell--now');
    });
  });
});
