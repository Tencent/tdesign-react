import React, { useState } from 'react';
import { fireEvent, mockElementSizes, render, vi, waitFor } from '@tdesign/internal-tests';

import { EnhancedTable, Table } from '..';

import type { PrimaryTableProps } from '../interface';
import type { PrimaryTableCol, TableSort } from '../type';

const data = [
  { id: 1, name: 'B', quantity: 20 },
  { id: 2, name: 'A', quantity: 30 },
  { id: 3, name: 'C', quantity: 10 },
];

const columns: PrimaryTableCol[] = [
  {
    colKey: 'name',
    title: '名称',
    sorter: (a, b) => a.name.localeCompare(b.name),
  },
  {
    colKey: 'quantity',
    title: '销量',
    sortType: 'desc',
    sorter: (a, b) => a.quantity - b.quantity,
  },
  { colKey: 'id', title: '编号' },
];

function renderTable(props: Partial<PrimaryTableProps> = {}) {
  const Demo = () => {
    const [tableData, setTableData] = useState<PrimaryTableProps['data']>(data);
    return (
      <Table rowKey="id" columns={columns} data={tableData} onDataChange={setTableData} sortMode="toggle" {...props} />
    );
  };
  const { container } = render(<Demo />);
  const getTh = (colKey: string) => container.querySelector<HTMLElement>(`th[data-colkey="${colKey}"]`);
  return {
    container,
    getTh,
    getIcons: (colKey: string) => getTh(colKey).querySelectorAll('.t-table__sort-icon'),
    getNames: () => Array.from(container.querySelectorAll('tbody tr')).map((tr) => tr.children[0].textContent),
  };
}

