import React from 'react';
import { act, afterEach, describe, expect, fireEvent, it, render, vi } from '@tdesign/internal-tests';

import * as PickerModule from '../../picker';
import DateTimePicker from '../DateTimePicker';

import type { DateTimePickerColumn, TdDateTimePickerProps, TimeModeValues } from '../type';

describe('DateTimePicker', () => {
  describe('props', () => {
    it('title', () => {
      const { getByText } = render(<DateTimePicker title="选择日期" />);
      expect(getByText('选择日期')).toBeInTheDocument();
    });

    it('confirmBtn and cancelBtn', () => {
      const { container } = render(<DateTimePicker confirmBtn="OK" cancelBtn="Cancel" />);
      expect(container.querySelector('.t-picker__confirm')).toHaveTextContent('OK');
      expect(container.querySelector('.t-picker__cancel')).toHaveTextContent('Cancel');
    });

    it('className and style', () => {
      const picker = vi.spyOn(PickerModule, 'default');
      try {
        render(<DateTimePicker className="extra-class" style={{ color: 'red' }} />);
        expect(picker.mock.lastCall[0]).toMatchObject({
          className: 't-date-time-picker extra-class',
          style: { color: 'red' },
        });
      } finally {
        picker.mockRestore();
      }
    });

    describe('mode', () => {
      it.each([
        ['year', 1],
        ['month', 2],
        ['date', 3],
      ] as const)('mode[%s]', (mode, count) => {
        const { container } = render(<DateTimePicker mode={mode} />);
        expect(container.querySelectorAll('.t-picker-item__group')).toHaveLength(count);
      });

      it.each([
        { mode: ['date', 'hour'], count: 4, scenario: 'date and hour' },
        { mode: ['year', 'second'], count: 4, scenario: 'year and time' },
        { mode: ['date', 'second'], count: 6, scenario: 'date and time' },
        { mode: ['month', null], count: 2, scenario: 'month only' },
        { mode: [null, 'minute'], count: 2, scenario: 'time only' },
        { mode: ['invalid', 'hour'], count: 1, scenario: 'invalid date part' },
        { mode: ['date', 'invalid'], count: 3, scenario: 'invalid time part' },
      ])('mode[array<TimeModeValues>] - $scenario', ({ mode, count }) => {
        const { container } = render(<DateTimePicker mode={mode as TimeModeValues[]} />);
        expect(container.querySelectorAll('.t-picker-item__group')).toHaveLength(count);
      });
    });

    describe('columns', () => {
      function getColumns(props: TdDateTimePickerProps) {
        const columns = new Map<TimeModeValues, DateTimePickerColumn>();
        render(
          <DateTimePicker
            {...props}
            filter={(type, options) => {
              columns.set(type, options);
              return options;
            }}
          />,
        );
        return columns;
      }

      it('steps - year and time intervals', () => {
        const columns = getColumns({
          mode: ['year', 'second'],
          start: '2020-01-01',
          end: '2025-12-31',
          defaultValue: '2022-06-01',
          steps: { year: 2, hour: 6, minute: 15, second: 30 },
        });
        expect(columns.get('year').map((item) => item.value)).toEqual(['2020', '2022', '2024']);
        expect(columns.get('hour').map((item) => item.value)).toEqual(['0', '6', '12', '18']);
        expect(columns.get('minute').map((item) => item.value)).toEqual(['0', '15', '30', '45']);
        expect(columns.get('second').map((item) => item.value)).toEqual(['0', '30']);
      });

      it('mode[month] - zero-based month values', () => {
        const columns = getColumns({
          mode: 'month',
          start: '2023-02-01',
          end: '2023-04-30',
        });
        expect(columns.get('month').map((item) => item.value)).toEqual(['1', '2', '3']);
      });

      it('mode[date] - days in a non-terminal month', () => {
        const columns = getColumns({
          mode: 'date',
          start: '2024-01-01',
          end: '2024-12-31',
          value: '2024-02-15',
        });
        expect(columns.get('date')).toHaveLength(29);
      });

      it('showWeek[boolean]', () => {
        const props = { mode: 'date', value: '2023-06-15' } as const;
        const regular = getColumns({ ...props, showWeek: false }).get('date');
        const withWeek = getColumns({ ...props, showWeek: true }).get('date');
        expect(withWeek).toHaveLength(30);
        expect(withWeek.map((item) => item.value)).toEqual(regular.map((item) => item.value));
        expect(withWeek[0].label).not.toBe(regular[0].label);
      });

      it('renderLabel[function] - formats regular and weekday columns', () => {
        const columns = getColumns({
          mode: 'date',
          value: '2023-06-15',
          showWeek: true,
          renderLabel: (type, value) => `${type}-${value}`,
        });
        expect(columns.get('year')).toContainEqual({
          value: '2023',
          label: 'year-2023',
        });
        expect(columns.get('date')[0]).toEqual({ value: '1', label: 'date-0' });
      });

      it.each([
        ['hour', '15:45:30', '10', '15'],
        ['minute', '10:45:30', '30', '45'],
        ['second', '10:30:50', '45', '50'],
      ] as const)('start and end - limits the %s column', (type, end, first, last) => {
        const columns = getColumns({
          mode: ['date', 'second'],
          start: '2023-01-01 10:30:45',
          end: `2023-01-01 ${end}`,
          defaultValue: '2023-01-01 10:30:45',
        });
        const values = columns.get(type).map((item) => item.value);
        expect(values[0]).toBe(first);
        expect(values[values.length - 1]).toBe(last);
        expect(values).toHaveLength(Number(last) - Number(first) + 1);
      });

      it.each([
        ['hour', 1],
        ['minute', 2],
        ['second', 3],
      ] as const)('mode[array<TimeModeValues>] - time only through %s ignores date bounds', (unit, count) => {
        const columns = getColumns({
          mode: [null, unit],
          start: '2023-01-01 10:30:45',
          end: '2023-01-01 10:31:50',
          defaultValue: '10:31:00',
        });
        expect(columns.size).toBe(count);
        for (const [type, items] of columns) {
          const length = type === 'hour' ? 24 : 60;
          expect(items).toHaveLength(length);
          expect(items[0].value).toBe('0');
          expect(items[length - 1].value).toBe(String(length - 1));
        }
      });
    });

    describe('filter', () => {
      afterEach(() => {
        vi.restoreAllMocks();
      });

      it.each([
        ['year', false, 0],
        ['date', true, 2],
      ] as const)('limits the %s column', (mode, showWeek, index) => {
        const picker = vi.spyOn(PickerModule, 'default');
        render(
          <DateTimePicker
            mode={mode}
            value="2023-06-15"
            showWeek={showWeek}
            filter={(type, options) => (type === mode ? options.slice(0, 5) : options)}
          />,
        );
        expect(picker.mock.lastCall[0].columns[index]).toHaveLength(5);
      });
    });
  });

  describe('events', () => {
    it('onCancel', async () => {
      const onCancel = vi.fn();
      const { getByText } = render(<DateTimePicker onCancel={onCancel} />);

      const cancelBtn = getByText('取消');
      fireEvent.click(cancelBtn);

      expect(onCancel).toHaveBeenCalled();
    });

    it('onChange - formatted date after confirmation', () => {
      const onChange = vi.fn();
      const { getByText } = render(
        <DateTimePicker
          mode="date"
          format="YYYY-MM-DD"
          defaultValue="2023-06-01"
          start="2023-01-01"
          end="2023-12-31"
          onChange={onChange}
        />,
      );
      fireEvent.click(getByText('确定'));
      expect(onChange).toHaveBeenCalledWith('2023-06-01');
    });

    it('onPick - silent on initial render', () => {
      const onPick = vi.fn();
      const { container } = render(<DateTimePicker onPick={onPick} />);
      expect(onPick).not.toHaveBeenCalled();
      expect(container.querySelector('.t-picker')).toBeInTheDocument();
    });

    describe('onConfirm', () => {
      it('confirms the selected date', async () => {
        const onConfirm = vi.fn();
        const { getByText } = render(<DateTimePicker onConfirm={onConfirm} />);

        const confirmBtn = getByText('确定');
        fireEvent.click(confirmBtn);

        expect(onConfirm).toHaveBeenCalled();
      });

      it('lower date bound', () => {
        const onConfirm = vi.fn();
        const { getByText } = render(
          <DateTimePicker
            mode="date"
            start="2023-03-01"
            end="2023-12-31"
            defaultValue="2023-02-01"
            format="YYYY-MM-DD"
            onConfirm={onConfirm}
          />,
        );
        fireEvent.click(getByText('确定'));
        expect(onConfirm).toHaveBeenCalled();
        expect(onConfirm).toHaveBeenCalledWith('2023-03-01');
      });

      it('date above upper bound', () => {
        const onConfirm = vi.fn();
        const { getByText } = render(
          <DateTimePicker
            mode="date"
            start="2023-01-01"
            end="2023-03-15"
            defaultValue="2023-04-01"
            format="YYYY-MM-DD"
            onConfirm={onConfirm}
          />,
        );
        fireEvent.click(getByText('确定'));
        expect(onConfirm).toHaveBeenCalledWith('2023-03-15');
      });
    });
  });

  describe('scenarios', () => {
    describe('value', () => {
      afterEach(() => {
        vi.restoreAllMocks();
      });

      it('updates the selected columns without emitting onChange', () => {
        const picker = vi.spyOn(PickerModule, 'default');
        const onChange = vi.fn();
        const { rerender } = render(<DateTimePicker mode="date" value="2023-01-01" onChange={onChange} />);
        expect(picker.mock.lastCall[0].value).toEqual(['2023', '0', '1']);
        rerender(<DateTimePicker mode="date" value="2023-02-03" onChange={onChange} />);
        expect(picker.mock.lastCall[0].value).toEqual(['2023', '1', '3']);
        expect(onChange).not.toHaveBeenCalled();
      });

      it('falls back to start for invalid input', () => {
        const picker = vi.spyOn(PickerModule, 'default');
        render(<DateTimePicker mode="date" value="invalid" start="2023-05-01" />);
        expect(picker.mock.lastCall[0].value).toEqual(['2023', '4', '1']);
      });
    });

    describe('Picker callbacks and slots', () => {
      afterEach(() => {
        vi.restoreAllMocks();
      });
      const pickerProps = {
        mode: 'date',
        start: '2023-01-01',
        end: '2023-12-31',
        defaultValue: '2023-06-01',
        format: 'YYYY-MM-DD',
      } as const;

      it('accepts selection and cancellation without callbacks or slots', () => {
        const picker = vi.spyOn(PickerModule, 'default');
        const { getByText, container } = render(<DateTimePicker {...pickerProps} />);
        expect(container.querySelector('.t-picker')).toBeInTheDocument();
        act(() =>
          picker.mock.lastCall[0].onPick(['2023', '5', '02'], {
            column: 2,
            index: 1,
          }),
        );
        fireEvent.click(getByText('确定'));
        fireEvent.click(getByText('取消'));
      });

      it('forwards onPick, onConfirm and onCancel before removing slots on rerender', () => {
        const picker = vi.spyOn(PickerModule, 'default');
        const onConfirm = vi.fn();
        const onCancel = vi.fn();
        const onPick = vi.fn();
        const { getByText, rerender, queryByText } = render(
          <DateTimePicker
            {...pickerProps}
            header={<div>hdr</div>}
            footer={<div>ftr</div>}
            onConfirm={onConfirm}
            onCancel={onCancel}
            onPick={onPick}
          />,
        );
        expect(getByText('hdr')).toBeInTheDocument();
        expect(getByText('ftr')).toBeInTheDocument();
        act(() =>
          picker.mock.lastCall[0].onPick(['2023', '5', '02'], {
            column: 2,
            index: 1,
          }),
        );
        expect(onPick).toHaveBeenCalledWith('2023-06-02');
        fireEvent.click(getByText('确定'));
        fireEvent.click(getByText('取消'));
        expect(onConfirm).toHaveBeenCalledTimes(1);
        expect(onCancel).toHaveBeenCalledTimes(1);
        rerender(<DateTimePicker {...pickerProps} />);
        expect(queryByText('hdr')).toBeNull();
        expect(queryByText('ftr')).toBeNull();
        fireEvent.click(getByText('确定'));
        fireEvent.click(getByText('取消'));
        expect(onConfirm).toHaveBeenCalledTimes(1);
        expect(onCancel).toHaveBeenCalledTimes(1);
      });
    });
  });
});
