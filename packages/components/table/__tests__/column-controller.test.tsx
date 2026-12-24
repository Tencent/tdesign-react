import React, { useState } from 'react';
import { act, fireEvent, mockDelay, render, vi } from '@tdesign/internal-tests';

import ConfigProvider from '../../config-provider';
import { Table } from '..';

import type { PrimaryTableProps } from '../interface';

const ALL_KEYS = ['name', 'age', 'city'];
const COLUMNS = ALL_KEYS.map((key) => ({ colKey: key, title: key }));
const DATA = [{ id: 1, name: 'Tom', age: 18, city: 'Shenzhen' }];

function ControllerTable(props: Partial<PrimaryTableProps>) {
  return <Table rowKey="id" data={DATA} columns={COLUMNS} columnController={{ placement: 'top-right' }} {...props} />;
}

function getHeaders(container: HTMLElement) {
  return [...container.querySelectorAll('thead th')].map((th) => th.textContent);
}

// 关闭后的弹窗不会立即移除，最后一个才是当前弹窗
function getDialog() {
  return [...document.querySelectorAll<HTMLElement>('.t-dialog__ctx')].pop();
}

function getOptionKeys() {
  return [...getDialog().querySelectorAll<HTMLInputElement>('.t-checkbox-group input')].map((input) => input.value);
}

function getCheckedKeys() {
  return [...getDialog().querySelectorAll<HTMLInputElement>('.t-checkbox-group .t-is-checked input')].map(
    (input) => input.value,
  );
}

// 弹窗的显示、更新和关闭都在 requestAnimationFrame 中执行
async function click(element: Element) {
  fireEvent.click(element);
  await act(() => mockDelay(50));
}

const openDialog = (container: HTMLElement) =>
  click(container.querySelector('.t-table__column-controller-trigger button'));
const toggleColumn = (key: string) => click(getDialog().querySelector(`input[value="${key}"]`));
const confirmDialog = () => click(getDialog().querySelector('.t-dialog__confirm'));
const cancelDialog = () => click(getDialog().querySelector('.t-dialog__cancel'));

