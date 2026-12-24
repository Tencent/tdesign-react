import React, { useLayoutEffect, useRef, useState } from 'react';
import { act, fireEvent, mockDelay, mockElementSizes, render, vi } from '@tdesign/internal-tests';

import { EnhancedTable } from '..';

import type { EnhancedTableProps } from '..';
import type { EnhancedTableRef } from '../interface';

const data = [
  {
    key: '0',
    name: '0',
    children: [
      { key: '0-0', name: '0-0' },
      { key: '0-1', name: '0-1' },
    ],
  },
  {
    key: 2,
    name: '2',
    children: [
      { key: 20, name: '20' },
      { key: 21, name: '21' },
    ],
  },
  { key: 1, name: '1' },
];
const columns = [{ colKey: 'name', title: 'name' }];

const getTreeData = (version = 0, rootCount = 3) =>
  Array.from({ length: rootCount }, (_, i) => ({
    key: `${i}`,
    name: `${i}@${version}`,
    children: [{ key: `${i}-0`, name: `${i}-0@${version}` }],
  }));

const getRowTexts = (container: HTMLElement) => [...container.querySelectorAll('tbody tr')].map((tr) => tr.textContent);

const renderTreeTable = (props: Partial<EnhancedTableProps> = {}) => {
  const ref = React.createRef<EnhancedTableRef>();
  const getTable = (extra: Partial<EnhancedTableProps> = {}) => (
    <EnhancedTable ref={ref} rowKey="key" data={[]} columns={columns} tree={{}} {...props} {...extra} />
  );
  const { container, rerender } = render(getTable());
  return {
    ref,
    container,
    update: (extra: Partial<EnhancedTableProps>) => rerender(getTable(extra)),
  };
};

