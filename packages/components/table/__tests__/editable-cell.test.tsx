import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { act, fireEvent, mockDelay, mockTimeout, render, vi } from '@tdesign/internal-tests';

import { Input } from '../../input';
import { EnhancedTable, PrimaryTable } from '..';

import type { PrimaryTableProps } from '../interface';
import type { PrimaryTableCol, TableEditableCellConfig, TableRowData } from '../type';

const createData = (): TableRowData[] => [1, 2].map((id) => ({ id, name: `name${id}`, remark: `remark${id}` }));

const getCell = (container: HTMLElement, rowIndex: number, colIndex: number) =>
  container.querySelectorAll('tbody tr')[rowIndex].querySelectorAll('td')[colIndex];
const getInput = (cell: HTMLElement) => cell.querySelector('input');

const click = async (element: Element) => {
  fireEvent.click(element);
  await mockDelay(20);
};
const enterEdit = (cell: HTMLElement) => click(cell.querySelector('.t-table__cell--editable'));
const input = (cell: HTMLElement, value: string) => fireEvent.change(getInput(cell), { target: { value } });

interface EditableTableProps {
  edit?: TableEditableCellConfig<TableRowData>;
  tableProps?: Partial<PrimaryTableProps>;
  columns?: PrimaryTableCol[];
  onEdited?: (row: TableRowData, colKey: string) => void;
}

/** 编辑完成后用 newRowData 替换整行，与文档示例的保存方式一致 */
const EditableTable = ({ edit, tableProps, columns = [], onEdited }: EditableTableProps) => {
  const [data, setData] = useState(createData);
  const editableColumns = ['name', 'remark'].map((colKey) => ({
    colKey,
    title: colKey,
    edit: {
      component: Input,
      onEdited: ({ newRowData }) => {
        onEdited?.(newRowData, colKey);
        setData((prev) => prev.map((row) => (row.id === newRowData.id ? newRowData : row)));
      },
      ...edit,
    },
  }));
  return <PrimaryTable rowKey="id" data={data} columns={[...columns, ...editableColumns]} {...tableProps} />;
};