describe('Table', () => {
  describe('props', () => {
    test('sortMode[separate]', () => {
      const onSortChange = vi.fn();
      const { getIcons } = renderTable({
        sortMode: undefined,
        onSortChange,
      });

      // 再次点击同一图标取消排序
      expect(getIcons('name')).toHaveLength(2);
      fireEvent.click(getIcons('name')[0]);
      expect(onSortChange.mock.lastCall[0]).toEqual({
        sortBy: 'name',
        descending: false,
      });
      fireEvent.click(getIcons('name')[0]);
      expect(onSortChange.mock.lastCall[0]).toBeUndefined();
    });

    test('sortMode[toggle]', () => {
      const { getTh, getIcons, getNames } = renderTable();

      // 未排序：仅一个图标，方向为首次点击的方向
      expect(getIcons('name')).toHaveLength(1);
      expect(getIcons('name')[0]).toHaveClass('t-table-sort-asc');
      expect(getIcons('quantity')[0]).toHaveClass('t-table-sort-desc');
      expect(getIcons('quantity')[0]).not.toHaveClass('t-table__sort-icon--active');

      // 点击列头的其他位置不排序
      fireEvent.click(getTh('quantity'));
      fireEvent.click(getTh('quantity').querySelector('.t-table__cell--title'));
      expect(getNames()).toEqual(['B', 'A', 'C']);

      // 首次点击使用 sortType 指定的方向
      fireEvent.click(getIcons('quantity')[0]);
      expect(getNames()).toEqual(['A', 'B', 'C']);
      expect(getIcons('quantity')[0]).toHaveClass('t-table-sort-desc', 't-table__sort-icon--active');

      // 再次点击切换方向，图标随之改变并保持激活
      fireEvent.click(getIcons('quantity')[0]);
      expect(getNames()).toEqual(['C', 'B', 'A']);
      expect(getIcons('quantity')).toHaveLength(1);
      expect(getIcons('quantity')[0]).toHaveClass('t-table-sort-asc', 't-table__sort-icon--active');
      expect(getIcons('quantity')[0]).toHaveClass('t-negative-rotate-180');

      // 第三次点击仍为切换，不取消排序
      fireEvent.click(getIcons('quantity')[0]);
      expect(getIcons('quantity')[0]).toHaveClass('t-table-sort-desc', 't-table__sort-icon--active');

      // 切换到其他列后，原列恢复为首次点击的方向
      fireEvent.click(getIcons('quantity')[0]);
      fireEvent.click(getIcons('name')[0]);
      expect(getIcons('name')[0]).toHaveClass('t-table-sort-asc', 't-table__sort-icon--active');
      expect(getIcons('quantity')[0]).toHaveClass('t-table-sort-desc');
      expect(getIcons('quantity')[0]).not.toHaveClass('t-table__sort-icon--active');
    });

    test('sortMode[toggle] and multipleSort', () => {
      const onSortChange = vi.fn();
      const { getIcons } = renderTable({
        multipleSort: true,
        onSortChange,
      });

      expect(getIcons('name')).toHaveLength(2);
      fireEvent.click(getIcons('name')[0]);
      fireEvent.click(getIcons('name')[0]);
      expect(onSortChange.mock.lastCall[0]).toEqual([]);
    });
  });

  describe('events', () => {
    test('onSortChange is triggered once per click with sortMode[toggle]', () => {
      const onSortChange = vi.fn();
      const onChange = vi.fn();
      const { getIcons } = renderTable({ onSortChange, onChange });

      fireEvent.click(getIcons('quantity')[0]);
      expect(onSortChange).toHaveBeenCalledTimes(1);
      expect(onSortChange.mock.lastCall[0]).toEqual({
        sortBy: 'quantity',
        descending: true,
      });
      expect(onSortChange.mock.lastCall[1].col.colKey).toBe('quantity');
      expect(onSortChange.mock.lastCall[1].currentDataSource.map((row) => row.id)).toEqual([2, 1, 3]);

      fireEvent.click(getIcons('quantity')[0]);
      expect(onSortChange).toHaveBeenCalledTimes(2);
      expect(onSortChange.mock.lastCall[0]).toEqual({
        sortBy: 'quantity',
        descending: false,
      });
      expect(onChange).toHaveBeenCalledTimes(2);
    });
  });

  describe('scenarios', () => {
    test('controlled sort with remote data', () => {
      const onSortChange = vi.fn();
      const Demo = () => {
        const [sort, setSort] = useState<TableSort>({
          sortBy: 'quantity',
          descending: false,
        });
        return (
          <Table
            rowKey="id"
            data={data}
            columns={[
              {
                colKey: 'quantity',
                title: '销量',
                sorter: true,
                sortType: 'desc',
              },
            ]}
            sortMode="toggle"
            sort={sort}
            onSortChange={(val) => {
              onSortChange(val);
              setSort(val);
            }}
          />
        );
      };
      const { container } = render(<Demo />);
      const getIcon = () => container.querySelector('.t-table__sort-icon');
      expect(getIcon()).toHaveClass('t-table-sort-asc', 't-table__sort-icon--active');

      fireEvent.click(getIcon());
      expect(onSortChange.mock.lastCall[0]).toEqual({
        sortBy: 'quantity',
        descending: true,
      });
      expect(getIcon()).toHaveClass('t-table-sort-desc', 't-table__sort-icon--active');
    });

    test('affixed header toggles with the latest sort', async () => {
      const resetElementMock = mockElementSizes([
        {
          selector: '*',
          width: 600,
          height: 200,
          clientWidth: 600,
          clientHeight: 200,
        },
      ]);
      const onSortChange = vi.fn();
      const { container } = renderTable({
        onSortChange,
        maxHeight: 200,
        scroll: { type: 'virtual', threshold: 1 },
        headerAffixedTop: true,
      });
      const getIcon = () =>
        container.querySelector<HTMLElement>(
          '.t-table__affixed-header-elm th[data-colkey="quantity"] .t-table__sort-icon',
        );

      await waitFor(() => expect(getIcon()).toBeTruthy());
      [true, false, true].forEach((descending) => {
        fireEvent.click(getIcon());
        expect(onSortChange.mock.lastCall[0]).toEqual({
          sortBy: 'quantity',
          descending,
        });
        expect(getIcon()).toHaveClass(
          descending ? 't-table-sort-desc' : 't-table-sort-asc',
          't-table__sort-icon--active',
        );
      });
      resetElementMock();
    });

    test('nested headers and EnhancedTable', () => {
      const onSortChange = vi.fn();
      const { container } = render(
        <EnhancedTable
          rowKey="id"
          data={data}
          columns={[{ colKey: 'group', title: '分组', children: columns }]}
          sortMode="toggle"
          onSortChange={onSortChange}
        />,
      );
      expect(container.querySelector('th[data-colkey="group"] .t-table__sort-icon')).toBeNull();
      fireEvent.click(container.querySelector('th[data-colkey="quantity"] .t-table__sort-icon'));
      expect(onSortChange.mock.lastCall[0]).toEqual({
        sortBy: 'quantity',
        descending: true,
      });
    });
  });
});