describe('EnhancedTable', () => {
  describe('props', () => {
    it('defaultExpandedTreeNodes[array<string | number>]', () => {
      const { container } = render(
        <EnhancedTable rowKey="key" data={data} columns={columns} tree={{}} defaultExpandedTreeNodes={['0', 2]} />,
      );
      const rows = [...container.querySelectorAll('tbody tr')].map((tr) => tr.textContent);
      expect(rows).toEqual(['0', '0-0', '0-1', '2', '20', '21', '1']);
    });

    it('defaultSelectedRowKeys[array<string | number>]', () => {
      const { container } = render(
        <EnhancedTable rowKey="key" data={data} columns={columns} tree={{}} defaultSelectedRowKeys={['0', 2]} />,
      );
      const rows = [...container.querySelectorAll('tbody tr')].map((tr) => tr.textContent);
      expect(rows).toEqual(['0', '2', '1']);
    });
  });

  describe('instanceFunctions', () => {
    it('expandAll and foldAll keep root nodes added by appendTo', () => {
      const { ref, container } = renderTreeTable({ data: getTreeData() });
      act(() => ref.current.appendTo('', { key: 'new', name: 'new' }));

      act(() => ref.current.expandAll());
      expect(getRowTexts(container)).toEqual(['0@0', '0-0@0', '1@0', '1-0@0', '2@0', '2-0@0', 'new']);

      act(() => ref.current.foldAll());
      expect(getRowTexts(container)).toEqual(['0@0', '1@0', '2@0', 'new']);
    });

    it('expandAll expands children of nodes added by instance functions', () => {
      const { ref, container } = renderTreeTable({
        data: [{ key: 'lazy', name: 'lazy', children: true }],
      });
      act(() => {
        ref.current.setData('lazy', {
          key: 'lazy',
          name: 'lazy',
          children: [{ key: 'lazy-0', name: 'lazy-0' }],
        });
        ref.current.appendTo('', {
          key: 'a',
          name: 'a',
          children: [{ key: 'a-0', name: 'a-0' }],
        });
        ref.current.insertAfter('a', {
          key: 'b',
          name: 'b',
          children: [{ key: 'b-0', name: 'b-0' }],
        });
      });

      act(() => ref.current.expandAll());
      expect(getRowTexts(container)).toEqual(['lazy', 'lazy-0', 'a', 'a-0', 'b', 'b-0']);
    });

    it('foldAll works with children modified by instance functions', () => {
      const { ref, container } = renderTreeTable({
        data: getTreeData(0, 2),
        defaultExpandedTreeNodes: ['0'],
      });
      act(() => {
        ref.current.setData('0', { key: '0', name: 'lazy', children: true });
        ref.current.setData('1', {
          key: '1',
          name: '1',
          children: [{ key: 'new', name: 'new' }],
        });
        ref.current.appendTo('', {
          key: 'a',
          name: 'a',
          children: [{ key: 'a-0', name: 'a-0' }],
        });
      });

      act(() => ref.current.foldAll());
      expect(getRowTexts(container)).toEqual(['lazy', '1', 'a']);

      act(() => ref.current.expandAll());
      expect(getRowTexts(container)).toEqual(['lazy', '1', 'new', 'a', 'a-0']);
    });

    it('appendTo keeps every root node when called twice in one batch', () => {
      const { ref, container } = renderTreeTable({ data: getTreeData(0, 1) });
      act(() => {
        ref.current.appendTo('', { key: 'a', name: 'a' });
        ref.current.appendTo('', { key: 'b', name: 'b' });
      });
      expect(getRowTexts(container)).toEqual(['0@0', 'a', 'b']);
    });
  });

  describe('scenarios', () => {
    describe('data and expandedTreeNodes', () => {
      it('changing expandedTreeNodes keeps nodes modified by instance functions', () => {
        const tableData = getTreeData();
        const { ref, container, update } = renderTreeTable({
          data: tableData,
          expandedTreeNodes: [],
        });
        act(() => {
          ref.current.remove('0');
          ref.current.appendTo('', { key: 'new', name: 'new' });
        });

        update({ expandedTreeNodes: ['1'] });
        expect(getRowTexts(container)).toEqual(['1@0', '1-0@0', '2@0', 'new']);
        update({ expandedTreeNodes: ['2'] });
        expect(getRowTexts(container)).toEqual(['1@0', '2@0', '2-0@0', 'new']);
        update({ expandedTreeNodes: [] });
        expect(getRowTexts(container)).toEqual(['1@0', '2@0', 'new']);
      });

      it('changing expandedTreeNodes keeps data set by resetData', () => {
        const { ref, container, update } = renderTreeTable({
          data: getTreeData(),
          expandedTreeNodes: [],
        });
        act(() => ref.current.resetData(getTreeData(1)));

        update({ expandedTreeNodes: ['0'] });
        expect(getRowTexts(container)).toEqual(['0@1', '0-0@1', '1@1', '2@1']);
      });

      it('children appended to a collapsed node are visible once it is expanded', () => {
        const { ref, container, update } = renderTreeTable({
          data: getTreeData(0, 1),
          expandedTreeNodes: [],
        });
        act(() => ref.current.appendTo('0', { key: 'new', name: 'new' }));

        update({ expandedTreeNodes: ['0'] });
        expect(getRowTexts(container)).toEqual(['0@0', '0-0@0', 'new']);
      });

      it('changing expandedTreeNodes works after an expanded node is reset to lazy loading', () => {
        const { ref, container, update } = renderTreeTable({
          data: getTreeData(0, 2),
          expandedTreeNodes: ['0'],
        });
        act(() => ref.current.setData('0', { key: '0', name: 'lazy', children: true }));

        update({ expandedTreeNodes: ['0', '1'] });
        expect(getRowTexts(container)).toEqual(['lazy', '1@0', '1-0@0']);
      });

      it('rowKey and expandedTreeNodes can be changed together', () => {
        const { container, update } = renderTreeTable({
          data: [
            {
              key: '0',
              id: 'a',
              name: 'a',
              children: [{ key: '0-0', id: 'a-0', name: 'a-0' }],
            },
          ],
          expandedTreeNodes: [],
        });
        update({ rowKey: 'id', expandedTreeNodes: ['a'] });
        expect(getRowTexts(container)).toEqual(['a', 'a-0']);
      });

      it('new data always replaces nodes modified by instance functions', () => {
        const { ref, container, update } = renderTreeTable({
          data: getTreeData(),
          expandedTreeNodes: [],
        });
        act(() => ref.current.insertAfter('0', { key: 'new', name: 'new' }));
        update({ data: getTreeData(1), expandedTreeNodes: ['0'] });
        expect(getRowTexts(container)).toEqual(['0@1', '0-0@1', '1@1', '2@1']);

        act(() => ref.current.appendTo('', { key: 'new', name: 'new' }));
        // 内容与上一次相同，但属于新的数据
        update({ data: getTreeData(1) });
        expect(getRowTexts(container)).toEqual(['0@1', '1@1', '2@1']);
      });

      it('expandedTreeNodes works when tree is enabled after mount', () => {
        const tableData = getTreeData();
        const { container, update } = renderTreeTable({
          data: tableData,
          tree: undefined,
        });
        update({ tree: {}, expandedTreeNodes: ['0'] });
        expect(getRowTexts(container)).toEqual(['0@0', '0-0@0', '1@0', '2@0']);
      });

      it('data with fewer rows and new row-select column does not throw on synchronous re-render', () => {
        const setDataRef: {
          current?: (value: ReturnType<typeof getTreeData>) => void;
        } = {};

        function InlineColumnsTable() {
          const [tableData, setTableData] = useState(() => getTreeData());
          const [, setCount] = useState(0);
          const isMounted = useRef(false);
          setDataRef.current = setTableData;

          useLayoutEffect(() => {
            if (isMounted.current) setCount((count) => count + 1);
            isMounted.current = true;
          }, [tableData]);

          return (
            <EnhancedTable
              rowKey="key"
              data={tableData}
              columns={[{ colKey: 'row-select', type: 'multiple' }, ...columns]}
              tree={{}}
            />
          );
        }

        const { container } = render(<InlineColumnsTable />);
        act(() => setDataRef.current(getTreeData(1, 2)));
        expect(getRowTexts(container)).toEqual(['0@1', '1@1']);
      });
    });

    describe('select', () => {
      const TEnhancedTable = ({
        checkStrictly = false,
        defaultSelectedRowKeys = [],
        onSelectChange = vi.fn(),
      }: {
        checkStrictly?: boolean;
        defaultSelectedRowKeys?: string[];
        onSelectChange?: ReturnType<typeof vi.fn>;
      }) => {
        interface TreeRow {
          key: string;
          disabled?: boolean;
          children?: TreeRow[];
        }

        const selectColumns = [
          {
            colKey: 'row-select',
            type: 'multiple' as const,
            disabled: ({ row }: { row: TreeRow }) => row.disabled === true,
          },
          { colKey: 'key', title: 'Key' },
        ];

        function getSelectTreeData() {
          const selectTreeData: TreeRow[] = [];

          for (let i = 0; i <= 2; i++) {
            const parentItem: TreeRow = {
              key: `${i}`,
              children: [],
            };

            for (let j = 0; j <= 2; j++) {
              const childItem: TreeRow = {
                key: `${i}-${j}`,
                children: [],
              };

              for (let k = 0; k <= 2; k++) {
                childItem.children.push({
                  key: `${i}-${j}-${k}`,
                });
              }

              parentItem.children.push(childItem);
            }

            selectTreeData.push(parentItem);
          }

          return selectTreeData;
        }

        function getSelectTreeDataWithDisabled() {
          const selectTreeData = getSelectTreeData();
          selectTreeData[1].children[1].children[0].disabled = true;
          return selectTreeData;
        }

        return (
          <EnhancedTable
            rowKey="key"
            data={getSelectTreeDataWithDisabled()}
            columns={selectColumns}
            defaultSelectedRowKeys={defaultSelectedRowKeys}
            onSelectChange={onSelectChange}
            tree={{
              checkStrictly,
            }}
          />
        );
      };

      it('select-all and disabled descendants produce an indeterminate selection', async () => {
        const onSelectChange = vi.fn();

        const { container } = render(<TEnhancedTable onSelectChange={onSelectChange} />);

        const selectAllCheckbox = container.querySelector('th[data-colkey="row-select"] .t-checkbox');

        expect(selectAllCheckbox).not.toHaveClass('t-is-checked');
        expect(selectAllCheckbox).not.toHaveClass('t-is-indeterminate');

        await fireEvent.click(selectAllCheckbox);
        const selectedKeys = onSelectChange.mock.calls[0][0];

        expect(selectAllCheckbox).toHaveClass('t-is-indeterminate');
        expect(selectedKeys).toHaveLength(38);
        expect(selectedKeys).not.toContain('1-1-0');
      });

      it('defaultSelectedRowKeys preserves disabled descendants across select-all changes', async () => {
        const onSelectChange = vi.fn();

        const { container } = render(
          <TEnhancedTable defaultSelectedRowKeys={['1-1-0']} onSelectChange={onSelectChange} />,
        );

        const selectAllCheckbox = container.querySelector('th[data-colkey="row-select"] .t-checkbox');

        expect(selectAllCheckbox).toHaveClass('t-is-indeterminate');

        await fireEvent.click(selectAllCheckbox);

        const selectedKeys = onSelectChange.mock.calls[0][0];

        expect(selectAllCheckbox).toHaveClass('t-is-checked');
        expect(selectedKeys).toHaveLength(39);
        expect(selectedKeys).toContain('1-1-0');

        onSelectChange.mockClear();
        await fireEvent.click(selectAllCheckbox);

        const afterUncheck = onSelectChange.mock.calls[0][0];

        expect(afterUncheck).toEqual(['1-1-0']);
        expect(selectAllCheckbox).toHaveClass('t-is-indeterminate');
      });

      it('tree.checkStrictly controls parent and descendant selection propagation', async () => {
        const onLooseSelectChange = vi.fn();
        const { container: looseContainer } = render(
          <TEnhancedTable defaultSelectedRowKeys={['1-1-0']} onSelectChange={onLooseSelectChange} />,
        );

        const looseRows = looseContainer.querySelectorAll('tr.t-table-tr--level-0');
        const looseParentCheckbox = looseRows[1].querySelector('.t-checkbox');

        expect(looseParentCheckbox).toHaveClass('t-is-indeterminate');

        await fireEvent.click(looseParentCheckbox);

        const selectedKeys = onLooseSelectChange.mock.calls[0][0];

        expect(looseParentCheckbox).toHaveClass('t-is-checked');
        expect(selectedKeys).toContain('1');
        expect(selectedKeys).toContain('1-1-0');
        expect(selectedKeys).toHaveLength(13);

        onLooseSelectChange.mockClear();
        await fireEvent.click(looseParentCheckbox);

        expect(onLooseSelectChange).toHaveBeenCalledWith(['1-1-0'], expect.any(Object));

        const onStrictSelectChange = vi.fn();
        const { container: strictContainer } = render(
          <TEnhancedTable defaultSelectedRowKeys={['1-1-0']} onSelectChange={onStrictSelectChange} checkStrictly />,
        );
        const strictRows = strictContainer.querySelectorAll('tr.t-table-tr--level-0');

        const strictParentCheckbox = strictRows[1].querySelector('.t-checkbox');
        expect(strictParentCheckbox).not.toHaveClass('t-is-indeterminate');
        expect(strictParentCheckbox).not.toHaveClass('t-is-checked');

        await fireEvent.click(strictParentCheckbox);
        expect(onStrictSelectChange).toHaveBeenCalledWith(expect.arrayContaining(['1-1-0', '1']), expect.any(Object));

        const childCheckbox = strictRows[2].querySelector('.t-checkbox');
        onStrictSelectChange.mockClear();
        await fireEvent.click(childCheckbox);
        expect(onStrictSelectChange).toHaveBeenCalledWith(
          expect.arrayContaining(['1-1-0', '1', '2']),
          expect.any(Object),
        );
      });
    });

    it('expandedTreeNodes and virtual scroll reveal children without changing scroll position', async () => {
      const VIRTUAL_ROW_HEIGHT = 40;
      const TABLE_HEIGHT = 400;
      const ROOT_COUNT = 150;
      const BUFFER_SIZE = 5;

      function getVirtualTreeData(rootCount = 150, childrenPerRoot = 3) {
        return Array.from({ length: rootCount }, (_, i) => ({
          key: `${i}`,
          name: `root-${i}`,
          children: Array.from({ length: childrenPerRoot }, (_, j) => ({
            key: `${i}-${j}`,
            name: `child-${i}-${j}`,
          })),
        }));
      }

      function ControlledVirtualTreeTable() {
        const [expandedTreeNodes, setExpandedTreeNodes] = useState<Array<string | number>>([]);
        const [data] = useState(() => getVirtualTreeData(ROOT_COUNT));

        return (
          <EnhancedTable
            rowKey="key"
            data={data}
            columns={[{ colKey: 'name', title: 'Name' }]}
            height={TABLE_HEIGHT}
            scroll={{
              type: 'virtual',
              rowHeight: VIRTUAL_ROW_HEIGHT,
              bufferSize: BUFFER_SIZE,
              threshold: 20,
            }}
            tree={{ treeNodeColumnIndex: 0 }}
            expandedTreeNodes={expandedTreeNodes}
            onExpandedTreeNodesChange={setExpandedTreeNodes}
          />
        );
      }

      const restoreMock = mockElementSizes([
        {
          selector: '.t-table__content',
          height: TABLE_HEIGHT,
          width: 800,
          clientHeight: TABLE_HEIGHT,
          scrollHeight: ROOT_COUNT * VIRTUAL_ROW_HEIGHT,
        },
        { selector: 'tr', height: VIRTUAL_ROW_HEIGHT, width: 800 },
      ]);

      try {
        const { container } = render(<ControlledVirtualTreeTable />);
        const scrollElement = container.querySelector('.t-table__content') as HTMLElement;
        scrollElement.scrollTop = 0;

        await act(async () => {
          await mockDelay(20);
        });

        const scrollTop = VIRTUAL_ROW_HEIGHT * 20;
        await act(async () => {
          scrollElement.scrollTop = scrollTop;
          fireEvent.scroll(scrollElement);
          await mockDelay(20);
        });

        const visibleRoots = Array.from(container.querySelectorAll('tr.t-table-tr--level-0'));
        expect(visibleRoots.length).toBeGreaterThan(1);

        const targetRoot =
          visibleRoots.find((row) => row.textContent?.includes('root-29')) || visibleRoots[visibleRoots.length - 2];
        const rootKey = targetRoot.textContent?.match(/root-(\d+)/)?.[1];
        expect(rootKey).toBeTruthy();

        const expandIcon = targetRoot.querySelector('.t-table__tree-op-icon');
        expect(expandIcon).toBeTruthy();

        await act(async () => {
          fireEvent.click(expandIcon);
          await mockDelay(20);
          scrollElement.scrollTop = scrollTop + 1;
          fireEvent.scroll(scrollElement);
          await mockDelay(20);
        });

        expect(container.querySelectorAll('tr.t-table-tr--level-1').length).toBeGreaterThan(0);
        expect(container.textContent).toContain(`child-${rootKey}-0`);
        expect(scrollElement.scrollTop).toBe(scrollTop + 1);
      } finally {
        restoreMock();
      }
    });
  });
});
