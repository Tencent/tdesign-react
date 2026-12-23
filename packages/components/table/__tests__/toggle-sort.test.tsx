import React, { useState } from 'react';
import { act, fireEvent, mockDelay, mockElementSizes, render, vi, waitFor } from '@tdesign/internal-tests';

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
      const { getTh, getIcons } = renderTable({
        sortMode: undefined,
        onSortChange,
      });

      // 点击列头不排序；再次点击同一图标取消排序
      fireEvent.click(getTh('name'));
      expect(onSortChange).not.toHaveBeenCalled();
      expect(getTh('name')).not.toHaveClass('t-table__th--sort-toggle');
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
      expect(getTh('id')).not.toHaveClass('t-table__th--sort-toggle');

      // 首次点击使用 sortType 指定的方向
      fireEvent.click(getTh('quantity'));
      expect(getNames()).toEqual(['A', 'B', 'C']);
      expect(getIcons('quantity')[0]).toHaveClass('t-table-sort-desc', 't-table__sort-icon--active');

      // 再次点击切换方向，图标随之改变并保持激活
      fireEvent.click(getTh('quantity'));
      expect(getNames()).toEqual(['C', 'B', 'A']);
      expect(getIcons('quantity')).toHaveLength(1);
      expect(getIcons('quantity')[0]).toHaveClass('t-table-sort-asc', 't-table__sort-icon--active');
      expect(getIcons('quantity')[0]).toHaveClass('t-negative-rotate-180');

      // 第三次点击仍为切换，不取消排序
      fireEvent.click(getTh('quantity'));
      expect(getIcons('quantity')[0]).toHaveClass('t-table-sort-desc', 't-table__sort-icon--active');

      // 切换到其他列后，原列恢复为首次点击的方向
      fireEvent.click(getTh('quantity'));
      fireEvent.click(getTh('name'));
      expect(getIcons('name')[0]).toHaveClass('t-table-sort-asc', 't-table__sort-icon--active');
      expect(getIcons('quantity')[0]).toHaveClass('t-table-sort-desc');
      expect(getIcons('quantity')[0]).not.toHaveClass('t-table__sort-icon--active');
    });

    test('sortMode[toggle] and multipleSort', () => {
      const onSortChange = vi.fn();
      const { getTh, getIcons } = renderTable({
        multipleSort: true,
        onSortChange,
      });

      fireEvent.click(getTh('name'));
      expect(onSortChange).not.toHaveBeenCalled();
      expect(getIcons('name')).toHaveLength(2);
    });

    test('sortMode[toggle] and columns[attrs/thClassName]', () => {
      const onClick = vi.fn();
      const onSortChange = vi.fn();
      const { container, getTh } = renderTable({
        onSortChange,
        columns: [
          {
            ...columns[0],
            thClassName: ['custom-th'],
            attrs: { onClick, 'data-test': 'name' },
          },
        ],
      });

      expect(getTh('name')).toHaveClass('custom-th', 't-table__th--sort-toggle');
      expect(getTh('name')).toHaveAttribute('data-test', 'name');
      fireEvent.click(getTh('name'));
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(onSortChange).toHaveBeenCalledTimes(1);

      // 单元格保留原有属性，点击不触发排序
      const td = container.querySelector('tbody td');
      expect(td).toHaveAttribute('data-test', 'name');
      fireEvent.click(td);
      expect(onSortChange).toHaveBeenCalledTimes(1);
    });
  });

  describe('events', () => {
    test('onSortChange is triggered once per click with sortMode[toggle]', () => {
      const onSortChange = vi.fn();
      const onChange = vi.fn();
      const { getTh, getIcons } = renderTable({ onSortChange, onChange });

      // 点击图标与点击列头等价，且不会重复触发
      fireEvent.click(getIcons('quantity')[0]);
      expect(onSortChange).toHaveBeenCalledTimes(1);
      expect(onSortChange.mock.lastCall[0]).toEqual({
        sortBy: 'quantity',
        descending: true,
      });
      expect(onSortChange.mock.lastCall[1].col.colKey).toBe('quantity');
      expect(onSortChange.mock.lastCall[1].currentDataSource.map((row) => row.id)).toEqual([2, 1, 3]);

      fireEvent.click(getTh('quantity'));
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

      fireEvent.click(container.querySelector('th'));
      expect(onSortChange.mock.lastCall[0]).toEqual({
        sortBy: 'quantity',
        descending: true,
      });
      expect(getIcon()).toHaveClass('t-table-sort-desc', 't-table__sort-icon--active');
    });

    test('clicking the filter icon or its popup does not sort', async () => {
      const onSortChange = vi.fn();
      const { getTh } = renderTable({
        onSortChange,
        columns: [
          {
            ...columns[0],
            filter: { type: 'single', list: [{ label: '选项 A', value: 'A' }] },
          },
        ],
      });

      fireEvent.click(getTh('name').querySelector('.t-table__filter-icon svg'));
      const popup = document.querySelector('.t-table__filter-pop-content');
      expect(popup).toBeInTheDocument();
      fireEvent.click(popup);
      await act(() => mockDelay(20));
      expect(onSortChange).not.toHaveBeenCalled();
    });

    test('pressing the column resize handle does not sort', async () => {
      const onSortChange = vi.fn();
      const { getTh } = renderTable({ onSortChange, resizable: true });
      const th = getTh('name');
      vi.spyOn(th, 'getBoundingClientRect').mockReturnValue({
        left: 0,
        right: 100,
        width: 100,
      } as DOMRect);

      fireEvent.mouseMove(th, { clientX: 98 });
      expect(th.style.cursor).toBe('col-resize');
      fireEvent.mouseDown(th, { clientX: 98 });
      fireEvent.mouseUp(th, { clientX: 98 });
      fireEvent.click(th);
      expect(onSortChange).not.toHaveBeenCalled();

      fireEvent.mouseMove(th, { clientX: 50 });
      fireEvent.mouseDown(th, { clientX: 50 });
      fireEvent.mouseUp(th, { clientX: 50 });
      fireEvent.click(th);
      expect(onSortChange).toHaveBeenCalledTimes(1);
      // 等待 THead 中 mousedown 的定时器执行完毕再卸载
      await act(() => mockDelay(20));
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
      const affixedTh = () =>
        container.querySelector<HTMLElement>('.t-table__affixed-header-elm th[data-colkey="quantity"]');

      await waitFor(() => expect(affixedTh()).toBeTruthy());
      [true, false, true].forEach((descending) => {
        fireEvent.click(affixedTh());
        expect(onSortChange.mock.lastCall[0]).toEqual({
          sortBy: 'quantity',
          descending,
        });
        expect(affixedTh().querySelector('.t-table__sort-icon')).toHaveClass(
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
      fireEvent.click(container.querySelector('th[data-colkey="group"]'));
      expect(onSortChange).not.toHaveBeenCalled();
      fireEvent.click(container.querySelector('th[data-colkey="quantity"]'));
      expect(onSortChange.mock.lastCall[0]).toEqual({
        sortBy: 'quantity',
        descending: true,
      });
    });
  });
});