describe('Table columnController', () => {
  describe('props', () => {
    it('columnController checks every column without displayColumns or defaultDisplayColumns', async () => {
      const { container } = render(<ControllerTable />);
      await openDialog(container);
      expect(getCheckedKeys()).toEqual(ALL_KEYS);

      await confirmDialog();
      expect(getHeaders(container)).toEqual(ALL_KEYS);
    });

    it('columnController checks columns loaded after mount', async () => {
      const { container, rerender } = render(<ControllerTable columns={[]} />);
      rerender(<ControllerTable />);
      await openDialog(container);
      expect(getCheckedKeys()).toEqual(ALL_KEYS);
    });

    it('defaultDisplayColumns[array<string>]', async () => {
      const { container } = render(<ControllerTable defaultDisplayColumns={['name', 'age']} />);
      await openDialog(container);
      expect(getCheckedKeys()).toEqual(['name', 'age']);

      await toggleColumn('age');
      await confirmDialog();
      expect(getHeaders(container)).toEqual(['name']);

      await openDialog(container);
      expect(getCheckedKeys()).toEqual(['name']);
    });
  });

  describe('events', () => {
    it.each([
      ['uncontrolled', undefined],
      ['controlled', ALL_KEYS],
    ])('onColumnChange uses the latest callback with %s displayColumns', async (_, displayColumns) => {
      const counts: number[] = [];
      function CountTable() {
        const [count, setCount] = useState(0);
        return (
          <ControllerTable
            {...(displayColumns ? { displayColumns } : {})}
            onColumnChange={() => {
              counts.push(count);
              setCount(count + 1);
            }}
          />
        );
      }
      const { container } = render(<CountTable />);
      await openDialog(container);
      await toggleColumn('name');
      await toggleColumn('age');
      expect(counts).toEqual([0, 1]);
    });

    it('onDisplayColumnsChange', async () => {
      const onDisplayColumnsChange = vi.fn();
      const { container } = render(<ControllerTable onDisplayColumnsChange={onDisplayColumnsChange} />);
      await openDialog(container);
      await toggleColumn('age');
      expect(onDisplayColumnsChange).not.toHaveBeenCalled();

      await confirmDialog();
      expect(onDisplayColumnsChange).toHaveBeenCalledTimes(1);
      expect(onDisplayColumnsChange).toHaveBeenLastCalledWith(['name', 'city']);
    });
  });

  describe('scenarios', () => {
    it('keeps unconfirmed selections when the parent re-renders', async () => {
      function RerenderTable() {
        const [count, setCount] = useState(ALL_KEYS.length);
        return (
          <ControllerTable bottomContent={`${count}`} onColumnChange={({ columns }) => setCount(columns.length)} />
        );
      }
      const { container } = render(<RerenderTable />);
      await openDialog(container);
      await toggleColumn('age');
      expect(getCheckedKeys()).toEqual(['name', 'city']);
      await toggleColumn('city');
      expect(getCheckedKeys()).toEqual(['name']);
    });

    it('keeps unconfirmed selections when controlled displayColumns is recreated on every render', async () => {
      function InlineTable() {
        const [count, setCount] = useState(ALL_KEYS.length);
        return (
          <ControllerTable
            displayColumns={['name', 'age', 'city']}
            bottomContent={`${count}`}
            onColumnChange={({ columns }) => setCount(columns.length)}
          />
        );
      }
      const { container } = render(<InlineTable />);
      await openDialog(container);
      await toggleColumn('age');
      expect(getCheckedKeys()).toEqual(['name', 'city']);
    });

    it('checks columns loaded while the dialog is visible', async () => {
      const props = { columnControllerVisible: true };
      const { container, rerender } = render(<ControllerTable {...props} columns={[]} />);
      await act(() => mockDelay(50));
      expect(getOptionKeys()).toEqual([]);

      rerender(<ControllerTable {...props} />);
      await act(() => mockDelay(50));
      expect(getCheckedKeys()).toEqual(ALL_KEYS);

      await confirmDialog();
      expect(getHeaders(container)).toEqual(ALL_KEYS);
    });

    it('checks columns added after opening and keeps unconfirmed selections', async () => {
      const { container, rerender } = render(<ControllerTable />);
      await openDialog(container);
      await toggleColumn('age');
      rerender(<ControllerTable columns={[...COLUMNS, { colKey: 'job', title: 'job' }]} />);
      await act(() => mockDelay(50));
      expect(getOptionKeys()).toEqual([...ALL_KEYS, 'job']);
      expect(getCheckedKeys()).toEqual(['name', 'city', 'job']);

      await confirmDialog();
      expect(getHeaders(container)).toEqual(['name', 'city', 'job']);
    });

    it('does not duplicate selections when columns are reloaded while the dialog is open', async () => {
      const onDisplayColumnsChange = vi.fn();
      const props = { onDisplayColumnsChange };
      const { container, rerender } = render(<ControllerTable {...props} />);
      await openDialog(container);
      rerender(<ControllerTable {...props} columns={[]} />);
      rerender(<ControllerTable {...props} />);
      await confirmDialog();
      expect(onDisplayColumnsChange).toHaveBeenLastCalledWith(ALL_KEYS);
    });

    it('updates dialog text when the locale changes', async () => {
      const renderTable = (text: string) => (
        <ConfigProvider
          globalConfig={{
            table: {
              columnConfigTitleText: text,
              columnConfigDescriptionText: text,
            },
          }}
        >
          <ControllerTable />
        </ConfigProvider>
      );
      const { container, rerender } = render(renderTable('before'));
      await openDialog(container);
      rerender(renderTable('after'));
      await act(() => mockDelay(50));
      expect(getDialog().querySelector('.t-dialog__header')).toHaveTextContent('after');
      expect(getDialog().querySelector('.t-table__column-controller-desc')).toHaveTextContent('after');
    });

    it.each([
      ['uncontrolled', false],
      ['controlled', true],
    ])('discards cancelled selections when %s columnControllerVisible reopens the dialog', async (_, isControlled) => {
      function ExternalTable() {
        const [visible, setVisible] = useState(false);
        const [displayColumns, setDisplayColumns] = useState<PrimaryTableProps['displayColumns']>(ALL_KEYS);
        return (
          <>
            <button id="open" onClick={() => setVisible(true)} />
            <ControllerTable
              columnController={{ hideTriggerButton: true }}
              columnControllerVisible={visible}
              onColumnControllerVisibleChange={setVisible}
              {...(isControlled
                ? {
                    displayColumns,
                    onDisplayColumnsChange: setDisplayColumns,
                  }
                : {})}
            />
          </>
        );
      }
      const { container } = render(<ExternalTable />);
      const open = () => click(container.querySelector('#open'));

      await open();
      await toggleColumn('age');
      await confirmDialog();
      expect(getHeaders(container)).toEqual(['name', 'city']);

      await open();
      await toggleColumn('city');
      await cancelDialog();
      expect(getHeaders(container)).toEqual(['name', 'city']);

      await open();
      expect(getCheckedKeys()).toEqual(['name', 'city']);
      await confirmDialog();
      expect(getHeaders(container)).toEqual(['name', 'city']);
    });
  });
});