describe('Table editable cell', () => {
  describe('scenarios', () => {
    describe('exit editing by clicking inside the table', () => {
      test('clicking another editable cell saves and closes the previous one', async () => {
        const onEdited = vi.fn();
        const { container } = render(<EditableTable onEdited={onEdited} />);
        await enterEdit(getCell(container, 0, 0));
        input(getCell(container, 0, 0), 'new name');
        await enterEdit(getCell(container, 1, 1));

        expect(onEdited).toHaveBeenCalledTimes(1);
        expect(onEdited).toHaveBeenCalledWith(expect.objectContaining({ id: 1, name: 'new name' }), 'name');
        expect(getInput(getCell(container, 0, 0))).toBeNull();
        expect(getCell(container, 0, 0)).toHaveTextContent('new name');
        expect(getInput(getCell(container, 1, 1))).toHaveValue('remark2');
      });

      test('editing two cells of the same row in succession keeps both changes', async () => {
        const { container } = render(<EditableTable />);
        await enterEdit(getCell(container, 0, 0));
        input(getCell(container, 0, 0), 'new name');
        await enterEdit(getCell(container, 0, 1));
        input(getCell(container, 0, 1), 'new remark');
        await click(document.body);

        expect(getCell(container, 0, 0)).toHaveTextContent('new name');
        expect(getCell(container, 0, 1)).toHaveTextContent('new remark');
      });

      test('clicking an editable cell of another table saves and closes the previous one', async () => {
        const onEdited = vi.fn();
        const { container } = render(
          <>
            <EditableTable onEdited={onEdited} />
            <EditableTable />
          </>,
        );
        await enterEdit(getCell(container, 0, 0));
        input(getCell(container, 0, 0), 'new name');
        await enterEdit(getCell(container, 2, 0));

        expect(onEdited).toHaveBeenCalledTimes(1);
        expect(getInput(getCell(container, 0, 0))).toBeNull();
      });

      test('an invalid cell stays in editing with its error when another cell is clicked', async () => {
        const onEdited = vi.fn();
        const { container } = render(
          <EditableTable edit={{ rules: [{ required: true, message: 'required' }] }} onEdited={onEdited} />,
        );
        await enterEdit(getCell(container, 0, 0));
        input(getCell(container, 0, 0), '');
        await enterEdit(getCell(container, 1, 0));

        expect(onEdited).not.toHaveBeenCalled();
        expect(getInput(getCell(container, 0, 0))).toHaveValue('');
        expect(getCell(container, 0, 0)).toHaveTextContent('required');
      });

      test.each([
        ['row checkbox', 'tbody .t-checkbox input'],
        ['expand icon', 'tbody .t-table__expand-box'],
      ])('clicking the %s saves and closes the cell', async (_, selector) => {
        const onEdited = vi.fn();
        const { container } = render(
          <EditableTable
            columns={[{ colKey: 'row-select', type: 'multiple' }]}
            tableProps={{ expandedRow: () => 'expanded' }}
            onEdited={onEdited}
          />,
        );
        await enterEdit(getCell(container, 0, 2));
        input(getCell(container, 0, 2), 'new name');
        await click(container.querySelector(selector));

        expect(onEdited).toHaveBeenCalledTimes(1);
        expect(getInput(getCell(container, 0, 2))).toBeNull();
      });

      test('clicking the tree expand icon saves and closes the cell', async () => {
        const onEdited = vi.fn();
        const { container } = render(
          <EnhancedTable
            rowKey="id"
            tree={{ childrenKey: 'children' }}
            data={[
              {
                id: 1,
                name: 'name1',
                remark: 'remark1',
                children: [{ id: 2, name: 'name2', remark: 'remark2' }],
              },
            ]}
            columns={[
              { colKey: 'name', title: 'name' },
              {
                colKey: 'remark',
                title: 'remark',
                edit: { component: Input, onEdited },
              },
            ]}
          />,
        );
        await enterEdit(getCell(container, 0, 1));
        input(getCell(container, 0, 1), 'new remark');
        await click(container.querySelector('.t-table__tree-op-icon'));

        expect(onEdited).toHaveBeenCalledTimes(1);
        expect(onEdited.mock.calls[0][0].newRowData.remark).toBe('new remark');
      });

      test('a click that also reaches document validates and saves only once', async () => {
        const onEdited = vi.fn();
        const onRowValidate = vi.fn();
        const { container } = render(
          <EditableTable
            columns={[{ colKey: 'id', title: 'id' }]}
            tableProps={{ onRowValidate }}
            onEdited={onEdited}
          />,
        );
        await enterEdit(getCell(container, 0, 1));
        input(getCell(container, 0, 1), 'new name');
        await click(getCell(container, 1, 0));

        expect(onEdited).toHaveBeenCalledTimes(1);
        expect(onRowValidate).toHaveBeenCalledTimes(1);
      });
    });

    test('deleting the row being edited does not save it', async () => {
      const onEdited = vi.fn();
      const Demo = () => {
        const [data, setData] = useState(createData);
        return (
          <PrimaryTable
            rowKey="id"
            data={data}
            columns={[
              {
                colKey: 'name',
                title: 'name',
                edit: { component: Input, onEdited },
              },
              {
                colKey: 'operation',
                title: 'operation',
                cell: ({ row }) => (
                  <button
                    onClick={(e) => {
                      // 点击不会到达 document，只剩预约的退出编辑
                      e.nativeEvent.stopPropagation();
                      setData((prev) => prev.filter((item) => item.id !== row.id));
                    }}
                  >
                    delete
                  </button>
                ),
              },
            ]}
          />
        );
      };
      const { container } = render(<Demo />);
      await enterEdit(getCell(container, 0, 0));
      input(getCell(container, 0, 0), 'new name');
      await click(getCell(container, 0, 1).querySelector('button'));

      expect(container.querySelectorAll('tbody tr')).toHaveLength(1);
      expect(getCell(container, 0, 0)).toHaveTextContent('name2');
      expect(onEdited).not.toHaveBeenCalled();
    });

    describe('async validation', () => {
      const asyncRules = (validator: () => Promise<any>): TableEditableCellConfig<TableRowData> => ({
        rules: [{ validator, message: 'invalid' }],
      });
      const slowPass = () => mockTimeout(() => true, 60);

      test('clicking several cells before the validation returns saves only once', async () => {
        const onEdited = vi.fn();
        const { container } = render(<EditableTable edit={asyncRules(slowPass)} onEdited={onEdited} />);
        await enterEdit(getCell(container, 0, 0));
        input(getCell(container, 0, 0), 'new name');
        await enterEdit(getCell(container, 1, 0));
        await enterEdit(getCell(container, 1, 1));
        await mockDelay(150);

        expect(onEdited.mock.calls.filter(([row]) => row.id === 1)).toHaveLength(1);
        expect(getInput(getCell(container, 0, 0))).toBeNull();
        expect(getCell(container, 0, 0)).toHaveTextContent('new name');
      });

      test('exiting by abortEditOnEvent and then clicking another cell saves only once', async () => {
        const onEdited = vi.fn();
        const { container } = render(
          <EditableTable edit={{ ...asyncRules(slowPass), abortEditOnEvent: ['onBlur'] }} onEdited={onEdited} />,
        );
        await enterEdit(getCell(container, 0, 0));
        input(getCell(container, 0, 0), 'new name');
        fireEvent.blur(getInput(getCell(container, 0, 0)));
        await enterEdit(getCell(container, 1, 1));
        await mockDelay(150);

        expect(onEdited).toHaveBeenCalledTimes(1);
      });

      test('input typed again before the validation returns is kept and saved next time', async () => {
        const onEdited = vi.fn();
        const { container } = render(<EditableTable edit={asyncRules(slowPass)} onEdited={onEdited} />);
        await enterEdit(getCell(container, 0, 0));
        input(getCell(container, 0, 0), 'new');
        await enterEdit(getCell(container, 1, 1));
        input(getCell(container, 0, 0), 'new name');
        await mockDelay(100);
        expect(onEdited).not.toHaveBeenCalled();
        expect(getInput(getCell(container, 0, 0))).toHaveValue('new name');

        await click(document.body);
        await mockDelay(100);
        expect(onEdited).toHaveBeenCalledTimes(1);
        expect(getCell(container, 0, 0)).toHaveTextContent('new name');
      });

      test('a component reporting the same value after onBlur still saves', async () => {
        const Editor = React.forwardRef<HTMLInputElement, any>(({ value, onChange, onBlur }, ref) => (
          <input
            ref={ref}
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value)}
            onBlur={(e) => {
              onBlur(e);
              onChange(e.target.value);
            }}
          />
        ));
        const { container } = render(<EditableTable edit={{ component: Editor, abortEditOnEvent: ['onBlur'] }} />);
        await enterEdit(getCell(container, 0, 0));
        input(getCell(container, 0, 0), 'new name');
        fireEvent.blur(getInput(getCell(container, 0, 0)));
        await mockDelay(20);
        expect(getInput(getCell(container, 0, 0))).toBeNull();
        expect(getCell(container, 0, 0)).toHaveTextContent('new name');
      });

      test('a slow validation does not overwrite another cell of the same row saved earlier', async () => {
        // 只有 name 列的校验较慢，remark 列先保存
        const validator = (value: string) => (value === 'new name' ? mockTimeout(() => true, 120) : true);
        const { container } = render(<EditableTable edit={{ rules: [{ validator, message: 'invalid' }] }} />);
        await enterEdit(getCell(container, 0, 0));
        input(getCell(container, 0, 0), 'new name');
        await enterEdit(getCell(container, 0, 1));
        input(getCell(container, 0, 1), 'new remark');
        await click(document.body);
        expect(getCell(container, 0, 1)).toHaveTextContent('new remark');
        await mockDelay(150);

        expect(getCell(container, 0, 0)).toHaveTextContent('new name');
        expect(getCell(container, 0, 1)).toHaveTextContent('new remark');
      });

      test('a click right after saving and before rendering does not save again', async () => {
        const onEdited = vi.fn(() => {
          if (onEdited.mock.calls.length === 1) document.body.click();
        });
        const { container } = render(<EditableTable onEdited={onEdited} />);
        await enterEdit(getCell(container, 0, 0));
        input(getCell(container, 0, 0), 'new name');
        await click(document.body);

        expect(onEdited).toHaveBeenCalledTimes(1);
        expect(getInput(getCell(container, 0, 0))).toBeNull();
        expect(getCell(container, 0, 0)).toHaveTextContent('new name');
      });

      test('a validation that never returns does not block the next one', async () => {
        const onEdited = vi.fn();
        const validator = vi.fn(() =>
          validator.mock.calls.length > 1 ? Promise.resolve(true) : new Promise(() => {}),
        );
        const { container } = render(<EditableTable edit={asyncRules(validator)} onEdited={onEdited} />);
        await enterEdit(getCell(container, 0, 0));
        input(getCell(container, 0, 0), 'new name');
        await click(document.body);
        expect(onEdited).not.toHaveBeenCalled();
        await click(document.body);

        expect(onEdited).toHaveBeenCalledTimes(1);
        expect(getInput(getCell(container, 0, 0))).toBeNull();
      });

      test('an error thrown by onRowValidate does not block the next save', async () => {
        const onEdited = vi.fn();
        const onError = vi.fn();
        const listeners = process.listeners('unhandledRejection');
        process.removeAllListeners('unhandledRejection');
        process.on('unhandledRejection', onError);
        const onRowValidate = vi.fn(() => {
          if (onRowValidate.mock.calls.length === 1) throw new Error('onRowValidate error');
        });
        const { container } = render(
          <EditableTable
            edit={{ rules: [{ required: true, message: 'required' }] }}
            tableProps={{ onRowValidate }}
            onEdited={onEdited}
          />,
        );
        await enterEdit(getCell(container, 0, 0));
        input(getCell(container, 0, 0), 'new name');
        await click(document.body);
        await click(document.body);
        process.removeAllListeners('unhandledRejection');
        listeners.forEach((listener) => process.on('unhandledRejection', listener));

        expect(onError).toHaveBeenCalledTimes(1);
        expect(onEdited).toHaveBeenCalledTimes(1);
      });

      test('the same value can be saved again after it was saved', async () => {
        const onEdited = vi.fn();
        const { container } = render(
          <PrimaryTable
            rowKey="id"
            data={createData()}
            columns={[
              {
                colKey: 'name',
                title: 'name',
                edit: { component: Input, onEdited },
              },
            ]}
          />,
        );
        // data 没有更新，再次输入相同的值仍需触发
        const save = async () => {
          await enterEdit(getCell(container, 0, 0));
          input(getCell(container, 0, 0), 'new name');
          await click(document.body);
        };
        await save();
        expect(onEdited).toHaveBeenCalledTimes(1);
        await save();
        expect(onEdited).toHaveBeenCalledTimes(2);
      });

      test('the same value can be saved again when restoring the old value is batched with the change', async () => {
        const onEdited = vi.fn();
        let change: (value: string) => void;
        const Editor = React.forwardRef<HTMLSpanElement, any>(({ value, onChange }, ref) => {
          change = onChange;
          return <span ref={ref}>{value}</span>;
        });
        // data 没有更新，如保存失败
        render(
          <PrimaryTable
            rowKey="id"
            data={createData().slice(0, 1)}
            columns={[
              {
                colKey: 'name',
                title: 'name',
                edit: {
                  component: Editor,
                  keepEditMode: true,
                  abortEditOnEvent: ['onChange'],
                  onEdited,
                },
              },
            ]}
          />,
        );
        // 异步 act 中的更新会等到校验返回后才渲染，与组件在异步回调中触发 onChange 时相同
        const save = () =>
          act(async () => {
            change('new name');
            await mockTimeout(() => true, 20);
          });
        await save();
        expect(onEdited).toHaveBeenCalledTimes(1);
        await save();
        expect(onEdited).toHaveBeenCalledTimes(2);
        await save();
        expect(onEdited).toHaveBeenCalledTimes(3);
      });

      test('a value changed during the validation is still saved', async () => {
        const onEdited = vi.fn();
        const { container } = render(<EditableTable edit={asyncRules(slowPass)} onEdited={onEdited} />);
        await enterEdit(getCell(container, 0, 0));
        input(getCell(container, 0, 0), 'first');
        await enterEdit(getCell(container, 1, 0));
        input(getCell(container, 0, 0), 'second');
        await enterEdit(getCell(container, 1, 1));
        await mockDelay(150);

        expect(onEdited).toHaveBeenLastCalledWith(expect.objectContaining({ id: 1, name: 'second' }), 'name');
        expect(getCell(container, 0, 0)).toHaveTextContent('second');
      });

      test('an invalid cell can be validated again by another click', async () => {
        const onEdited = vi.fn();
        const validator = vi.fn(() => mockTimeout(() => validator.mock.calls.length > 1, 10));
        const { container } = render(<EditableTable edit={asyncRules(validator)} onEdited={onEdited} />);
        await enterEdit(getCell(container, 0, 0));
        input(getCell(container, 0, 0), 'new name');
        await click(document.body);
        await mockDelay(50);
        expect(onEdited).not.toHaveBeenCalled();
        await click(document.body);
        await mockDelay(50);
        expect(onEdited).toHaveBeenCalledTimes(1);
      });
    });

    test('clicking the editor itself or its portal content keeps editing', async () => {
      const Editor = React.forwardRef<HTMLSpanElement, { value?: string }>(({ value }, ref) => (
        <span ref={ref}>
          <input readOnly value={value} />
          {createPortal(
            <table className="t-table picker">
              <tbody />
            </table>,
            document.body,
          )}
        </span>
      ));
      const { container } = render(<EditableTable edit={{ component: Editor }} />);
      await enterEdit(getCell(container, 0, 0));
      await click(getInput(getCell(container, 0, 0)));
      expect(getInput(getCell(container, 0, 0))).not.toBeNull();
      await click(document.querySelector('.picker'));
      expect(getInput(getCell(container, 0, 0))).not.toBeNull();
    });

    test('newRowData contains the latest row when data is refreshed during editing', async () => {
      const onEdited = vi.fn();
      const columns = [{ colKey: 'name', title: 'name', edit: { component: Input, onEdited } }];
      const data = createData();
      const { container, rerender } = render(<PrimaryTable rowKey="id" data={data} columns={columns} />);
      await enterEdit(getCell(container, 0, 0));
      input(getCell(container, 0, 0), 'new name');
      act(() => {
        rerender(
          <PrimaryTable rowKey="id" data={data.map((row) => ({ ...row, remark: 'refreshed' }))} columns={columns} />,
        );
      });
      await click(document.body);

      expect(onEdited.mock.calls[0][0].newRowData).toMatchObject({
        name: 'new name',
        remark: 'refreshed',
      });
    });

    describe('keepEditMode', () => {
      test('changed cells are saved in succession when another cell is clicked', async () => {
        const onEdited = vi.fn();
        const { container } = render(<EditableTable edit={{ keepEditMode: true }} onEdited={onEdited} />);
        input(getCell(container, 0, 0), 'new name');
        await click(getInput(getCell(container, 0, 1)));
        input(getCell(container, 0, 1), 'new remark');
        await click(document.body);

        expect(onEdited).toHaveBeenLastCalledWith({ id: 1, name: 'new name', remark: 'new remark' }, 'remark');
        expect(getInput(getCell(container, 0, 0))).toHaveValue('new name');
      });

      test('unchanged cells are not validated when another cell is clicked', async () => {
        const onRowValidate = vi.fn();
        const { container } = render(
          <EditableTable
            edit={{
              keepEditMode: true,
              rules: [{ min: 20, message: 'too short' }],
            }}
            tableProps={{ onRowValidate }}
          />,
        );
        await click(getInput(getCell(container, 0, 0)));
        await click(getInput(getCell(container, 1, 1)));

        expect(onRowValidate).not.toHaveBeenCalled();
        expect(container).not.toHaveTextContent('too short');
      });
    });
  });
});
