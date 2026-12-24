import React, { useState } from 'react';
import { act, fireEvent, mockDelay, render, vi } from '@tdesign/internal-tests';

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
