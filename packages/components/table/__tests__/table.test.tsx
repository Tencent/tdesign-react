import React, { useState } from 'react';
import {
  act,
  createEvent,
  fireEvent,
  mockDelay,
  mockElementSizes,
  mockResizeObserver,
  render,
  vi,
  waitFor,
} from '@tdesign/internal-tests';

import Dialog from '../../dialog';
import { Table } from '..';

import type { BaseTableProps, PrimaryTableProps } from '../interface';
import type { PrimaryTableCol, TableColumnFilter, TableRowData } from '../type';

type TestTableRow = TableRowData & {
  index: number;
  applicant: string;
  status: number;
  channel: string;
  detail: { email: string };
  matters: string;
  time: number;
  createTime: string;
};

type TableMountProps = Partial<BaseTableProps<TestTableRow>>;
type PaginationConfig = NonNullable<BaseTableProps['pagination']>;
type PaginationMountProps = TableMountProps & { pagination: PaginationConfig };

const MOUNT_COLUMNS: PrimaryTableCol<TestTableRow>[] = [
  { title: 'Index', colKey: 'index', className: 'table-test-column-index' },
  { title: 'Applicant', colKey: 'applicant' },
  { title: 'Time', colKey: 'createTime' },
];

function resolvePageSize(pagination: PaginationConfig): number {
  return pagination.pageSize ?? pagination.defaultPageSize ?? 10;
}

function getTableData(total = 5): TestTableRow[] {
  const tableData: TestTableRow[] = [];
  for (let i = 0; i < total; i++) {
    tableData.push({
      index: i + 1,
      applicant: ['贾明', '张三', '王芳'][i % 3],
      status: i % 3,
      channel: ['电子签署', '纸质签署', '纸质签署'][i % 3],
      detail: {
        email: ['w.cezkdudy@lhll.au', 'r.nmgw@peurezgn.sl', 'p.cumx@rampblpa.ru'][i % 3],
      },
      matters: ['宣传物料制作费用', 'algolia 服务报销', '相关周边制作费', '激励奖品快递费'][i % 4],
      time: [2, 3, 1, 4][i % 4],
      createTime: ['', '2022-02-01', '2022-03-01', '2022-04-01', '2022-05-01'][i % 4],
    });
  }
  return tableData;
}

function paginationTable(props: PaginationMountProps, options?: { remote?: boolean }) {
  const dataLength = options?.remote
    ? resolvePageSize(props.pagination)
    : (props.pagination.total ?? resolvePageSize(props.pagination));

  return <Table rowKey="index" data={getTableData(dataLength)} columns={MOUNT_COLUMNS} {...props} />;
}

const RESIZE_GROUP_COLUMNS = [
  { colKey: 'category', title: '普通列', width: 100 },
  {
    colKey: 'metrics',
    title: '分组表头',
    children: [
      { colKey: 'valueA', title: '子列 A', width: 100 },
      { colKey: 'valueB', title: '子列 B', width: 100 },
    ],
  },
];
const RESIZE_GROUP_DATA = [{ id: 1, category: '示例 A', valueA: 10, valueB: 20 }];

function fireColumnResizeMouseEvent(
  target: Element | Document,
  type: 'mouseMove' | 'mouseDown' | 'mouseUp',
  x: number,
  buttons = 0,
) {
  const event = createEvent[type](target, {
    button: 0,
    buttons,
    clientX: x,
    clientY: 20,
  });
  Object.defineProperties(event, { pageX: { value: x }, x: { value: x } });
  fireEvent(target, event);
}

function mockScrollHeight(element: HTMLElement, scrollHeight: number, clientHeight: number) {
  Object.defineProperty(element, 'scrollHeight', {
    value: scrollHeight,
    configurable: true,
  });
  Object.defineProperty(element, 'clientHeight', {
    value: clientHeight,
    configurable: true,
  });
}

const data = new Array(5).fill(null).map((item, index) => ({
  id: index + 100,
  index: index + 100,
  instance: `JQTest${index + 1}`,
  status: index % 2,
  owner: 'jenny;peter',
  description: 'test',
}));

const SIMPLE_COLUMNS = [
  { title: 'Index', colKey: 'index' },
  { title: 'Instance', colKey: 'instance' },
];

