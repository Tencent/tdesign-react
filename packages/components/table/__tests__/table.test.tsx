import React, { useState } from 'react';
import { act, createEvent, fireEvent, mockDelay, mockElementSizes, render, vi, waitFor } from '@test/utils';

import { Table } from '..';

import type { BaseTableProps, PrimaryTableProps, PrimaryTableRef } from '../interface';
import type { FilterType, FilterValue, PrimaryTableCol, TableRowData } from '../type';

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

    describe('fixed column position recalculation', () => {
      const fixedData = [
        {
          id: 1,
          name: 'Name',
          status: 'Status',
          detail: 'Detail',
          action: 'Edit',
        },
      ];

      const fixedColumns: PrimaryTableCol[] = [
        { colKey: 'row-select', type: 'multiple', fixed: 'left', width: 46 },
        { colKey: 'name', title: 'Name', fixed: 'left', width: 120 },
        { colKey: 'status', title: 'Status', width: 200 },
        { colKey: 'detail', title: 'Detail', fixed: 'right', width: 120 },
        { colKey: 'action', title: 'Action', fixed: 'right', width: 80 },
      ];

      const createColumnWidthMock = (columnWidths: Record<string, number>) =>
        mockElementSizes([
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
            width: (element: HTMLElement) => columnWidths[element.dataset.colkey] ?? 100,
            height: 40,
          },
          { selector: '*', width: 600, height: 200 },
        ]);

      const stubResizeObserver = () => {
        const callbacks: ResizeObserverCallback[] = [];
        const observe = vi.fn();
        const unobserve = vi.fn();
        const disconnect = vi.fn();
        const constructorSpy = vi.fn(function ResizeObserverMock(cb: ResizeObserverCallback) {
          callbacks.push(cb);
          return {
            observe,
            unobserve,
            disconnect,
          };
        });
        vi.stubGlobal('ResizeObserver', constructorSpy);
        return {
          callbacks,
          constructorSpy,
          observe,
          unobserve,
          disconnect,
        };
      };

      it('recalculates fixed column offsets on ancestor animationend with latest fixed state', async () => {
        const columnWidths: Record<string, number> = {
          'row-select': 32.8,
          name: 85.6,
          status: 142,
          detail: 85.6,
          action: 57,
        };
        const resetElementMock = createColumnWidthMock(columnWidths);
        stubResizeObserver();

        try {
          const { container, getByTestId } = render(
            <div>
              <div data-testid="outside-node" />
              <div data-testid="dialog-wrapper">
                <Table rowKey="id" data={fixedData} columns={fixedColumns} tableLayout="fixed" />
              </div>
            </div>,
          );

          const getNameTh = () => container.querySelector('th[data-colkey="name"]') as HTMLElement;
          const getDetailTh = () => container.querySelector('th[data-colkey="detail"]') as HTMLElement;
          const getNameTd = () => container.querySelector('tbody tr td:nth-child(2)') as HTMLElement;

          await waitFor(() => {
            expect(getNameTh()).toHaveStyle({ left: '32.8px' });
            expect(getNameTd()).toHaveStyle({ left: '32.8px' });
            expect(getDetailTh()).toHaveStyle({ right: '57px' });
          });

          columnWidths['row-select'] = 46;
          columnWidths.name = 120;
          columnWidths.status = 200;
          columnWidths.detail = 120;
          columnWidths.action = 80;

          // 非祖先节点的 animationend 不应触发重新计算
          await act(async () => {
            getByTestId('outside-node').dispatchEvent(new Event('animationend', { bubbles: true }));
          });
          expect(getNameTh()).toHaveStyle({ left: '32.8px' });
          expect(getDetailTh()).toHaveStyle({ right: '57px' });

          // 祖先容器动画结束（如 Dialog 缩放动画）后应使用最新的 isFixedColumn 重新计算偏移量
          await act(async () => {
            getByTestId('dialog-wrapper').dispatchEvent(new Event('animationend', { bubbles: true }));
          });

          await waitFor(() => {
            expect(getNameTh()).toHaveStyle({ left: '46px' });
            expect(getNameTd()).toHaveStyle({ left: '46px' });
            expect(getDetailTh()).toHaveStyle({ right: '80px' });
          });
        } finally {
          vi.unstubAllGlobals();
          resetElementMock();
        }
      });

      it('recalculates fixed column offsets on ResizeObserver without recreating observer', async () => {
        const columnWidths: Record<string, number> = {
          'row-select': 32.8,
          name: 85.6,
          status: 142,
          detail: 85.6,
          action: 57,
        };
        const resetElementMock = createColumnWidthMock(columnWidths);
        const { callbacks, constructorSpy, observe, unobserve, disconnect } = stubResizeObserver();
        const tableRef = React.createRef<PrimaryTableRef>();

        try {
          const { container, unmount } = render(
            <Table ref={tableRef} rowKey="id" data={fixedData} columns={fixedColumns} tableLayout="fixed" />,
          );

          const cachedRefreshTable = tableRef.current.refreshTable;
          const getNameTh = () => container.querySelector('th[data-colkey="name"]') as HTMLElement;
          const getDetailTh = () => container.querySelector('th[data-colkey="detail"]') as HTMLElement;

          await waitFor(() => {
            expect(getNameTh()).toHaveStyle({ left: '32.8px' });
            expect(getDetailTh()).toHaveStyle({ right: '57px' });
          });

          expect(constructorSpy).toHaveBeenCalledTimes(1);
          expect(observe).toHaveBeenCalledTimes(1);
          expect(callbacks).toHaveLength(1);

          columnWidths['row-select'] = 46;
          columnWidths.name = 120;
          columnWidths.detail = 120;
          columnWidths.action = 80;

          await act(async () => {
            callbacks[0]([], {} as ResizeObserver);
          });

          await waitFor(() => {
            expect(getNameTh()).toHaveStyle({ left: '46px' });
            expect(getDetailTh()).toHaveStyle({ right: '80px' });
          });

          // 更新固定列位置后不应重建 ResizeObserver，且缓存的 ref.refreshTable 保持稳定并使用最新状态
          expect(constructorSpy).toHaveBeenCalledTimes(1);
          expect(observe).toHaveBeenCalledTimes(1);
          expect(tableRef.current.refreshTable).toBe(cachedRefreshTable);

          columnWidths['row-select'] = 54;
          columnWidths.action = 92;

          await act(async () => {
            cachedRefreshTable();
          });

          await waitFor(() => {
            expect(getNameTh()).toHaveStyle({ left: '54px' });
            expect(getDetailTh()).toHaveStyle({ right: '92px' });
          });

          unmount();
          expect(unobserve).toHaveBeenCalledTimes(1);
          expect(disconnect).toHaveBeenCalledTimes(1);
        } finally {
          vi.unstubAllGlobals();
          resetElementMock();
        }
      });

      it('recalculates fixed column offsets on window resize fallback with latest columns', async () => {
        const columnWidths: Record<string, number> = {
          'row-select': 46,
          name: 120,
          status: 100,
          detail: 200,
        };
        const resetElementMock = createColumnWidthMock(columnWidths);
        vi.stubGlobal('ResizeObserver', undefined);

        const initialColumns: PrimaryTableCol[] = [
          { colKey: 'row-select', type: 'multiple', fixed: 'left', width: 46 },
          { colKey: 'name', title: 'Name', fixed: 'left', width: 120 },
          { colKey: 'status', title: 'Status', width: 100 },
          { colKey: 'detail', title: 'Detail', width: 200 },
        ];
        const updatedColumns: PrimaryTableCol[] = [
          { colKey: 'row-select', type: 'multiple', fixed: 'left', width: 46 },
          { colKey: 'name', title: 'Name', fixed: 'left', width: 120 },
          { colKey: 'status', title: 'Status', fixed: 'left', width: 100 },
          { colKey: 'detail', title: 'Detail', width: 200 },
        ];

        try {
          const { container, rerender } = render(
            <Table rowKey="id" data={fixedData} columns={initialColumns} tableLayout="fixed" />,
          );

          const getNameTh = () => container.querySelector('th[data-colkey="name"]') as HTMLElement;
          const getStatusTh = () => container.querySelector('th[data-colkey="status"]') as HTMLElement;

          await waitFor(() => {
            expect(getNameTh()).toHaveStyle({ left: '46px' });
          });

          rerender(<Table rowKey="id" data={fixedData} columns={updatedColumns} tableLayout="fixed" />);

          await waitFor(() => {
            expect(getStatusTh()).toHaveStyle({ left: '166px' });
            expect(getStatusTh()).toHaveClass('t-table__cell--fixed-left-last');
            expect(getNameTh()).not.toHaveClass('t-table__cell--fixed-left-last');
          });

          columnWidths['row-select'] = 60;
          columnWidths.name = 140;

          await act(async () => {
            window.dispatchEvent(new Event('resize'));
          });

          await waitFor(() => {
            expect(getNameTh()).toHaveStyle({ left: '60px' });
            expect(getStatusTh()).toHaveStyle({ left: '200px' });
            expect(getStatusTh()).toHaveClass('t-table__cell--fixed-left-last');
            expect(getNameTh()).not.toHaveClass('t-table__cell--fixed-left-last');
          });
        } finally {
          vi.unstubAllGlobals();
          resetElementMock();
        }
      });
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
      const ROW_COUNT = 200;
      const LIST = ['主机', '配件'];

      function getFilterData(): TableRowData[] {
        return new Array(ROW_COUNT).fill(null).map((_, index) => ({
          id: index,
          name: `name-${index}`,
          // 前 20 条为 “配件”，筛选后数据量会低于虚拟滚动阈值 100
          category: index < 20 ? LIST[1] : LIST[0],
        }));
      }

      const ALL_DATA = getFilterData();

      function CustomFilter(props: { defaultSelected?: string[]; onChange?: (val: string[]) => void }) {
        const { defaultSelected = [], onChange } = props;
        const [selected, setSelected] = useState<string[]>(defaultSelected);
        return (
          <div className="custom-filter">
            {LIST.map((item) => (
              <label key={item}>
                <input
                  type="checkbox"
                  data-value={item}
                  checked={selected.includes(item)}
                  onChange={() => {
                    const next = selected.includes(item) ? selected.filter((v) => v !== item) : [...selected, item];
                    setSelected(next);
                    onChange?.(next);
                  }}
                />
                {item}
              </label>
            ))}
          </div>
        );
      }

      function VirtualFilterTable(props: { headerAffixedTop?: boolean }) {
        const [filterValue, setFilterValue] = useState<FilterValue>({});
        const data = ALL_DATA.filter((row) => {
          const val = (filterValue.category as string[]) || [];
          return !val.length || val.includes(row.category as string);
        });
        const columns: PrimaryTableCol[] = [
          { colKey: 'name', title: 'Name', width: 100 },
          {
            colKey: 'category',
            title: 'Category',
            width: 100,
            filter: {
              type: 'custom' as FilterType,
              component: CustomFilter,
              props: {
                defaultSelected: (filterValue.category as string[]) || [],
              },
              resetValue: [],
            },
          },
        ];
        return (
          <Table
            rowKey="id"
            data={data}
            columns={columns}
            maxHeight={200}
            scroll={{ type: 'virtual' }}
            headerAffixedTop={props.headerAffixedTop}
            filterValue={filterValue}
            onFilterChange={(val) => setFilterValue(val)}
          />
        );
      }

      const getPopups = () => document.querySelectorAll('.t-table__filter-pop-content');

      describe('Virtual scroll', () => {
        const { scrollTo } = HTMLElement.prototype;
        const descriptors: Array<[string, PropertyDescriptor]> = [];
        let layoutMock: (() => void) | undefined;
        const hadOwnBoundingRect = Object.prototype.hasOwnProperty.call(HTMLElement.prototype, 'getBoundingClientRect');
        const originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;

        function mockSize(prop: string, value: number) {
          const origin = Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop);
          if (origin) descriptors.push([prop, origin]);
          Object.defineProperty(HTMLElement.prototype, prop, {
            configurable: true,
            get: () => value,
          });
        }

        beforeAll(() => {
          mockSize('clientWidth', 800);
          mockSize('clientHeight', 200);
          mockSize('scrollHeight', 4000);
          mockSize('scrollWidth', 800);
          layoutMock = mockElementSizes([
            {
              selector: '.t-table__content',
              width: 800,
              height: 200,
              scrollWidth: 800,
              scrollHeight: 4000,
            },
            { selector: 'thead', width: 800, height: 200 },
            { selector: 'tbody', width: 800, height: 200 },
            { selector: 'tr', width: 800, height: 200 },
          ]);
          // jsdom 未实现 Element.scrollTo
          HTMLElement.prototype.scrollTo = function scrollTo() {
            // do nothing
          };
          HTMLElement.prototype.getBoundingClientRect = function getBoundingClientRect() {
            return {
              width: 800,
              height: 200,
              top: 0,
              left: 0,
              right: 800,
              bottom: 200,
              x: 0,
              y: 0,
            } as DOMRect;
          };
        });

        afterAll(() => {
          layoutMock?.();
          descriptors.forEach(([prop, descriptor]) => Object.defineProperty(HTMLElement.prototype, prop, descriptor));
          HTMLElement.prototype.scrollTo = scrollTo;
          if (hadOwnBoundingRect) {
            HTMLElement.prototype.getBoundingClientRect = originalGetBoundingClientRect;
          } else {
            delete HTMLElement.prototype.getBoundingClientRect;
          }
        });

        it('filter and virtual header rendering keep a single popup instance', async () => {
          const { container } = render(<VirtualFilterTable />);

          await waitFor(() => {
            expect(container.querySelectorAll('thead').length).toBe(2);
          });

          const icons = container.querySelectorAll('.t-table__filter-icon');
          expect(icons.length).toBe(2);

          // 模拟用户点击视觉上位于最顶层的吸顶表头筛选图标
          fireEvent.click(icons[0].firstChild as Element);

          await waitFor(() => {
            expect(document.querySelectorAll('.t-table__filter-pop-content').length).toBe(1);
          });
        });

        it('filterValue and virtual threshold changes keep popup state synchronized', async () => {
          const { container } = render(<VirtualFilterTable />);

          await waitFor(() => {
            expect(container.querySelectorAll('thead').length).toBe(2);
          });

          const icons = container.querySelectorAll('.t-table__filter-icon');
          fireEvent.click(icons[0].firstChild as Element);

          await waitFor(() => {
            expect(document.querySelectorAll('.t-table__filter-pop-content').length).toBe(1);
          });

          const checkbox = document.querySelector('.custom-filter input[data-value="配件"]') as HTMLInputElement;
          fireEvent.click(checkbox);

          // 数据量降到阈值以下，吸顶表头被销毁
          await waitFor(() => {
            expect(container.querySelectorAll('thead').length).toBe(1);
          });

          expect(getPopups().length).toBe(1);
          const checkedBoxes = document.querySelectorAll('.custom-filter input:checked');
          expect(checkedBoxes.length).toBe(1);
          expect((checkedBoxes[0] as HTMLInputElement).dataset.value).toBe('配件');

          // 取消筛选，数据量回到阈值之上，吸顶表头重建，浮层仍然只有一个
          fireEvent.click(document.querySelector('.custom-filter input[data-value="配件"]'));
          await waitFor(() => {
            expect(container.querySelectorAll('thead').length).toBe(2);
          });
          expect(getPopups().length).toBe(1);
        });

        it('affixed header filter trigger toggles the active popup closed', async () => {
          const { container } = render(<VirtualFilterTable />);

          await waitFor(() => {
            expect(container.querySelectorAll('thead').length).toBe(2);
          });

          const affixedIcon = container.querySelectorAll('.t-table__filter-icon')[0].firstChild as Element;
          fireEvent.click(affixedIcon);
          await waitFor(() => {
            expect(getPopups().length).toBe(1);
          });

          // 吸顶表头的图标并非浮层 trigger，document mousedown 不应先关闭浮层导致再次打开
          fireEvent.mouseDown(affixedIcon);
          fireEvent.click(affixedIcon);
          await waitFor(() => {
            expect(getPopups().length).toBe(0);
          });
        });

        it('matching colKey filter triggers transfer popup ownership between tables', async () => {
          const { container } = render(
            <>
              <VirtualFilterTable />
              <VirtualFilterTable />
            </>,
          );

          await waitFor(() => {
            expect(container.querySelectorAll('thead').length).toBe(4);
          });

          const tables = container.querySelectorAll('.t-table');
          const iconOf = (tableIndex: number) =>
            tables[tableIndex].querySelectorAll('.t-table__filter-icon')[0].firstChild as Element;

          fireEvent.click(iconOf(0));
          await waitFor(() => {
            expect(getPopups().length).toBe(1);
          });

          // 另一个表格的同名列图标不属于当前表格，应正常关闭当前浮层并打开自己的浮层
          fireEvent.mouseDown(iconOf(1));
          fireEvent.click(iconOf(1));
          await waitFor(() => {
            expect(getPopups().length).toBe(1);
          });
        });

        it('headerAffixedTop assigns filter popup ownership to the affixed trigger', async () => {
          const { container } = render(<VirtualFilterTable headerAffixedTop />);

          await waitFor(() => {
            expect(container.querySelectorAll('thead').length).toBe(2);
          });

          const affixedIcon = container.querySelectorAll('.t-table__filter-icon')[0].firstChild as Element;
          fireEvent.click(affixedIcon);

          await waitFor(() => {
            expect(getPopups().length).toBe(1);
          });
          // 浮层挂在吸顶表头的图标上，保证滚动吸顶后浮层定位正确
          const icons = container.querySelectorAll('.t-table__filter-icon');
          expect((icons[0].firstChild as Element).classList.contains('t-popup-open')).toBe(true);
          expect((icons[1].firstChild as Element).classList.contains('t-popup-open')).toBe(false);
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
  });
});