describe('Table', () => {
  describe('props', () => {
    it('bordered[boolean]', () => {
      const { container: container1 } = render(
        <Table rowKey="index" bordered data={data} columns={SIMPLE_COLUMNS}></Table>,
      );
      expect(container1.firstChild).toHaveClass('t-table--bordered');

      const { container: container2 } = render(
        <Table rowKey="index" bordered={true} data={data} columns={SIMPLE_COLUMNS}></Table>,
      );
      expect(container2.firstChild).toHaveClass('t-table--bordered');

      const { container: container3 } = render(
        <Table rowKey="index" bordered={false} data={data} columns={SIMPLE_COLUMNS}></Table>,
      );
      expect(container3.firstChild).toHaveClass('t-table');
    });

    it('rowAttributes[object/array/function]', () => {
      const { container: objectContainer } = render(
        <Table rowKey="index" rowAttributes={{ 'data-level': 'level-1' }} data={data} columns={SIMPLE_COLUMNS}></Table>,
      );
      expect(objectContainer.querySelector('tbody tr').getAttribute('data-level')).toBe('level-1');

      const { container: arrayContainer } = render(
        <Table
          rowKey="index"
          rowAttributes={[{ 'data-level': 'level-1' }, { 'data-name': 'tdesign' }]}
          data={data}
          columns={SIMPLE_COLUMNS}
        ></Table>,
      );
      const arrayRow = arrayContainer.querySelector('tbody tr');
      expect(arrayRow.getAttribute('data-level')).toBe('level-1');
      expect(arrayRow.getAttribute('data-name')).toBe('tdesign');

      const { container: fnContainer } = render(
        <Table
          rowKey="index"
          rowAttributes={() => ({
            'data-level': 'level-1',
            'data-name': 'tdesign',
          })}
          data={data}
          columns={SIMPLE_COLUMNS}
        ></Table>,
      );
      const fnRow = fnContainer.querySelector('tbody tr');
      expect(fnRow.getAttribute('data-level')).toBe('level-1');
      expect(fnRow.getAttribute('data-name')).toBe('tdesign');

      const { container: mixedContainer } = render(
        <Table
          rowKey="index"
          rowAttributes={[{ 'data-level': 'level-1' }, () => ({ 'data-name': 'tdesign' })]}
          data={data}
          columns={SIMPLE_COLUMNS}
        ></Table>,
      );
      const mixedRow = mixedContainer.querySelector('tbody tr');
      expect(mixedRow.getAttribute('data-level')).toBe('level-1');
      expect(mixedRow.getAttribute('data-name')).toBe('tdesign');
    });

    it('rowClassName[string/object/array/function]', () => {
      const { container: stringContainer } = render(
        <Table rowKey="index" rowClassName="tdesign-class" data={data} columns={SIMPLE_COLUMNS}></Table>,
      );
      expect(stringContainer.querySelector('tbody tr').getAttribute('class')).toBe('tdesign-class');

      const { container: objectContainer } = render(
        <Table
          rowKey="index"
          rowClassName={{
            'tdesign-class': true,
            'tdesign-class-next': false,
          }}
          data={data}
          columns={SIMPLE_COLUMNS}
        ></Table>,
      );
      expect(objectContainer.querySelector('tbody tr').getAttribute('class')).toBe('tdesign-class');

      const { container: arrayContainer } = render(
        <Table
          rowKey="index"
          rowClassName={['tdesign-class-default', { 'tdesign-class': true, 'tdesign-class-next': false }]}
          data={data}
          columns={SIMPLE_COLUMNS}
        ></Table>,
      );
      expect(arrayContainer.querySelector('tbody tr').getAttribute('class')).toBe(
        'tdesign-class-default tdesign-class',
      );

      const { container: fnContainer } = render(
        <Table
          rowKey="index"
          rowClassName={() => ({
            'tdesign-class': true,
            'tdesign-class-next': false,
          })}
          data={data}
          columns={SIMPLE_COLUMNS}
        ></Table>,
      );
      expect(fnContainer.querySelector('tbody tr').getAttribute('class')).toBe('tdesign-class');
    });

    it('empty[string/TNode]', () => {
      const { container: defaultContainer } = render(<Table rowKey="index" data={[]} columns={SIMPLE_COLUMNS}></Table>);
      expect(defaultContainer.querySelector('.t-table__empty')).toBeTruthy();
      expect(defaultContainer.querySelector('.t-table__empty').innerHTML).toBe('暂无数据');

      const { container: stringContainer } = render(
        <Table rowKey="index" data={[]} empty="Empty Data" columns={SIMPLE_COLUMNS}></Table>,
      );
      expect(stringContainer.querySelector('.t-table__empty').innerHTML).toBe('Empty Data');

      const emptyText = 'Empty Data Rendered By children';
      const { container: nodeContainer } = render(
        <Table
          rowKey="index"
          data={[]}
          empty={<div className="render-function-class">{emptyText}</div>}
          columns={SIMPLE_COLUMNS}
        ></Table>,
      );
      expect(nodeContainer.querySelector('.render-function-class').innerHTML).toBe(emptyText);
    });

    it('firstFullRow[string/TNode]', () => {
      const { container: stringContainer } = render(
        <Table firstFullRow="This is a full row at first." rowKey="index" data={data} columns={SIMPLE_COLUMNS}></Table>,
      );
      expect(stringContainer.querySelector('.t-table__row--full')).toBeTruthy();

      const { container: nodeContainer } = render(
        <Table
          firstFullRow={<span>This is a full row at first.</span>}
          rowKey="index"
          data={data}
          columns={SIMPLE_COLUMNS}
        ></Table>,
      );
      expect(nodeContainer.querySelector('.t-table__row--full')).toBeTruthy();
      expect(nodeContainer.querySelector('.t-table__first-full-row')).toBeTruthy();
    });

    it('lastFullRow[string/TNode]', () => {
      const { container: stringContainer } = render(
        <Table lastFullRow="This is a full row at last." rowKey="index" data={data} columns={SIMPLE_COLUMNS}></Table>,
      );
      expect(stringContainer.querySelector('.t-table__row--full')).toBeTruthy();

      const { container: nodeContainer } = render(
        <Table
          lastFullRow={<span>This is a full row at last.</span>}
          rowKey="index"
          data={data}
          columns={SIMPLE_COLUMNS}
        ></Table>,
      );
      expect(nodeContainer.querySelector('.t-table__row--full')).toBeTruthy();
      expect(nodeContainer.querySelector('.t-table__last-full-row')).toBeTruthy();
    });

    it('loading[boolean/TNode]', () => {
      const { container: booleanContainer } = render(
        <Table rowKey="index" data={data} columns={SIMPLE_COLUMNS} loading={true}></Table>,
      );
      expect(booleanContainer.querySelector('.t-loading')).toBeTruthy();
      expect(booleanContainer.querySelector('.t-icon-loading')).toBeTruthy();

      const { container: textContainer } = render(
        <Table rowKey="index" data={data} columns={SIMPLE_COLUMNS} loading="function loading"></Table>,
      );
      expect(textContainer.querySelector('.t-loading__text').innerHTML).toBe('function loading');

      const { container: propsContainer } = render(
        <Table
          rowKey="index"
          data={data}
          columns={SIMPLE_COLUMNS}
          loading="function loading"
          loadingProps={{ indicator: false }}
        ></Table>,
      );
      expect(propsContainer.querySelector('.t-loading')).toBeTruthy();
      expect(propsContainer.querySelector('.t-icon-loading')).toBeFalsy();
      expect(propsContainer.querySelector('.t-loading__text').innerHTML).toBe('function loading');
    });

    it('verticalAlign[top/middle/bottom]', () => {
      const { container: topContainer } = render(
        <Table rowKey="index" data={data} columns={SIMPLE_COLUMNS} verticalAlign="top"></Table>,
      );
      expect(topContainer.querySelector('.t-table').getAttribute('class')).toBe('t-table t-vertical-align-top');

      const { container: middleContainer } = render(
        <Table rowKey="index" data={data} columns={SIMPLE_COLUMNS} verticalAlign="middle"></Table>,
      );
      expect(middleContainer.querySelector('.t-table').getAttribute('class')).toBe('t-table');

      const { container: bottomContainer } = render(
        <Table rowKey="index" data={data} columns={SIMPLE_COLUMNS} verticalAlign="bottom"></Table>,
      );
      expect(bottomContainer.querySelector('.t-table').getAttribute('class')).toBe('t-table t-vertical-align-bottom');
    });

    it('topContent[string/TNode]', () => {
      const topContentText = 'This is top content';
      const { container: stringContainer } = render(
        <Table topContent={topContentText} rowKey="index" data={data} columns={SIMPLE_COLUMNS}></Table>,
      );
      expect(stringContainer.querySelector('.t-table__top-content').innerHTML).toBe(topContentText);

      const { container: nodeContainer } = render(
        <Table topContent={<span>{topContentText}</span>} rowKey="index" data={data} columns={SIMPLE_COLUMNS}></Table>,
      );
      expect(nodeContainer.querySelector('.t-table__top-content').innerHTML).toBe(`<span>${topContentText}</span>`);
    });

    it('columns[align/attrs/className]', () => {
      const { container: alignContainer } = render(
        <Table
          rowKey="index"
          data={data}
          columns={[
            { title: 'Index', colKey: 'index', align: 'center' as const },
            {
              title: 'Instance',
              colKey: 'instance',
              align: 'left' as const,
            },
            { title: 'description', colKey: 'description' },
            { title: 'Owner', colKey: 'owner', align: 'right' as const },
          ]}
        ></Table>,
      );
      const alignCells = alignContainer.querySelector('tbody > tr').querySelectorAll('td');
      expect(alignCells[0].classList.contains('t-align-center')).toBeTruthy();
      expect(alignCells[1].getAttribute('class')).toBeNull();
      expect(alignCells[2].getAttribute('class')).toBeNull();
      expect(alignCells[3].getAttribute('class')).toBe('t-align-right');

      const { container: attrsContainer } = render(
        <Table
          rowKey="index"
          data={data}
          columns={[
            { title: 'Index', colKey: 'index' },
            {
              title: 'Instance',
              colKey: 'instance',
              attrs: { 'col-key': 'instance' },
            },
            { title: 'description', colKey: 'description' },
            { title: 'Owner', colKey: 'owner' },
          ]}
        ></Table>,
      );
      expect(attrsContainer.querySelector('tbody > tr').querySelectorAll('td')[1].getAttribute('col-key')).toBe(
        'instance',
      );

      const { container: classContainer } = render(
        <Table
          rowKey="index"
          data={data}
          columns={[
            {
              title: 'Index',
              colKey: 'index',
              className: () => ['tdesign-class'],
            },
            {
              title: 'Instance',
              colKey: 'instance',
              className: 'tdesign-class',
            },
            {
              title: 'description',
              colKey: 'description',
              className: [{ 'tdesign-class': true }],
            },
            {
              title: 'Owner',
              colKey: 'owner',
              className: { 'tdesign-class': true, 'tdesign-class1': false },
            },
          ]}
        ></Table>,
      );
      const classCells = classContainer.querySelector('tbody > tr').querySelectorAll('td');
      expect(classCells[0].getAttribute('class')).toBe('tdesign-class');
      expect(classCells[1].getAttribute('class')).toBe('tdesign-class');
      expect(classCells[2].getAttribute('class')).toBe('tdesign-class');
      expect(classCells[3].getAttribute('class')).toBe('tdesign-class');
      expect(classCells[3].classList.contains('tdesign-class1')).toBeFalsy();
    });

    it('expandedRowKeys[array<TableRowValue>]', () => {
      const { container } = render(
        <Table
          expandedRowKeys={[]}
          rowKey="index"
          data={data}
          columns={SIMPLE_COLUMNS}
          expandedRow={() => <div>expanded row</div>}
        ></Table>,
      );
      expect(container.querySelector('.t-table__expandable-icon-cell')).toBeTruthy();
      expect(container.querySelector('.t-table__expanded-row')).toBeFalsy();
    });

    describe('pagination', () => {
      it('pagination.current changed', () => {
        const { container, rerender } = render(
          paginationTable({
            pagination: {
              current: 2,
              pageSize: 5,
              total: 102,
            },
          }),
        );
        expect(container.querySelector('tbody tr td').textContent).toBe('6');
        expect(container.querySelectorAll('tbody tr').length).toBe(5);
        expect(container.querySelectorAll('tbody tr')).toMatchSnapshot();

        rerender(
          paginationTable({
            className: 'pagination-current-changed',
            pagination: {
              current: 7,
              pageSize: 5,
              total: 102,
            },
          }),
        );
        const container1 = container.querySelector('.pagination-current-changed');
        expect(container1).toMatchSnapshot();
        expect(container1.querySelector('tbody tr td')?.textContent).toBe('31');
        expect(container1.querySelectorAll('tbody tr').length).toBe(5);
      });

      it('pagination.pageSize changed', () => {
        const { container, rerender } = render(
          paginationTable({
            pagination: {
              current: 2,
              pageSize: 5,
              total: 102,
            },
          }),
        );
        expect(container.querySelector('tbody tr td').textContent).toBe('6');
        expect(container.querySelectorAll('tbody tr').length).toBe(5);
        expect(container.querySelectorAll('tbody tr')).toMatchSnapshot();

        rerender(
          paginationTable({
            className: 'pagination-page-size-changed',
            pagination: {
              current: 2,
              pageSize: 10,
              total: 102,
            },
          }),
        );
        const container1 = container.querySelector('.pagination-page-size-changed');
        expect(container1.querySelector('tbody tr:last-child td')?.textContent).toBe('20');
        expect(container1.querySelectorAll('tbody tr').length).toBe(10);
      });

      it('both pagination.pageSize and pagination.current changed', () => {
        const { container, rerender } = render(
          paginationTable({
            pagination: {
              current: 2,
              pageSize: 5,
              total: 102,
            },
          }),
        );
        expect(container.querySelector('tbody tr td').textContent).toBe('6');
        expect(container.querySelectorAll('tbody tr').length).toBe(5);
        expect(container.querySelectorAll('tbody tr')).toMatchSnapshot();

        rerender(
          paginationTable({
            className: 'pagination-current-and-size-changed',
            pagination: {
              current: 3,
              pageSize: 10,
              total: 102,
            },
          }),
        );
        const container1 = container.querySelector('.pagination-current-and-size-changed');
        expect(container1.querySelector('tbody tr:first-child td')?.textContent).toBe('21');
        expect(container1.querySelector('tbody tr:last-child td')?.textContent).toBe('30');
        expect(container1.querySelectorAll('tbody tr').length).toBe(10);
      });

      it('data changed, data length changed, pagination not changed', () => {
        const { container, rerender } = render(
          paginationTable({
            pagination: {
              current: 2,
              pageSize: 5,
              total: 102,
            },
          }),
        );
        expect(container.querySelector('tbody tr td').textContent).toBe('6');
        expect(container.querySelectorAll('tbody tr').length).toBe(5);

        rerender(
          paginationTable({
            className: 'table-data-changed',
            pagination: {
              current: 2,
              pageSize: 5,
              total: 90,
            },
          }),
        );
        const container1 = container.querySelector('.table-data-changed');
        expect(container1.querySelector('tbody tr td').textContent).toBe('6');
        expect(container1.querySelectorAll('tbody tr').length).toBe(5);
      });

      it('data changed, while data length not changed, pagination not changed', () => {
        const { container, rerender } = render(
          paginationTable({
            pagination: {
              current: 2,
              pageSize: 5,
              total: 102,
            },
          }),
        );
        expect(container.querySelector('tbody tr td').textContent).toBe('6');
        expect(container.querySelectorAll('tbody tr').length).toBe(5);

        rerender(
          paginationTable({
            className: 'data-changed-with-same-length',
            pagination: {
              current: 2,
              pageSize: 5,
              total: 102,
            },
          }),
        );
        const container1 = container.querySelector('.data-changed-with-same-length');
        expect(container1.querySelector('tbody tr td').textContent).toBe('6');
        expect(container1.querySelectorAll('tbody tr').length).toBe(5);
      });

      it('pagination.defaultCurrent', () => {
        const { container } = render(
          paginationTable({
            pagination: {
              defaultCurrent: 2,
              defaultPageSize: 5,
              total: 102,
            },
          }),
        );
        expect(container.querySelector('tbody tr td').textContent).toBe('6');
        expect(container.querySelectorAll('tbody tr').length).toBe(5);
      });

      it('pagination.defaultCurrent stays when data length changes', () => {
        const { container, rerender } = render(
          paginationTable({
            pagination: {
              defaultCurrent: 2,
              defaultPageSize: 5,
              total: 102,
            },
          }),
        );
        expect(container.querySelector('tbody tr td').textContent).toBe('6');
        expect(container.querySelectorAll('tbody tr').length).toBe(5);

        rerender(
          paginationTable({
            className: 'default-pagination-data-not-change',
            pagination: {
              defaultCurrent: 2,
              defaultPageSize: 5,
              total: 90,
            },
          }),
        );
        const container1 = container.querySelector('.default-pagination-data-not-change');
        expect(container1.querySelector('tbody tr td').textContent).toBe('6');
        expect(container1.querySelectorAll('tbody tr').length).toBe(5);
      });

      it('pagination.defaultCurrent stays when data content changes', () => {
        const { container, rerender } = render(
          paginationTable({
            pagination: {
              defaultCurrent: 2,
              defaultPageSize: 5,
              total: 102,
            },
          }),
        );
        expect(container.querySelector('tbody tr td').textContent).toBe('6');
        expect(container.querySelectorAll('tbody tr').length).toBe(5);

        rerender(
          paginationTable({
            className: 'default-pagination-data-content-changed',
            pagination: {
              defaultCurrent: 2,
              defaultPageSize: 5,
              total: 102,
            },
          }),
        );
        const container1 = container.querySelector('.default-pagination-data-content-changed');
        expect(container1.querySelector('tbody tr td').textContent).toBe('6');
        expect(container1.querySelectorAll('tbody tr').length).toBe(5);
      });

      it('pagination.defaultCurrent ignores later default changes', () => {
        const tableData = getTableData(102);
        const { container, rerender } = render(
          paginationTable({
            data: tableData,
            pagination: {
              defaultCurrent: 2,
              defaultPageSize: 5,
              total: 102,
            },
          }),
        );
        expect(container.querySelector('tbody tr td').textContent).toBe('6');
        expect(container.querySelectorAll('tbody tr').length).toBe(5);

        rerender(
          paginationTable({
            className: 'default-pagination-changed',
            data: tableData,
            pagination: {
              defaultCurrent: 3,
              defaultPageSize: 10,
              total: 102,
            },
          }),
        );
        const container1 = container.querySelector('.default-pagination-changed');
        expect(container1.querySelector('tbody tr td').textContent).toBe('6');
        expect(container1.querySelectorAll('tbody tr').length).toBe(5);
      });

      it('pagination.total is less than pagination.pageSize', () => {
        const { container: container1 } = render(
          paginationTable({
            pagination: {
              current: 1,
              pageSize: 10,
              total: 2,
            },
          }),
        );
        expect(container1.querySelectorAll('tbody tr').length).toBe(2);
      });

      it('pagination.defaultCurrent with remote data', () => {
        const { container } = render(
          paginationTable(
            {
              pagination: {
                defaultCurrent: 2,
                defaultPageSize: 5,
                total: 102,
              },
            },
            { remote: true },
          ),
        );
        expect(container.querySelector('tbody tr td').textContent).toBe('1');
        expect(container.querySelectorAll('tbody tr').length).toBe(5);
      });

      it('pagination.defaultCurrent stays when remote data content changes', () => {
        const { container, rerender } = render(
          paginationTable(
            {
              pagination: {
                defaultCurrent: 2,
                defaultPageSize: 5,
                total: 102,
              },
            },
            { remote: true },
          ),
        );
        expect(container.querySelector('tbody tr td').textContent).toBe('1');
        expect(container.querySelectorAll('tbody tr').length).toBe(5);

        rerender(
          paginationTable(
            {
              className: 'default-pagination-async-data-change',
              pagination: {
                defaultCurrent: 3,
                defaultPageSize: 10,
                total: 102,
              },
            },
            { remote: true },
          ),
        );
        const container1 = container.querySelector('.default-pagination-async-data-change');
        expect(container1.querySelector('tbody tr td').textContent).toBe('1');
        expect(container1.querySelectorAll('tbody tr').length).toBe(10);
      });

      it('pagination.current and pagination.pageSize change with remote data', () => {
        const { container, rerender } = render(
          paginationTable(
            {
              pagination: {
                current: 2,
                pageSize: 5,
                total: 102,
              },
            },
            { remote: true },
          ),
        );
        expect(container.querySelector('tbody tr td').textContent).toBe('1');
        expect(container.querySelectorAll('tbody tr').length).toBe(5);

        rerender(
          paginationTable(
            {
              className: 'default-pagination-async-data-change',
              pagination: {
                current: 3,
                pageSize: 10,
                total: 102,
              },
            },
            { remote: true },
          ),
        );
        const container1 = container.querySelector('.default-pagination-async-data-change');
        expect(container1.querySelector('tbody tr td').textContent).toBe('1');
        expect(container1.querySelectorAll('tbody tr').length).toBe(10);
      });
    });
  });

  describe('events', () => {
    describe('pagination', () => {
      it('onPageChange', async () => {
        const onPageChange = vi.fn();
        const pagination = {
          current: 1,
          pageSize: 2,
          total: 10,
        };

        const pageData = new Array(6).fill(null).map((_, idx) => {
          const i = idx + 1;
          let applicant = `name-${i}`;
          if (i === 3) applicant = '王芳';
          else if (i === 4) applicant = '贾明';
          return { index: i, applicant };
        });

        const COLUMNS = [
          { title: 'Index', colKey: 'index' },
          { title: 'Applicant', colKey: 'applicant' },
        ];

        const { container } = render(
          <Table
            rowKey="index"
            data={pageData}
            columns={COLUMNS}
            pagination={pagination}
            onPageChange={onPageChange}
          />,
        );

        expect(container.querySelector('.t-pagination')).toBeTruthy();
        const nextButton = container.querySelector('.t-pagination__btn-next');
        expect(nextButton).toBeTruthy();

        fireEvent.click(nextButton);

        expect(onPageChange).toHaveBeenCalledTimes(1);
        expect(onPageChange.mock.calls[0][0]).toEqual(
          expect.objectContaining({ current: 2, pageSize: 2, previous: 1 }),
        );
        expect(onPageChange.mock.calls[0][1]).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ index: 3, applicant: '王芳' }),
            expect.objectContaining({ index: 4, applicant: '贾明' }),
          ]),
        );
      });

      it('onPageChange resets scroll position', async () => {
        const onPageChange = vi.fn();
        const pagination = {
          current: 1,
          pageSize: 2,
          total: 50,
        };
        const longData = new Array(20).fill(null).map((_, idx) => ({
          index: idx + 1,
          applicant: `name-${idx + 1}`,
        }));

        const { container } = render(
          <Table
            rowKey="index"
            data={longData}
            columns={[
              { title: 'Index', colKey: 'index' },
              { title: 'Applicant', colKey: 'applicant' },
            ]}
            pagination={pagination}
            onPageChange={onPageChange}
            maxHeight={200}
          />,
        );

        const scrollElement = container.querySelector('.t-table__content') as HTMLElement;
        mockScrollHeight(scrollElement, 100, 50);
        expect(scrollElement.scrollTop).toBe(0);

        scrollElement.scrollTop = 100;
        fireEvent.click(container.querySelector('.t-pagination__btn-next'));

        expect(onPageChange).toHaveBeenCalledTimes(1);
        expect(scrollElement.scrollTop).toBe(0);
      });
    });

    it('onCellClick', () => {
      const fn = vi.fn();
      const { container } = render(
        <Table rowKey="index" bordered data={data} onCellClick={fn} columns={SIMPLE_COLUMNS}></Table>,
      );
      fireEvent.click(container.querySelector('td'));
      expect(fn).toHaveBeenCalled();
    });

    (
      [
        { event: 'onRowClick', fire: 'click' },
        { event: 'onRowDblclick', fire: 'doubleClick' },
        { event: 'onRowMouseup', fire: 'mouseUp' },
        { event: 'onRowMousedown', fire: 'mouseDown' },
        { event: 'onRowMouseenter', fire: 'mouseEnter' },
        { event: 'onRowMouseleave', fire: 'mouseLeave' },
        { event: 'onRowMouseover', fire: 'mouseOver' },
      ] as const
    ).forEach(({ event, fire }) => {
      it(event, () => {
        const fn = vi.fn();
        const { container } = render(
          <Table rowKey="index" bordered data={data} {...{ [event]: fn }} columns={SIMPLE_COLUMNS}></Table>,
        );
        fireEvent[fire](container.querySelector('tbody').querySelector('tr'));
        expect(fn).toHaveBeenCalled();
      });
    });

    it('onExpandChange', async () => {
      const expandedRowKeys = [101];
      const fn = vi.fn();
      const { container } = render(
        <Table
          expandedRowKeys={expandedRowKeys}
          rowKey="index"
          data={data}
          columns={SIMPLE_COLUMNS}
          onExpandChange={fn}
          expandedRow={() => <div>expanded row</div>}
        ></Table>,
      );

      const expandIcon = container.querySelector('.t-table__expand-box');
      fireEvent.click(expandIcon);
      expect(fn).toHaveBeenCalled();
      expect(fn.mock.calls[0].length).toBe(2);
      expect(fn.mock.calls[0][0]).toEqual([101, 100]);
      expect(fn.mock.calls[0][1]).toEqual({
        currentRowData: data[0],
        expandedRowData: [data[0], data[1]],
      });
    });
  });

  describe('scenarios', () => {
    test('resizable fixed columns recalculate offsets after widening and narrowing', async () => {
      const defaultWidths: Record<string, number> = {
        name: 120,
        status: 100,
        email: 180,
        detail: 200,
      };
      const getColumnWidth = (element: HTMLElement) => {
        const width = parseFloat(element.style.width || '');
        return Number.isNaN(width) ? defaultWidths[element.dataset.colkey] || 100 : width;
      };
      const resetElementMock = mockElementSizes([
        {
          selector: '.t-table__content',
          width: 300,
          height: 200,
          clientWidth: 300,
          clientHeight: 200,
          scrollWidth: 600,
          scrollHeight: 200,
        },
        { selector: 'th', width: getColumnWidth, height: 40 },
        { selector: '*', width: 600, height: 200 },
      ]);

      try {
        const { container } = render(
          <Table
            rowKey="id"
            data={[
              {
                id: 1,
                name: 'Name',
                status: 'Status',
                email: 'name@example.com',
                detail: 'Detail',
              },
            ]}
            columns={[
              { colKey: 'name', title: 'Name', fixed: 'left', width: 120 },
              { colKey: 'status', title: 'Status', fixed: 'left', width: 100 },
              { colKey: 'email', title: 'Email', width: 180 },
              { colKey: 'detail', title: 'Detail', width: 200 },
            ]}
            bordered
            resizable
            tableLayout="fixed"
          />,
        );

        const getNameTh = () => container.querySelector('th[data-colkey="name"]') as HTMLElement;
        const getStatusTh = () => container.querySelector('th[data-colkey="status"]') as HTMLElement;
        const dragNameColumn = async (startX: number, endX: number) => {
          const nameTh = getNameTh();
          fireEvent.mouseMove(nameTh, { clientX: startX });
          fireEvent.mouseDown(nameTh, { clientX: startX, button: 0 });
          await act(async () => {
            document.dispatchEvent(
              new MouseEvent('mousemove', {
                clientX: endX,
                buttons: 1,
                bubbles: true,
              }),
            );
            document.dispatchEvent(new MouseEvent('mouseup', { clientX: endX, bubbles: true }));
          });
          await mockDelay(20);
        };

        await dragNameColumn(116, 196);
        await waitFor(() => {
          expect(getNameTh()).toHaveStyle({ width: '200px' });
          expect(getStatusTh()).toHaveStyle({ left: '200px' });
        });

        await dragNameColumn(196, 116);
        await waitFor(() => {
          expect(getNameTh()).toHaveStyle({ width: '120px' });
          expect(getStatusTh()).toHaveStyle({ left: '120px' });
        });
      } finally {
        resetElementMock();
      }
    });

    test('fixed columns recalculate offsets after ancestor animationend and ResizeObserver resize', async () => {
      const columns: PrimaryTableCol[] = [
        { colKey: 'row-select', type: 'multiple', fixed: 'left', width: 46 },
        { colKey: 'name', title: 'Name', fixed: 'left', width: 120 },
        { colKey: 'status', title: 'Status', width: 200 },
        { colKey: 'detail', title: 'Detail', fixed: 'right', width: 120 },
        { colKey: 'action', title: 'Action', fixed: 'right', width: 80 },
      ];
      const fixedData = [
        {
          id: 1,
          name: 'Name',
          status: 'Status',
          detail: 'Detail',
          action: 'Edit',
        },
      ];

      let scale = 0.5;
      const resetElementMock = mockElementSizes([
        {
          selector: '.t-table__content',
          width: 300,
          height: 200,
          clientWidth: 300,
          clientHeight: 200,
          scrollWidth: 600,
          scrollHeight: 200,
        },
        {
          selector: 'th',
          width: (element: HTMLElement) =>
            (columns.find((col) => col.colKey === element.dataset.colkey).width as number) * scale,
          height: 40,
        },
        { selector: '*', width: 600, height: 200 },
      ]);
      let onResize: () => void;
      const restoreResizeObserver = mockResizeObserver(
        {},
        {
          observe: (_element: HTMLElement, callback: () => void) => {
            onResize = callback;
          },
        },
      );
      const { container, getByTestId, unmount } = render(
        <div data-testid="dialog-wrapper">
          <Table rowKey="id" data={fixedData} columns={columns} tableLayout="fixed" />
        </div>,
      );

      try {
        const expectOffsets = (left: string, right: string) =>
          waitFor(() => {
            expect(container.querySelector('th[data-colkey="name"]')).toHaveStyle({ left });
            expect(container.querySelector('tbody tr td:nth-child(2)')).toHaveStyle({ left });
            expect(container.querySelector('th[data-colkey="detail"]')).toHaveStyle({ right });
          });
        await expectOffsets('23px', '40px');

        scale = 1;
        fireEvent.animationEnd(getByTestId('dialog-wrapper'));
        await expectOffsets('46px', '80px');

        scale = 1.5;
        act(() => onResize());
        await expectOffsets('69px', '120px');
      } finally {
        unmount();
        restoreResizeObserver();
        resetElementMock();
      }
    });

    describe('columns[row-select] with selectedRowKeys state', () => {
      const selectColumns = [
        {
          colKey: 'row-select',
          type: 'multiple' as const,
          disabled: ({ row }: { row: { disabled?: boolean } }) => row.disabled === true,
        },
        { colKey: 'key', title: 'Key' },
      ];

      function getSelectTableData({ withDisabled = true } = {}) {
        const selectData = [];
        for (let i = 0; i <= 5; i++) {
          selectData.push({
            key: `${i}`,
            ...(withDisabled && i === 2 ? { disabled: true } : {}),
          });
        }
        return selectData;
      }

      const TPrimaryTable = ({
        defaultSelectedRowKeys = [],
        onSelectChange = vi.fn(),
        selectData = getSelectTableData(),
      }: {
        defaultSelectedRowKeys?: string[];
        onSelectChange?: ReturnType<typeof vi.fn>;
        selectData?: Array<{ key: string; disabled?: boolean }>;
      }) => (
        <Table
          rowKey="key"
          columns={selectColumns}
          data={selectData}
          defaultSelectedRowKeys={defaultSelectedRowKeys}
          onSelectChange={onSelectChange}
        />
      );

      it('select-all and onSelectChange toggle every enabled row', async () => {
        const onSelectChange = vi.fn();
        const { container } = render(
          <TPrimaryTable selectData={getSelectTableData({ withDisabled: false })} onSelectChange={onSelectChange} />,
        );

        const selectAllCheckbox = container.querySelector('th[data-colkey="row-select"] .t-checkbox');
        expect(selectAllCheckbox).not.toHaveClass('t-is-checked');
        expect(selectAllCheckbox).not.toHaveClass('t-is-indeterminate');

        await fireEvent.click(selectAllCheckbox);
        expect(selectAllCheckbox).toHaveClass('t-is-checked');
        expect(onSelectChange).toHaveBeenCalledWith(['0', '1', '2', '3', '4', '5'], expect.any(Object));

        onSelectChange.mockClear();
        await fireEvent.click(selectAllCheckbox);
        expect(selectAllCheckbox).not.toHaveClass('t-is-checked');
        expect(onSelectChange).toHaveBeenCalledWith([], expect.any(Object));
      });

      it('select-all and disabled rows produce an indeterminate selection', async () => {
        const onSelectChange = vi.fn();
        const { container } = render(<TPrimaryTable onSelectChange={onSelectChange} />);

        const selectAllCheckbox = container.querySelector('th[data-colkey="row-select"] .t-checkbox');
        expect(selectAllCheckbox).not.toHaveClass('t-is-checked');
        expect(selectAllCheckbox).not.toHaveClass('t-is-indeterminate');

        await fireEvent.click(selectAllCheckbox);
        expect(selectAllCheckbox).toHaveClass('t-is-indeterminate');
        expect(onSelectChange).toHaveBeenCalledWith(
          expect.arrayContaining(['0', '1', '3', '4', '5']),
          expect.any(Object),
        );
        expect(onSelectChange.mock.calls[0][0]).not.toContain('2');

        onSelectChange.mockClear();
        await fireEvent.click(selectAllCheckbox);
        expect(selectAllCheckbox).not.toHaveClass('t-is-indeterminate');
        expect(onSelectChange).toHaveBeenCalledWith([], expect.any(Object));
      });

      it('defaultSelectedRowKeys preserves disabled rows across select-all changes', async () => {
        const onSelectChange = vi.fn();
        const { container } = render(<TPrimaryTable defaultSelectedRowKeys={['2']} onSelectChange={onSelectChange} />);

        const selectAllCheckbox = container.querySelector('th[data-colkey="row-select"] .t-checkbox');
        expect(selectAllCheckbox).toHaveClass('t-is-indeterminate');

        await fireEvent.click(selectAllCheckbox);
        expect(selectAllCheckbox).toHaveClass('t-is-checked');
        expect(onSelectChange).toHaveBeenCalledWith(
          expect.arrayContaining(['0', '1', '2', '3', '4', '5']),
          expect.any(Object),
        );

        onSelectChange.mockClear();
        await fireEvent.click(selectAllCheckbox);
        expect(selectAllCheckbox).toHaveClass('t-is-indeterminate');
        expect(onSelectChange).toHaveBeenCalledWith(['2'], expect.any(Object));
      });

      describe('current page', () => {
        const rows = Array.from({ length: 6 }, (_, index) => ({
          id: index + 1,
        }));
        const columns = [
          { colKey: 'row-select', type: 'multiple' as const },
          { colKey: 'id', title: 'ID' },
        ];

        function PageTable(props: Partial<PrimaryTableProps>) {
          return (
            <Table
              rowKey="id"
              data={rows}
              columns={columns}
              pagination={{
                defaultCurrent: 1,
                defaultPageSize: 2,
                total: rows.length,
              }}
              reserveSelectedRowOnPaginate={false}
              {...props}
            />
          );
        }

        function selectAllBox(container: HTMLElement) {
          return container.querySelector('th[data-colkey="row-select"] .t-checkbox');
        }

        function expectSelection(onSelectChange: ReturnType<typeof vi.fn>, keys: readonly number[], type = 'check') {
          expect(onSelectChange).toHaveBeenLastCalledWith(keys, {
            selectedRowData: keys.map((id) => ({ id })),
            type,
            currentRowKey: 'CHECK_ALL_BOX',
          });
        }

        it('selects only the uncontrolled page', async () => {
          const onSelectChange = vi.fn();
          const { container } = render(
            <PageTable
              pagination={{
                defaultCurrent: 2,
                defaultPageSize: 2,
                total: rows.length,
              }}
              onSelectChange={onSelectChange}
            />,
          );

          await fireEvent.click(selectAllBox(container));
          expectSelection(onSelectChange, [3, 4]);
          await fireEvent.click(selectAllBox(container));
          expectSelection(onSelectChange, [], 'uncheck');
        });

        it('selects only the controlled page', async () => {
          const onSelectChange = vi.fn();
          const { container } = render(
            <PageTable pagination={{ current: 2, pageSize: 2, total: rows.length }} onSelectChange={onSelectChange} />,
          );

          await fireEvent.click(selectAllBox(container));
          expectSelection(onSelectChange, [3, 4]);
        });

        it('selects the page shown after navigation', async () => {
          const onSelectChange = vi.fn();
          const { container } = render(<PageTable onSelectChange={onSelectChange} />);

          await fireEvent.click(container.querySelector('.t-pagination__btn-next'));
          await fireEvent.click(selectAllBox(container));
          expectSelection(onSelectChange, [3, 4]);
        });

        it('keeps the accepted page while controlled pagination is pending', async () => {
          const onSelectChange = vi.fn();
          const pagination = {
            current: 1,
            pageSize: 2,
            total: rows.length,
            onChange: vi.fn(),
          };
          const { container, rerender } = render(
            <PageTable selectedRowKeys={[]} pagination={pagination} onSelectChange={onSelectChange} />,
          );

          await fireEvent.click(container.querySelector('.t-pagination__btn-next'));
          await fireEvent.click(selectAllBox(container));
          expectSelection(onSelectChange, [1, 2]);

          rerender(
            <PageTable
              selectedRowKeys={[]}
              pagination={{ ...pagination, current: 2 }}
              onSelectChange={onSelectChange}
            />,
          );
          await fireEvent.click(selectAllBox(container));
          expectSelection(onSelectChange, [3, 4]);
        });

        it('disables select-all when the current page has no selectable rows', async () => {
          const onSelectChange = vi.fn();
          const { container } = render(
            <PageTable
              columns={[
                {
                  colKey: 'row-select',
                  type: 'multiple',
                  checkProps: ({ row }) => ({ disabled: row.id <= 2 }),
                },
                columns[1],
              ]}
              onSelectChange={onSelectChange}
            />,
          );

          expect(selectAllBox(container)).toHaveClass('t-is-disabled');
          await fireEvent.click(selectAllBox(container));
          expect(onSelectChange).not.toHaveBeenCalled();
        });
      });
    });

    describe('filterable', () => {
      const rows = Array.from({ length: 120 }, (_, id) => ({
        id,
        category: id < 20 ? '配件' : '主机',
      }));
      const onFirstUpdate = vi.fn();

      function CustomFilter({ onChange }: { onChange?: (value: boolean) => void }) {
        return <input type="checkbox" onChange={(e) => onChange(e.target.checked)} />;
      }

      function VirtualFilterTable(props: { headerAffixedTop?: boolean; popupProps?: TableColumnFilter['popupProps'] }) {
        const [filtered, setFiltered] = useState(false);
        const columns: PrimaryTableCol[] = [
          {
            colKey: 'category',
            title: 'Category',
            filter: {
              component: CustomFilter,
              popupProps: {
                popperOptions: { onFirstUpdate },
                ...props.popupProps,
              },
            },
          },
        ];
        return (
          <Table
            rowKey="id"
            data={filtered ? rows.filter((row) => row.category === '配件') : rows}
            columns={columns}
            maxHeight={200}
            scroll={{ type: 'virtual' }}
            headerAffixedTop={props.headerAffixedTop}
            onFilterChange={(val) => setFiltered(val.category)}
          />
        );
      }

      const getPopups = () => document.querySelectorAll('.t-table__filter-pop-content');
      const getReference = () => onFirstUpdate.mock.lastCall?.[0].elements.reference;
      const getAffixedIcon = (container: HTMLElement) =>
        container.querySelector<HTMLElement>('.t-table__affixed-header-elm .t-table__filter-icon > div');
      const getRegularIcon = (container: HTMLElement) =>
        container.querySelector<HTMLElement>('.t-table__content .t-table__filter-icon > div');

      async function clickFilter(container: HTMLElement) {
        await waitFor(() => expect(getAffixedIcon(container)).toBeTruthy());
        const icon = getAffixedIcon(container);
        fireEvent.mouseDown(icon);
        fireEvent.click(icon);
      }

      describe('with virtual scroll', () => {
        beforeAll(() => {
          // jsdom 没有实际布局，虚拟表头需要非零宽度和纵向溢出
          const width = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(800);
          const height = vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(200);
          const scrollHeight = vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(4000);
          const { scrollTo } = HTMLElement.prototype;
          HTMLElement.prototype.scrollTo = vi.fn();
          return () => {
            width.mockRestore();
            height.mockRestore();
            scrollHeight.mockRestore();
            HTMLElement.prototype.scrollTo = scrollTo;
          };
        });

        beforeEach(() => {
          onFirstUpdate.mockClear();
        });

        it('opens one popup at the virtual header and closes it without recreating Popper', async () => {
          const { container } = render(<VirtualFilterTable />);
          await clickFilter(container);
          await waitFor(() => expect(getReference()).toBe(getAffixedIcon(container)));
          expect(getPopups()).toHaveLength(1);
          expect(getRegularIcon(container)).toHaveClass('t-popup-open');

          await clickFilter(container);
          await waitFor(() => expect(getPopups()).toHaveLength(0));
          expect(onFirstUpdate).toHaveBeenCalledTimes(1);
        });

        it('switches anchors without remounting the filter when crossing the virtual scroll threshold', async () => {
          const { container } = render(<VirtualFilterTable />);
          await clickFilter(container);
          await waitFor(() => expect(getReference()).toBe(getAffixedIcon(container)));
          const popup = getPopups()[0];
          const checkbox = popup.querySelector('input');

          // 120 → 20 → 120 行，吸顶表头销毁后重建，浮层和筛选状态应保留
          fireEvent.touchEnd(checkbox);
          fireEvent.click(checkbox);
          await waitFor(() => expect(getReference()).toBe(getRegularIcon(container)));
          expect(getAffixedIcon(container)).toBeNull();
          expect(getPopups()[0]).toBe(popup);
          expect(popup.querySelector('input')).toBeChecked();

          fireEvent.click(checkbox);
          await waitFor(() => expect(getReference()).toBe(getAffixedIcon(container)));
          expect(getPopups()).toHaveLength(1);
          expect(getPopups()[0]).toBe(popup);
          expect(checkbox).not.toBeChecked();
        });

        it('respects popupProps.visible and forwards each visibility request once', async () => {
          const onVisibleChange = vi.fn();
          const table = (visible: boolean, disabled = false) => (
            <VirtualFilterTable popupProps={{ visible, disabled, onVisibleChange }} />
          );
          const { container, rerender } = render(table(false, true));
          await clickFilter(container);
          expect(onVisibleChange).not.toHaveBeenCalled();

          // 外部直接打开；同列图标的 mousedown 不应额外触发 document 关闭
          rerender(table(true));
          await waitFor(() => expect(getReference()).toBe(getAffixedIcon(container)));
          await clickFilter(container);
          rerender(table(false));
          await waitFor(() => expect(getPopups()).toHaveLength(0));

          // 外部未接受打开请求时，再次点击仍应请求打开
          await clickFilter(container);
          await clickFilter(container);
          expect(getPopups()).toHaveLength(0);
          rerender(table(true));
          await waitFor(() => expect(getPopups()).toHaveLength(1));
          fireEvent.mouseDown(document.body);
          expect(onVisibleChange.mock.calls.map(([next, ctx]) => [next, ctx.trigger])).toEqual([
            [false, 'trigger-element-click'],
            [true, 'trigger-element-click'],
            [true, 'trigger-element-click'],
            [false, 'document'],
          ]);
        });

        it('requests a controlled popup close once per confirm, reset or Enter', async () => {
          const onVisibleChange = vi.fn();
          const onFilterChange = vi.fn();
          const filter: TableColumnFilter = {
            type: 'input',
            showConfirmAndReset: true,
            confirmEvents: ['onEnter'],
            popupProps: { visible: true, onVisibleChange },
          };
          const columns = [{ colKey: 'category', title: 'Category', filter }];
          const { container } = render(
            <Table
              rowKey="id"
              data={rows}
              columns={columns}
              maxHeight={200}
              scroll={{ type: 'virtual' }}
              onFilterChange={onFilterChange}
            />,
          );

          // 外部保持 visible=true，三种操作都应请求关闭，但不能自行关闭受控浮层
          await waitFor(() => expect(getPopups()).toHaveLength(1));
          const popup = getPopups()[0];
          const [reset, confirm] = popup.querySelectorAll('button');
          const input = popup.querySelector('input');
          fireEvent.change(input, { target: { value: '配件' } });
          expect(onVisibleChange).not.toHaveBeenCalled();
          fireEvent.click(confirm);
          expect(onVisibleChange).toHaveBeenCalledTimes(1);
          fireEvent.click(reset);
          expect(onVisibleChange).toHaveBeenCalledTimes(2);
          fireEvent.keyDown(input, { key: 'Enter' });

          expect(onVisibleChange.mock.calls.map(([visible]) => visible)).toEqual([false, false, false]);
          expect(onFilterChange.mock.calls.map(([, ctx]) => ctx.trigger)).toEqual(['confirm', 'reset', 'confirm']);
          expect(getRegularIcon(container)).toHaveClass('t-popup-open');
        });

        it('isolates filter icons and popups across tables with the same colKey', async () => {
          const { container, rerender } = render(
            <>
              <VirtualFilterTable />
              <VirtualFilterTable />
            </>,
          );

          const tables = container.querySelectorAll<HTMLElement>('.t-table');
          await clickFilter(tables[0]);
          await waitFor(() => expect(getReference()).toBe(getAffixedIcon(tables[0])));
          const firstPopup = getPopups()[0];
          await clickFilter(tables[1]);
          await waitFor(() => expect(firstPopup).not.toBeInTheDocument());
          expect(getPopups()).toHaveLength(1);
          expect(getReference()).toBe(getAffixedIcon(tables[1]));

          // 两张表同时受控打开时，点击第二张表的筛选内容只应通知第一张表关闭。
          const secondPopup = getPopups()[0];
          const firstChange = vi.fn();
          const secondChange = vi.fn();
          const controlledTables = (firstVisible: boolean) => (
            <>
              <VirtualFilterTable
                popupProps={{
                  visible: firstVisible,
                  onVisibleChange: firstChange,
                }}
              />
              <VirtualFilterTable popupProps={{ visible: true, onVisibleChange: secondChange }} />
            </>
          );
          rerender(controlledTables(true));
          await waitFor(() => expect(getPopups()).toHaveLength(2));
          const checkbox = secondPopup.querySelector('input');
          fireEvent.mouseDown(checkbox);
          fireEvent.mouseUp(checkbox);
          expect(firstChange).toHaveBeenCalledTimes(1);
          expect(firstChange).toHaveBeenCalledWith(false, expect.objectContaining({ trigger: 'document' }));
          expect(secondChange).not.toHaveBeenCalled();
          rerender(controlledTables(false));
          await waitFor(() => expect(getPopups()).toHaveLength(1));
          expect(getPopups()[0]).toBe(secondPopup);
        });

        it('lets the affixed header own the popup when headerAffixedTop is enabled', async () => {
          const { container } = render(<VirtualFilterTable headerAffixedTop />);
          await clickFilter(container);
          await waitFor(() => expect(getReference()).toBe(getAffixedIcon(container)));
          expect(getAffixedIcon(container)).toHaveClass('t-popup-open');
          expect(getRegularIcon(container)).not.toHaveClass('t-popup-open');
        });
      });
    });

    describe('resizable', () => {
      let restoreSizes: () => void;

      beforeEach(() => {
        vi.useFakeTimers();
        restoreSizes = mockElementSizes([
          { selector: '.t-table', width: 300, height: 200 },
          { selector: '.t-table__content', width: 300, height: 200 },
          { selector: 'th[data-colkey="category"]', width: 100, height: 80 },
          {
            selector: 'th[data-colkey="metrics"]',
            width: 200,
            height: 40,
            left: 100,
          },
          {
            selector: 'th[data-colkey="valueA"]',
            width: 100,
            height: 40,
            left: 100,
            top: 40,
          },
          {
            selector: 'th[data-colkey="valueB"]',
            width: 100,
            height: 40,
            left: 200,
            top: 40,
          },
        ]);
      });

      afterEach(() => {
        vi.clearAllTimers();
        vi.useRealTimers();
        vi.restoreAllMocks();
        restoreSizes();
      });

      it.each([true, false])(
        'should not start resize drag on adjacent group header (mousemove: %s)',
        (shouldMoveOverGroup) => {
          const onColumnResizeChange = vi.fn();
          const { container } = render(
            <Table
              rowKey="id"
              columns={RESIZE_GROUP_COLUMNS}
              data={RESIZE_GROUP_DATA}
              resizable
              onColumnResizeChange={onColumnResizeChange}
            />,
          );
          const leaf = container.querySelector('th[data-colkey="category"]');
          const group = container.querySelector('th[data-colkey="metrics"]');
          const originalSelectStart = document.onselectstart;
          const originalDragStart = document.ondragstart;

          fireColumnResizeMouseEvent(leaf, 'mouseMove', 99);
          expect(leaf).toHaveStyle({ cursor: 'col-resize' });
          if (shouldMoveOverGroup) {
            fireColumnResizeMouseEvent(group, 'mouseMove', 101);
          }

          const addListener = vi.spyOn(document, 'addEventListener');
          try {
            fireColumnResizeMouseEvent(group, 'mouseDown', 101, 1);
            expect(addListener.mock.calls.filter(([type]) => type === 'mouseup' || type === 'mousemove')).toHaveLength(
              0,
            );
            fireColumnResizeMouseEvent(document, 'mouseUp', 119);
            expect(onColumnResizeChange).not.toHaveBeenCalled();
            expect(document.onselectstart).toBe(originalSelectStart);
            expect(document.ondragstart).toBe(originalDragStart);
          } finally {
            addListener.mock.calls.forEach(([type, listener, options]) => {
              if (type === 'mouseup' || type === 'mousemove') document.removeEventListener(type, listener, options);
            });
            addListener.mockRestore();
            document.onselectstart = originalSelectStart;
            document.ondragstart = originalDragStart;
          }
        },
      );

      it('should preserve custom cursor on group header', () => {
        const { container } = render(
          <Table
            rowKey="id"
            columns={[
              RESIZE_GROUP_COLUMNS[0],
              {
                ...RESIZE_GROUP_COLUMNS[1],
                attrs: { style: { cursor: 'pointer' } },
              },
            ]}
            data={RESIZE_GROUP_DATA}
            resizable
          />,
        );
        const leaf = container.querySelector('th[data-colkey="category"]');
        const group = container.querySelector('th[data-colkey="metrics"]');
        expect(group).toHaveStyle({ cursor: 'pointer' });
        fireColumnResizeMouseEvent(leaf, 'mouseMove', 99);
        fireColumnResizeMouseEvent(group, 'mouseMove', 101);
        expect(group).toHaveStyle({ cursor: 'pointer' });
      });

      it.each([
        {
          name: 'from right edge',
          colKey: 'category',
          start: 99,
          end: 119,
          moveOverGroup: false,
          widths: { category: 120, metrics: 200, valueA: 80, valueB: 100 },
        },
        {
          name: 'from left edge',
          colKey: 'valueB',
          start: 201,
          end: 221,
          moveOverGroup: false,
          widths: { category: 100, metrics: 200, valueA: 120, valueB: 80 },
        },
        {
          name: 'after drag started across group header',
          colKey: 'category',
          start: 99,
          end: 119,
          moveOverGroup: true,
          widths: { category: 120, metrics: 200, valueA: 80, valueB: 100 },
        },
      ])('should resize column width $name', ({ colKey, start, end, moveOverGroup, widths }) => {
        const onColumnResizeChange = vi.fn();
        const { container } = render(
          <Table
            rowKey="id"
            columns={RESIZE_GROUP_COLUMNS}
            data={RESIZE_GROUP_DATA}
            resizable
            onColumnResizeChange={onColumnResizeChange}
          />,
        );
        const leaf = container.querySelector(`th[data-colkey="${colKey}"]`);
        const group = container.querySelector('th[data-colkey="metrics"]');

        fireColumnResizeMouseEvent(leaf, 'mouseMove', start);
        fireColumnResizeMouseEvent(leaf, 'mouseDown', start, 1);
        fireColumnResizeMouseEvent(moveOverGroup ? group : document, 'mouseMove', end, 1);
        fireColumnResizeMouseEvent(document, 'mouseUp', end);

        expect(onColumnResizeChange).toHaveBeenCalledTimes(1);
        expect(onColumnResizeChange).toHaveBeenCalledWith({
          columnsWidth: widths,
        });
      });

      it('should resize from left edge when right fixed column shadow is active', () => {
        vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
        vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(400);
        const onColumnResizeChange = vi.fn();
        const { container } = render(
          <Table
            rowKey="id"
            columns={[
              RESIZE_GROUP_COLUMNS[0],
              {
                ...RESIZE_GROUP_COLUMNS[1],
                children: [
                  RESIZE_GROUP_COLUMNS[1].children[0],
                  { ...RESIZE_GROUP_COLUMNS[1].children[1], fixed: 'right' },
                ],
              },
            ]}
            data={RESIZE_GROUP_DATA}
            resizable
            onColumnResizeChange={onColumnResizeChange}
          />,
        );
        const fixed = container.querySelector('th[data-colkey="valueB"]');

        fireColumnResizeMouseEvent(fixed, 'mouseMove', 201);
        fireColumnResizeMouseEvent(fixed, 'mouseDown', 201, 1);
        fireColumnResizeMouseEvent(document, 'mouseMove', 181, 1);
        fireColumnResizeMouseEvent(document, 'mouseUp', 181);

        expect(onColumnResizeChange).toHaveBeenCalledTimes(1);
        expect(onColumnResizeChange).toHaveBeenCalledWith({
          columnsWidth: {
            category: 100,
            metrics: 200,
            valueA: 100,
            valueB: 120,
          },
        });
      });
    });

    describe('virtual header horizontal scrolling', () => {
      const DATA = Array.from({ length: 150 }, (_, id) => ({
        id,
        name: `Row ${id}`,
      }));
      const COLUMNS = [
        { colKey: 'id', title: 'ID', width: 300 },
        { colKey: 'name', title: 'Name', width: 900 },
      ];
      const SCROLL = { type: 'virtual' as const };

      function VirtualTable(props: Partial<PrimaryTableProps>) {
        return (
          <Table
            rowKey="id"
            columns={COLUMNS}
            data={DATA}
            maxHeight={200}
            scroll={SCROLL}
            tableLayout="fixed"
            {...props}
          />
        );
      }

      function scroll(element: HTMLElement, left: number) {
        fireEvent.mouseEnter(element);
        fireEvent.scroll(element, { target: { scrollLeft: left } });
        fireEvent.mouseLeave(element);
      }

      async function getHeader(container: HTMLElement) {
        await waitFor(() => expect(container.querySelector('.t-table__affixed-header-elm')).toBeTruthy());
        return container.querySelector<HTMLElement>('.t-table__affixed-header-elm');
      }

      beforeEach(() => {
        vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600);
        vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200);
        vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(1200);
        vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (this: HTMLElement) {
          return this.textContent?.includes('Row ') ? 4000 : 100;
        });
      });

      afterEach(() => {
        vi.restoreAllMocks();
      });

      it('synchronizes a header mounted after empty data loads', async () => {
        const { container, rerender } = render(<VirtualTable data={[]} loading />);
        await mockDelay(20);
        expect(container.querySelector('.t-table__affixed-header-elm')).toBeNull();

        rerender(<VirtualTable loading={false} />);
        const header = await getHeader(container);
        const body = container.querySelector<HTMLElement>('.t-table__content');
        scroll(header, 240);
        expect(body.scrollLeft).toBe(240);
        scroll(body, 360);
        expect(header.scrollLeft).toBe(360);
      });

      it('synchronizes when data is available on the initial mount', async () => {
        const { container } = render(<VirtualTable />);
        const header = await getHeader(container);
        const body = container.querySelector<HTMLElement>('.t-table__content');
        await mockDelay(20);
        scroll(header, 180);
        expect(body.scrollLeft).toBe(180);
        scroll(body, 300);
        expect(header.scrollLeft).toBe(300);
      });

      it('synchronizes a remounted header and releases the removed header', async () => {
        const { container, rerender } = render(<VirtualTable />);
        const oldHeader = await getHeader(container);
        await mockDelay(20);
        scroll(oldHeader, 120);
        const body = container.querySelector<HTMLElement>('.t-table__content');
        expect(body.scrollLeft).toBe(120);

        rerender(<VirtualTable showHeader={false} />);
        expect(container.querySelector('.t-table__affixed-header-elm')).toBeNull();
        scroll(oldHeader, 240);
        expect(body.scrollLeft).toBe(120);

        rerender(<VirtualTable />);
        const header = await getHeader(container);
        expect(header).not.toBe(oldHeader);
        scroll(header, 420);
        expect(body.scrollLeft).toBe(420);
      });

      it('keeps non-virtual affixed headers, footers and the body synchronized', async () => {
        const { container } = render(
          <VirtualTable scroll={undefined} headerAffixedTop footerAffixedBottom footData={[DATA[0]]} />,
        );
        const header = await getHeader(container);
        await mockDelay(20);
        const body = container.querySelector<HTMLElement>('.t-table__content');
        const footer = container.querySelector<HTMLElement>('.t-table__affixed-footer-elm');
        expect(footer).toBeTruthy();
        scroll(header, 180);
        expect(body.scrollLeft).toBe(180);
        expect(footer.scrollLeft).toBe(180);
        scroll(body, 300);
        expect(header.scrollLeft).toBe(300);
        expect(footer.scrollLeft).toBe(300);
      });

      it('releases horizontal scroll listeners when data and columns change with virtual scroll', async () => {
        // listeners still attached per element: each stale one keeps the props (data, columns) of its render alive
        const attached = new Map<EventTarget, Set<unknown>>();
        const add = EventTarget.prototype.addEventListener;
        const remove = EventTarget.prototype.removeEventListener;
        vi.spyOn(EventTarget.prototype, 'addEventListener').mockImplementation(function (type, listener, options) {
          if (type === 'mouseenter') attached.set(this, (attached.get(this) ?? new Set()).add(listener));
          return add.call(this, type, listener, options);
        });
        vi.spyOn(EventTarget.prototype, 'removeEventListener').mockImplementation(function (type, listener, options) {
          if (type === 'mouseenter') attached.get(this)?.delete(listener);
          return remove.call(this, type, listener, options);
        });
        const mostOnOneElement = () => Math.max(0, ...Array.from(attached.values(), (set) => set.size));

        const table = (round: number) => (
          <Table
            rowKey="id"
            data={Array.from({ length: 200 }, (_, id) => ({
              id,
              name: `row ${id} @${round}`,
            }))}
            columns={[{ colKey: 'name', title: 'Name' }]}
            scroll={{ type: 'virtual', rowHeight: 36, isFixedRowHeight: true }}
            maxHeight={300}
          />
        );
        const { rerender } = render(table(0));
        // the content element reaches useAffix in a later effect, listeners are attached in a timer
        await mockDelay(10);
        const initial = mostOnOneElement();
        expect(initial).toBeGreaterThan(0);

        for (let round = 1; round <= 10; round++) rerender(table(round));
        await mockDelay(10);
        expect(mostOnOneElement()).toBe(initial);
      });

      describe('virtual full rows and cell spans', () => {
        const columns = [{ colKey: 'id' }, { colKey: 'name' }];

        it('renders virtual full rows when the span callback does not cover business cells', () => {
          const spanData = Array.from({ length: 150 }, (_, id) => ({
            id: id + 1,
            name: `item ${id}`,
          }));
          const filtered = render(
            <Table
              data={spanData}
              columns={columns}
              rowKey="id"
              height={200}
              scroll={{ type: 'virtual' }}
              filterValue={{ name: 'item' }}
              filterRow="Filtered items"
              rowspanAndColspan={({ rowIndex, colIndex }) => (rowIndex === 0 && colIndex === 0 ? { colspan: 2 } : {})}
            />,
          );
          expect(filtered.getByText('Filtered items')).toBeVisible();
          expect(filtered.getByText('item 0')).toBeVisible();

          const callback = vi.fn(() => undefined);
          const { container } = render(
            <Table
              data={[]}
              columns={columns}
              rowKey="id"
              height={200}
              scroll={{ type: 'virtual', threshold: 1 }}
              firstFullRow="First"
              lastFullRow="Last"
              rowspanAndColspan={callback}
            />,
          );
          expect(Array.from(container.querySelectorAll('tbody tr'), (row) => row.textContent)).toEqual([
            'First',
            'Last',
          ]);
          expect(callback).not.toHaveBeenCalled();
        });

        it('only admits window rows from the current page when a full row makes an empty span map ready', () => {
          const rows = Array.from({ length: 150 }, (_, i) => ({ id: i + 1 }));
          const table = (current: number) => (
            <Table
              data={rows}
              columns={columns}
              rowKey="id"
              height={200}
              scroll={{ type: 'virtual', bufferSize: 15 }}
              firstFullRow="First"
              rowAttributes={({ row }) => ({ 'data-id': String(row.id) })}
              pagination={{ current, pageSize: 10, total: rows.length }}
              rowspanAndColspan={() => undefined}
            />
          );
          const { container, getByText, rerender } = render(table(15));
          const renderedIds = () =>
            Array.from(container.querySelectorAll('tbody tr[data-id]'), (tr) => +tr.getAttribute('data-id'));

          expect(getByText('First')).toBeVisible();
          expect(renderedIds()).toEqual([]);

          rerender(table(1));
          expect(renderedIds()).toEqual(rows.slice(0, 10).map((row) => row.id));
        });
      });
    });

    describe('virtual scroll container height synchronization', () => {
      const ROW_HEIGHT = 32;
      const HEADER_HEIGHT = 38;
      const virtualColumns: PrimaryTableCol[] = [
        { colKey: 'id', title: 'ID', width: 80 },
        { colKey: 'name', title: 'Name' },
      ];
      const createRows = (count = 150) =>
        Array.from({ length: count }, (_, index) => ({
          id: index + 1,
          name: `Row ${index + 1}`,
        }));

      test('recovers full visible rows after hidden initial mount and scaled open animation', async () => {
        let isHidden = true;
        let maxHeight = 500;
        const scale = 0.05;
        const getLayoutHeight = (element: HTMLElement) => {
          if (isHidden) return 0;
          const renderedRows = element.querySelectorAll('tbody tr').length;
          return Math.min(maxHeight, HEADER_HEIGHT + renderedRows * ROW_HEIGHT);
        };

        const resetElementMock = mockElementSizes([
          {
            selector: '.t-table__content',
            width: 600,
            height: (element: HTMLElement) => getLayoutHeight(element) * scale,
            clientWidth: 600,
            clientHeight: (element: HTMLElement) => getLayoutHeight(element),
            scrollWidth: 600,
            scrollHeight: 150 * ROW_HEIGHT,
          },
          {
            selector: 'tbody tr',
            width: 600,
            height: () => (isHidden ? 0 : ROW_HEIGHT),
          },
          {
            selector: 'thead tr',
            width: 600,
            height: () => (isHidden ? 0 : HEADER_HEIGHT),
          },
        ]);

        const resizeCallbacks = new Map<HTMLElement, () => void>();
        const disconnectSpy = vi.fn();
        const restoreResizeObserver = mockResizeObserver(
          {},
          {
            observe: (element: HTMLElement, callback: () => void) => {
              resizeCallbacks.set(element, callback);
            },
            disconnect: disconnectSpy,
          },
        );

        const data = createRows();
        const { container, unmount } = render(
          <Table
            rowKey="id"
            size="small"
            data={data}
            columns={virtualColumns}
            maxHeight={maxHeight}
            scroll={{ type: 'virtual' }}
          />,
        );

        try {
          const tableContent = container.querySelector('.t-table__content') as HTMLElement;
          const triggerResize = () => {
            resizeCallbacks.forEach((cb) => cb());
          };

          // 隐藏挂载阶段不应按 0 高度将初始 30 行裁减为仅剩 bufferSize（10 行）
          expect(container.querySelectorAll('tbody tr').length).toBe(30);

          // 模拟 Dialog 从 display: none 切换为 display: block 并处于 scale(0.05) 动画初期
          isHidden = false;
          act(() => {
            triggerResize();
          });
          await mockDelay(20);

          // 按布局高度 500px 与实测行高 32px 计算：lastIndex = 15，endIndex = 15 + 10 = 25
          expect(tableContent.clientHeight).toBe(500);
          expect(container.querySelectorAll('tbody tr').length).toBe(25);

          // 模拟容器进一步增高（如弹窗切换全屏），无需滚动即应自动扩展渲染行数
          maxHeight = 800;
          act(() => {
            triggerResize();
          });
          await waitFor(() => {
            expect(tableContent.clientHeight).toBe(800);
            expect(container.querySelectorAll('tbody tr').length).toBeGreaterThanOrEqual(30);
          });

          // 模拟非销毁弹窗关闭再重新打开
          isHidden = true;
          act(() => {
            triggerResize();
          });
          isHidden = false;
          maxHeight = 500;
          act(() => {
            triggerResize();
          });
          await waitFor(() => {
            expect(tableContent.clientHeight).toBe(500);
            expect(container.querySelectorAll('tbody tr').length).toBe(25);
          });

          unmount();
          expect(disconnectSpy).toHaveBeenCalled();
        } finally {
          restoreResizeObserver();
          resetElementMock();
        }
      });

      test('keeps full maxHeight when rendered inside Dialog during zoom-in animation', async () => {
        const maxHeight = 500;
        const scale = 0.05;
        const isInsideHiddenDialog = (element: HTMLElement) => {
          const dialogEl = element.closest<HTMLElement>('.t-dialog');
          return dialogEl?.style.display === 'none';
        };
        const getLayoutHeight = (element: HTMLElement) => {
          if (isInsideHiddenDialog(element)) return 0;
          const renderedRows = element.querySelectorAll('tbody tr').length;
          return Math.min(maxHeight, HEADER_HEIGHT + renderedRows * ROW_HEIGHT);
        };

        const resetElementMock = mockElementSizes([
          {
            selector: '.t-table__content',
            width: 600,
            height: (element: HTMLElement) => getLayoutHeight(element) * scale,
            clientWidth: 600,
            clientHeight: (element: HTMLElement) => getLayoutHeight(element),
            scrollWidth: 600,
            scrollHeight: 150 * ROW_HEIGHT,
          },
          {
            selector: 'tbody tr',
            width: 600,
            height: (element: HTMLElement) => (isInsideHiddenDialog(element) ? 0 : ROW_HEIGHT),
          },
          {
            selector: 'thead tr',
            width: 600,
            height: (element: HTMLElement) => (isInsideHiddenDialog(element) ? 0 : HEADER_HEIGHT),
          },
        ]);

        const restoreResizeObserver = mockResizeObserver();

        const { unmount } = render(
          <Dialog visible header="Virtual Table">
            <Table
              rowKey="id"
              size="small"
              data={createRows()}
              columns={virtualColumns}
              maxHeight={maxHeight}
              scroll={{ type: 'virtual' }}
            />
          </Dialog>,
        );

        try {
          await mockDelay(20);

          const tableContent = document.querySelector('.t-dialog .t-table__content') as HTMLElement;
          expect(tableContent).not.toBeNull();
          expect(tableContent.clientHeight).toBe(500);
          expect(document.querySelectorAll('.t-dialog tbody tr').length).toBeGreaterThanOrEqual(20);
        } finally {
          unmount();
          restoreResizeObserver();
          resetElementMock();
        }
      });

      test('keeps full visible rows when async data arrives during scaled open animation', async () => {
        const maxHeight = 500;
        const scale = 0.05;
        const getLayoutHeight = (element: HTMLElement) => {
          const renderedRows = element.querySelectorAll('tbody tr').length;
          return Math.min(maxHeight, HEADER_HEIGHT + renderedRows * ROW_HEIGHT);
        };

        const resetElementMock = mockElementSizes([
          {
            selector: '.t-table__content',
            width: 600,
            height: (element: HTMLElement) => getLayoutHeight(element) * scale,
            clientWidth: 600,
            clientHeight: (element: HTMLElement) => getLayoutHeight(element),
            scrollWidth: 600,
            scrollHeight: 150 * ROW_HEIGHT,
          },
          {
            selector: 'tbody tr',
            width: 600,
            height: ROW_HEIGHT,
          },
          {
            selector: 'thead tr',
            width: 600,
            height: HEADER_HEIGHT,
          },
        ]);

        const restoreResizeObserver = mockResizeObserver();

        const { container, rerender, unmount } = render(
          <Table
            rowKey="id"
            size="small"
            data={[]}
            columns={virtualColumns}
            maxHeight={maxHeight}
            scroll={{ type: 'virtual' }}
          />,
        );

        try {
          const asyncData = createRows();
          rerender(
            <Table
              rowKey="id"
              size="small"
              data={asyncData}
              columns={virtualColumns}
              maxHeight={maxHeight}
              scroll={{ type: 'virtual' }}
            />,
          );
          await mockDelay(20);

          const tableContent = container.querySelector('.t-table__content') as HTMLElement;
          expect(tableContent.clientHeight).toBe(500);
          expect(container.querySelectorAll('tbody tr').length).toBeGreaterThanOrEqual(20);
        } finally {
          unmount();
          restoreResizeObserver();
          resetElementMock();
        }
      });

      test('recovers visible rows after hidden mount without ResizeObserver', async () => {
        let isHidden = true;
        const maxHeight = 500;
        const scale = 0.05;
        const getLayoutHeight = (element: HTMLElement) => {
          if (isHidden) return 0;
          const renderedRows = element.querySelectorAll('tbody tr').length;
          return Math.min(maxHeight, HEADER_HEIGHT + renderedRows * ROW_HEIGHT);
        };

        const resetElementMock = mockElementSizes([
          {
            selector: '.t-table__content',
            width: 600,
            height: (element: HTMLElement) => getLayoutHeight(element) * scale,
            clientWidth: 600,
            clientHeight: (element: HTMLElement) => getLayoutHeight(element),
            scrollWidth: 600,
            scrollHeight: 150 * ROW_HEIGHT,
          },
          {
            selector: 'tbody tr',
            width: 600,
            height: () => (isHidden ? 0 : ROW_HEIGHT),
          },
        ]);

        const OriginResizeObserver = window.ResizeObserver;
        // 模拟无 ResizeObserver 环境，验证 setTimeout 兜底路径
        Object.defineProperty(window, 'ResizeObserver', {
          configurable: true,
          writable: true,
          value: undefined,
        });

        const { container, unmount } = render(
          <Table
            rowKey="id"
            size="small"
            data={createRows()}
            columns={virtualColumns}
            maxHeight={maxHeight}
            scroll={{ type: 'virtual' }}
          />,
        );

        try {
          expect(container.querySelectorAll('tbody tr').length).toBe(30);

          isHidden = false;
          await mockDelay(20);

          const tableContent = container.querySelector('.t-table__content') as HTMLElement;
          expect(tableContent.clientHeight).toBe(500);
          expect(container.querySelectorAll('tbody tr').length).toBe(25);
        } finally {
          unmount();
          Object.defineProperty(window, 'ResizeObserver', {
            configurable: true,
            writable: true,
            value: OriginResizeObserver,
          });
          resetElementMock();
        }
      });
    });

    test('virtual scroll keeps measured heights of all rows mounted in the same commit', async () => {
      const ROW_HEIGHT = 47;
      const TALL_ROW_HEIGHT = 113;
      const data = Array.from({ length: 200 }, (_, index) => ({
        id: index,
        tall: index % 7 === 3,
      }));
      const resetElementMock = mockElementSizes([
        { selector: '.t-table__content', clientHeight: 400 },
        {
          selector: 'tbody tr',
          height: (element: HTMLElement) => (element.querySelector('.tall-cell') ? TALL_ROW_HEIGHT : ROW_HEIGHT),
        },
      ]);
      const restoreResizeObserver = mockResizeObserver();

      const { container, unmount } = render(
        <Table
          rowKey="id"
          data={data}
          columns={[
            {
              colKey: 'id',
              cell: ({ row }) => <span className={row.tall ? 'tall-cell' : undefined}>{row.id}</span>,
            },
          ]}
          maxHeight={400}
          scroll={{ type: 'virtual' }}
        />,
      );

      try {
        await mockDelay(20);

        // 首屏挂载 30 行，其中第 3、10、17、24 行为高行，其余行按默认行高计算
        const cursor = container.querySelector<HTMLElement>('.t-table__virtual-scroll-cursor');
        const expectedHeight = data.length * ROW_HEIGHT + 4 * (TALL_ROW_HEIGHT - ROW_HEIGHT);
        expect(cursor?.style.transform).toBe(`translate(0, ${expectedHeight}px)`);
      } finally {
        unmount();
        restoreResizeObserver();
        resetElementMock();
      }
    });

    describe('virtual scroll keeps rows and scroll height in sync after updates', () => {
      const CONTAINER_HEIGHT = 400;
      const createRows = (count: number, height: number) =>
        Array.from({ length: count }, (_, id) => ({
          id,
          height,
          name: `row ${id}`,
        }));
      const getScrollHeight = (container: HTMLElement) => {
        const cursor = container.querySelector<HTMLElement>('.t-table__virtual-scroll-cursor');
        return Number(cursor?.style.transform.match(/, (\d+)px/)?.[1]);
      };
      const getRowIds = (container: HTMLElement) =>
        Array.from(container.querySelectorAll('tbody [data-row-id]')).map((el) =>
          Number(el.getAttribute('data-row-id')),
        );
      const columns: PrimaryTableCol[] = [
        {
          colKey: 'id',
          cell: ({ row }) => (
            <span data-row-id={row.id} data-row-height={row.height}>
              {row.name}
            </span>
          ),
        },
      ];
      const renderTable = (props: Partial<PrimaryTableProps>) => (
        <Table
          rowKey="id"
          data={[]}
          columns={columns}
          maxHeight={CONTAINER_HEIGHT}
          scroll={{ type: 'virtual' }}
          {...props}
        />
      );
      const scrollTo = async (container: HTMLElement, scrollTop: number) => {
        const content = container.querySelector('.t-table__content') as HTMLElement;
        content.scrollTop = scrollTop;
        fireEvent.scroll(content);
        await mockDelay(20);
      };

      let resetElementMock: () => void;
      let restoreResizeObserver: () => void;

      beforeEach(() => {
        resetElementMock = mockElementSizes([
          { selector: '.t-table__content', clientHeight: CONTAINER_HEIGHT },
          {
            selector: 'tbody tr',
            height: (element: HTMLElement) =>
              Number(element.querySelector('[data-row-height]')?.getAttribute('data-row-height')) || 0,
          },
        ]);
        restoreResizeObserver = mockResizeObserver();
      });

      afterEach(() => {
        restoreResizeObserver();
        resetElementMock();
      });

      test('renders the last rows when data shrinks far below the scrolled position', async () => {
        const data = createRows(400, 60);
        const { container, rerender } = render(renderTable({ data }));
        await mockDelay(20);
        await scrollTo(container, 390 * 47);

        rerender(renderTable({ data: data.slice(0, 200) }));
        await mockDelay(20);

        expect(getRowIds(container)).toContain(199);
      });

      test('rebuilds row positions when rowHeight changes', async () => {
        const data = createRows(200, 40);
        const getScroll = (rowHeight: number) => ({
          type: 'virtual' as const,
          isFixedRowHeight: true,
          rowHeight,
        });
        const { container, rerender } = render(renderTable({ data, scroll: getScroll(40) }));
        await mockDelay(20);
        expect(getScrollHeight(container)).toBe(8000);

        rerender(renderTable({ data, scroll: getScroll(80) }));
        await mockDelay(20);
        expect(getScrollHeight(container)).toBe(16000);

        // 3000 / 80 = 37.5，可视首行为第 37 行，向前保留 10 行
        await scrollTo(container, 3000);
        expect(getRowIds(container)[0]).toBe(27);
      });

      test.each([true, false])(
        'renders the last rows when rowHeight decreases at the bottom (isFixedRowHeight: %s)',
        async (isFixedRowHeight) => {
          const getProps = (rowHeight: number) => ({
            // 行数据每次重新生成，行会先于同步重新测量
            data: createRows(200, rowHeight),
            scroll: { type: 'virtual' as const, isFixedRowHeight, rowHeight },
          });
          const { container, rerender } = render(renderTable(getProps(80)));
          await mockDelay(20);
          await scrollTo(container, 200 * 80 - CONTAINER_HEIGHT);

          rerender(renderTable(getProps(40)));
          await mockDelay(20);
          // 可视区末行为第 199 行，向前保留 10 行
          expect(getRowIds(container)[0]).toBe(189);

          // 浏览器按新的总高度收回滚动位置后，继续向上滚动
          const scrollTop = getScrollHeight(container) - CONTAINER_HEIGHT;
          await scrollTo(container, scrollTop - 2000);
          expect(getRowIds(container)[0]).toBeLessThan(150);
        },
      );

      test('updates the offset when row heights change but the rendered range does not', async () => {
        const data = createRows(200, 40);
        const getScroll = (rowHeight: number) => ({
          type: 'virtual' as const,
          isFixedRowHeight: true,
          rowHeight,
        });
        const { container, rerender } = render(renderTable({ data, scroll: getScroll(80) }));
        await mockDelay(20);
        await scrollTo(container, 200 * 80 - CONTAINER_HEIGHT);

        rerender(renderTable({ data, scroll: getScroll(40) }));
        await mockDelay(20);
        expect(getRowIds(container)[0]).toBe(189);

        // 再次变小后仍渲染末尾 11 行，范围不变，但前 189 行的总高变小
        rerender(renderTable({ data, scroll: getScroll(30) }));
        await mockDelay(20);
        expect(getRowIds(container)[0]).toBe(189);
        expect(container.querySelector('tbody').style.transform).toBe(`translateY(${189 * 30}px)`);
      });

      test('does not measure rows at the index written by another table sharing the same data', async () => {
        const resizeCallbacks = new Map<HTMLElement, () => void>();
        const restoreRowObserver = mockResizeObserver(
          {},
          {
            observe: (element: HTMLElement, callback: () => void) => resizeCallbacks.set(element, callback),
          },
        );
        try {
          const data = createRows(300, 60);
          const { container } = render(renderTable({ data: data.filter((row) => row.id % 2 === 0) }));
          await mockDelay(20);
          const scrollHeight = getScrollHeight(container);

          // 另一张表使用全部数据，改写了共用行数据上的下标
          data.forEach((row, index) => Reflect.set(row, '__VIRTUAL_SCROLL_INDEX', index));
          act(() => resizeCallbacks.get(container.querySelector<HTMLElement>('tbody tr'))?.());
          await mockDelay(40);
          expect(getScrollHeight(container)).toBe(scrollHeight);
        } finally {
          restoreRowObserver();
        }
      });

      test('keeps measured scroll height when a row is edited at the bottom', async () => {
        const data = createRows(200, 60);
        const { container, rerender } = render(renderTable({ data }));
        await mockDelay(20);
        // 首次滚到底时才测得尾部行高，再滚一次对齐到实际底部
        await scrollTo(container, getScrollHeight(container) - CONTAINER_HEIGHT);
        await scrollTo(container, getScrollHeight(container) - CONTAINER_HEIGHT);
        const measuredHeight = getScrollHeight(container);
        expect(measuredHeight).toBeGreaterThan(200 * 47);

        rerender(
          renderTable({
            data: data.map((row) => (row.id === 197 ? { ...row, name: 'edited' } : row)),
          }),
        );
        // 更新后总高度不能短暂变小，否则滚动位置会被浏览器收回
        expect(getScrollHeight(container)).toBe(measuredHeight);
        await mockDelay(20);
        expect(getScrollHeight(container)).toBe(measuredHeight);
      });

      test('measures mounted rows again when their index changes', async () => {
        const data = createRows(200, 60).map((row) => (row.id < 5 ? { ...row, height: 200 } : row));
        const { container, rerender } = render(renderTable({ data }));
        await mockDelay(20);

        // 移除 5 个高行后，仍挂载的行沿用原有数据引用，只有下标变化
        rerender(renderTable({ data: data.slice(5) }));
        await mockDelay(20);

        // 首屏 30 行按 60px 记录，其余按默认 47px 估算，不应残留旧下标上的 200px
        expect(getScrollHeight(container)).toBe(195 * 47 + 30 * (60 - 47));
      });

      test('measures mounted rows again when they are resized', async () => {
        const resizeCallbacks = new Map<HTMLElement, () => void>();
        const restoreRowObserver = mockResizeObserver(
          {},
          {
            observe: (element: HTMLElement, callback: () => void) => resizeCallbacks.set(element, callback),
          },
        );
        try {
          const { container } = render(renderTable({ data: createRows(200, 120) }));
          await mockDelay(20);
          const scrollHeight = getScrollHeight(container);
          const mountedCount = getRowIds(container).length;

          // 行自身变矮（如容器变宽后不再换行），数据与渲染范围都不变
          const row = container.querySelector<HTMLElement>('tbody tr');
          container.querySelectorAll('[data-row-height]').forEach((el) => el.setAttribute('data-row-height', '60'));
          act(() => resizeCallbacks.get(row)?.());
          await mockDelay(40);

          expect(getScrollHeight(container)).toBe(scrollHeight - mountedCount * (120 - 60));
        } finally {
          restoreRowObserver();
        }
      });

      test('does not jump back when expanded rows make content higher than the estimated height', async () => {
        const data = createRows(200, 47);
        const { container } = render(
          renderTable({
            data,
            expandedRowKeys: data.map(({ id }) => id),
            expandedRow: () => 'detail',
          }),
        );
        await mockDelay(20);
        await scrollTo(container, 200 * 47 - 20);
        const [firstRowId] = getRowIds(container);
        expect(firstRowId).toBe(189);

        // 展开行不计入估算总高，scrollTop 可以超出 200 * 47
        await scrollTo(container, 200 * 47 + 20);
        expect(getRowIds(container)[0]).toBe(firstRowId);
      });

      test('measures mounted rows when data length grows beyond the threshold', async () => {
        const data = createRows(110, 60);
        const { container, rerender } = render(renderTable({ data: data.slice(0, 100) }));
        await mockDelay(20);
        expect(container.querySelector('.t-table__virtual-scroll-cursor')).toBeNull();

        // 前 100 行一直挂载且数据引用不变，开启虚拟滚动时下标尚未写入
        rerender(renderTable({ data }));
        await mockDelay(20);

        // 首屏 30 行按 60px 记录，其余按默认 47px 估算
        expect(getScrollHeight(container)).toBe(110 * 47 + 30 * (60 - 47));
      });

      test('fills the container when maxHeight is a percentage', async () => {
        const getContentHeight = (element: HTMLElement) => element.querySelectorAll('tbody tr').length * 47;
        const resetContentMock = mockElementSizes([
          // 父元素高 600px，首屏 9 行不足以撑满
          {
            selector: '.t-table__content',
            height: (element: HTMLElement) => Math.min(600, getContentHeight(element)),
          },
          { selector: '.t-table__content > table', height: getContentHeight },
          { selector: 'tbody tr', height: 47 },
        ]);
        try {
          const { container } = render(
            renderTable({
              data: createRows(200, 47),
              maxHeight: '100%',
              scroll: { type: 'virtual', bufferSize: 3 },
            }),
          );
          await mockDelay(200);
          expect(container.querySelector('.t-table__content').clientHeight).toBe(600);
          expect(getRowIds(container).length).toBeLessThanOrEqual(20);
        } finally {
          resetContentMock();
        }
      });

      test('does not keep adding rows when the container height is not limited', async () => {
        const getContentHeight = (element: HTMLElement) => element.querySelectorAll('tbody tr').length * 47;
        const resetContentMock = mockElementSizes([
          {
            selector: '.t-table__content',
            height: getContentHeight,
            // 滚动高度由占位元素撑开，更新前只有内容高度
            scrollHeight: (element: HTMLElement) => Math.max(getScrollHeight(element) || 0, getContentHeight(element)),
          },
          { selector: '.t-table__content > table', height: getContentHeight },
          { selector: 'tbody tr', height: 47 },
        ]);
        try {
          const { container } = render(renderTable({ data: createRows(1000, 47), maxHeight: undefined }));
          await mockDelay(200);

          // 首屏 30 行撑高容器后，只多渲染 bufferSize（10 行）
          expect(getRowIds(container).length).toBeGreaterThanOrEqual(30);
          expect(getRowIds(container).length).toBeLessThanOrEqual(41);

          // 滚到底时能看到最后一行，且行数同样不增长
          const content = container.querySelector('.t-table__content') as HTMLElement;
          await scrollTo(container, 1000 * 47 - content.clientHeight);
          await scrollTo(container, 1000 * 47 - content.clientHeight);
          await mockDelay(100);
          expect(getRowIds(container)).toContain(999);
          expect(getRowIds(container).length).toBeLessThanOrEqual(41);
        } finally {
          resetContentMock();
        }
      });
    });
  });
});
