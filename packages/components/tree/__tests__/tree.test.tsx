import React from 'react';
import { fireEvent, mockDelay, mockTimeout, render, vi, waitFor } from '@tdesign/internal-tests';

import Button from '../../button';
import Tree from '../Tree';

import type { TdTreeProps, TreeInstanceFunctions } from '../type';

describe('Tree', () => {
  const items = [
    {
      label: '第 1 段',
      value: 1,
      children: [
        {
          label: '第 1-1 段',
          value: '1-1',
        },
        {
          label: '第 1-2 段',
          value: '1-2',
        },
      ],
    },
    {
      label: '第 2 段',
      value: 2,
    },
  ];
  async function renderTreeWithProps(props?: TdTreeProps) {
    const ref = {
      current: null as TreeInstanceFunctions | null,
    };
    const result = render(<Tree data={items} label={() => '自定义节点标签'} {...props} ref={ref} />);
    return {
      ...result,
      ref,
    };
  }

  function getTreeDefaultMount(
    TreeComponent: typeof Tree,
    props?: Partial<TdTreeProps>,
    events?: Record<string, unknown>,
  ) {
    return render(<TreeComponent data={items} {...props} {...events} />);
  }

  describe('props', () => {
    it('expanded[array<TreeNodeValue>]', async () => {
      const { container } = await renderTreeWithProps({
        expanded: [1, '1-2', '1-2', 2],
      });

      await mockDelay(300);
      const allItems = container.querySelectorAll('.t-tree__item');
      expect(allItems.length).toBe(4);
      const nodeOpenItems = container.querySelectorAll('.t-tree__item--open');
      // only set expanded when node has children
      // or children is `true` when the tree is lazy
      expect(nodeOpenItems.length).toBe(1);
    });

    it('data[array<TreeOptionData>]', async () => {
      const data = [
        {
          label: '第 1 段',
          value: 1,
          loading: true,
          expanded: true,
          children: [
            {
              label: '第 1-1 段',
              value: '1-1',
            },
          ],
        },
        {
          label: '第 2 段',
          value: 2,
        },
      ];
      const { container } = await renderTreeWithProps({ data });
      await mockDelay(300);
      expect(container.querySelectorAll('.t-loading').length).toBe(1);

      const { container: emptyContainer } = render(<Tree data={[]} />);
      await mockTimeout(() => {
        expect(emptyContainer.querySelector('.t-tree')).toHaveTextContent('暂无数据');
      });
    });

    it('activeMultiple', async () => {
      const onActiveFn1 = vi.fn();
      const { container } = getTreeDefaultMount(
        Tree,
        { activable: true, defaultActived: [1], activeMultiple: true },
        { onActive: onActiveFn1 },
      );
      await mockDelay(300);
      expect(container.querySelectorAll('.t-tree__item').length).toBe(2);
      fireEvent.click(container.querySelector('.t-tree__item:nth-child(2)'));
      await mockDelay(300);
      expect(container.querySelectorAll('.t-tree__item.t-is-active').length).toBe(2);
      expect(onActiveFn1).toHaveBeenCalled();
      expect(onActiveFn1.mock.calls[0][0]).toEqual([1, 2]);
    });

    it('actived[array<TreeNodeValue>]', async () => {
      const onActiveFn1 = vi.fn();
      const { container } = getTreeDefaultMount(Tree, { activable: true, actived: [1] }, { onActive: onActiveFn1 });
      await mockDelay(300);
      expect(container.querySelectorAll('.t-tree__item').length).toBe(2);
      fireEvent.click(container.querySelector('.t-tree__item:nth-child(2)'));
      await mockDelay(300);
      expect(container.querySelectorAll('.t-tree__item.t-is-active').length).toBe(1);
      expect(onActiveFn1).toHaveBeenCalled();
      expect(onActiveFn1.mock.calls[0][0]).toEqual([2]);
    });

    it('disableCheck[boolean/function]', async () => {
      const onChangeFn1 = vi.fn();
      const { container } = getTreeDefaultMount(
        Tree,
        { checkable: true, disableCheck: true },
        { onChange: onChangeFn1 },
      );
      await mockDelay(300);
      fireEvent.click(container.querySelector('.t-checkbox__input'));
      await mockDelay(300);
      expect(container.querySelectorAll('.t-is-checked').length).toBe(0);
      expect(onChangeFn1).not.toHaveBeenCalled();

      const onChangeFn2 = vi.fn();
      const { container: fnContainer } = await renderTreeWithProps({
        onChange: onChangeFn2,
        checkable: true,
        disableCheck: () => true,
      });
      await mockDelay(300);
      fireEvent.click(fnContainer.querySelector('.t-checkbox__input'));
      await mockDelay(300);
      expect(fnContainer.querySelectorAll('.t-is-checked').length).toBe(0);
      expect(onChangeFn2).not.toHaveBeenCalled();
    });

    it('disabled[boolean]', async () => {
      const { container } = getTreeDefaultMount(Tree, {
        checkable: true,
        data: [{ value: 1, label: 1, disabled: false }],
        disabled: false,
      });
      await mockDelay(300);
      expect(container.querySelectorAll('.t-checkbox__input').length).toBe(1);
      fireEvent.click(container.querySelector('.t-checkbox__input'));
      await mockDelay(300);
      expect(container.querySelectorAll('.t-is-checked').length).toBe(1);

      const { container: treeDisabledContainer } = getTreeDefaultMount(Tree, {
        checkable: true,
        data: [{ value: 1, label: 1, disabled: false }],
        disabled: true,
      });
      await mockDelay(300);
      fireEvent.click(treeDisabledContainer.querySelector('.t-checkbox__input'));
      await mockDelay(300);
      expect(treeDisabledContainer.querySelectorAll('.t-is-checked').length).toBe(0);

      const { container: bothDisabledContainer } = getTreeDefaultMount(Tree, {
        checkable: true,
        data: [{ value: 1, label: 1, disabled: true }],
        disabled: true,
      });
      await mockDelay(300);
      fireEvent.click(bothDisabledContainer.querySelector('.t-checkbox__input'));
      await mockDelay(300);
      expect(bothDisabledContainer.querySelectorAll('.t-is-checked').length).toBe(0);

      const { container: nodeDisabledContainer } = getTreeDefaultMount(Tree, {
        checkable: true,
        data: [{ value: 1, label: 1, disabled: true }],
        disabled: false,
      });
      await mockDelay(300);
      fireEvent.click(nodeDisabledContainer.querySelector('.t-checkbox__input'));
      await mockDelay(300);
      expect(nodeDisabledContainer.querySelectorAll('.t-is-checked').length).toBe(0);
    });

    it('empty[string]', async () => {
      const { container } = render(<Tree data={[]} empty="空数据（string）" />);
      await mockTimeout(() => {
        expect(container.querySelector('.t-tree')).toHaveTextContent('空数据（string）');
      });
    });

    it('line[boolean/TNode/function]', async () => {
      const lineData = [
        {
          label: '第 1 段',
          value: 1,
          children: [
            {
              label: '第 1-1 段',
              value: '1-1',
              children: [{ label: '第 1-1-1 段', value: '1-1-1' }],
            },
          ],
        },
        {
          label: '第 2 段',
          value: 2,
          children: [
            {
              label: '第 2-1 段',
              value: '2-1',
              children: [{ label: '第 2-1-1 段', value: '2-1-1' }],
            },
          ],
        },
      ];

      const { container: booleanLineContainer } = getTreeDefaultMount(Tree, {
        expandAll: true,
        line: true,
      });
      await mockDelay(300);
      expect(booleanLineContainer.querySelectorAll('.t-tree__line').length).toBe(2);

      const { container: nodeLineContainer } = await renderTreeWithProps({
        data: lineData,
        expandAll: true,
        line: <span className="custom-line">line</span>,
      });
      await mockDelay(300);
      expect(nodeLineContainer.querySelectorAll('.custom-line').length).toBe(6);

      const lineFn: any = () => <span className="custom-line"></span>;
      const { container: fnLineContainer } = await renderTreeWithProps({
        data: lineData,
        expandAll: true,
        line: lineFn,
      });
      await mockDelay(300);
      expect(fnLineContainer.querySelectorAll('.custom-line').length).toBe(6);
    });

    it('icon[false/TNode/function]', async () => {
      const { container: falseIconContainer } = getTreeDefaultMount(Tree, {
        icon: false,
      });
      await mockDelay(300);
      expect(falseIconContainer.querySelectorAll('.t-tree__icon').length).toBe(2);

      const elementIcon: any = <span>icon</span>;
      const { container: elementIconContainer } = await renderTreeWithProps({
        icon: elementIcon,
      });
      await mockDelay(300);
      expect(elementIconContainer.querySelectorAll('.t-tree__icon').length).toBe(2);

      const fnIcon: any = () => <span>icon</span>;
      const { container: fnIconContainer } = await renderTreeWithProps({
        icon: fnIcon,
      });
      await mockDelay(300);
      expect(fnIconContainer.querySelectorAll('.t-tree__icon').length).toBe(2);
    });

    it('checkable', async () => {
      const data = [
        {
          label: 't-1',
          value: 1,
          children: [
            {
              label: 't-1-1',
              value: '1-1',
            },
          ],
        },
      ];
      const { container } = await renderTreeWithProps({
        data,
        checkable: true,
      });
      expect(container.querySelector('.t-tree')).not.toBeNull();
      // show node list
      await mockTimeout(() => {
        expect(container.querySelector('.t-tree__list').children.length).not.toBe(0);
      }, 100);
    });

    it('label[function]', async () => {
      const data = [
        {
          label: '第 1 段',
          value: 1,
          children: [
            {
              label: '第 1-1 段',
              value: '1-1',
            },
          ],
        },
        {
          label: '第 2 段',
          value: 2,
        },
      ];
      const { container } = await renderTreeWithProps({
        data,
        label: ({ data, setData }) =>
          data.isEditing ? (
            <input
              className="tree-item-input"
              defaultValue={data.label as string}
              onBlur={(e) => {
                console.log('blur', { ...data, isEditing: false });
                setData({ ...data, label: e.target.value, isEditing: false });
              }}
              onKeyDown={(e) => {
                console.log('keydown', e.key);
                if (e.key === 'Enter') {
                  setData({
                    ...data,
                    label: e.currentTarget.value,
                    isEditing: false,
                  });
                  console.log('Enter setData({ ...data, name: e.target.value, isEditing: false })');
                }
                if (e.key === 'Escape') {
                  setData({ ...data, isEditing: false });
                  console.log('ESC setData({ ...data, isEditing: false })');
                }
              }}
            />
          ) : (
            <span
              className="tree-item-span"
              onDoubleClick={(e) => {
                e.stopPropagation();
                setData({ ...data, isEditing: true });
              }}
            >
              {data.label}
            </span>
          ),
      });
      await mockDelay(300);
      expect(container.querySelector('.tree-item-span')).not.toBeNull();
      fireEvent.dblClick(container.querySelector('.tree-item-span'));
      await mockDelay(300);
      expect(container.querySelector('.tree-item-input')).not.toBeNull();
      fireEvent.change(container.querySelector('.tree-item-input'), {
        target: { value: '123' },
      });
      expect((container.querySelector('.tree-item-input') as HTMLInputElement).value).toBe('123');
      (container.querySelector('.tree-item-input') as HTMLInputElement).focus();
      (container.querySelector('.tree-item-input') as HTMLInputElement).blur();
      await mockDelay(300);
      expect(container.querySelector('.tree-item-input')).toBeNull();
      expect(container.querySelector('.tree-item-span')).not.toBeNull();
      expect(container.querySelector('.tree-item-span').textContent).toBe('123');
    });

    describe('operations', () => {
      it('operations[function]', async () => {
        const fn1 = vi.fn();
        const renderOperations = (node) => (
          <>
            <Button style={{ marginLeft: '10px' }} size="small" variant="base" onClick={() => fn1(node)}>
              添加子节点
            </Button>
          </>
        );
        const { container } = await renderTreeWithProps({
          operations: renderOperations,
        });
        await mockDelay(300);
        expect(container.querySelector('.t-tree__operations')).not.toBeNull();
      });

      it('operations[TNode]', async () => {
        const renderOperations = (
          <>
            <Button style={{ marginLeft: '10px' }} size="small" variant="base">
              添加子节点
            </Button>
          </>
        );
        const { container } = await renderTreeWithProps({
          operations: renderOperations,
        });
        await mockDelay(300);
        expect(container.querySelector('.t-tree__operations')).not.toBeNull();
      });
    });
  });

  describe('events', () => {
    it('onActive', async () => {
      const onActive = vi.fn();
      const { container } = render(
        <Tree
          activable
          onActive={onActive}
          data={[
            { value: 0n, label: 'bigint zero' },
            { value: 0, label: 'number zero' },
            { value: '0', label: 'string zero' },
          ]}
        />,
      );
      await mockDelay(100);
      const items = container.querySelectorAll('.t-tree__item');
      [0n, 0, '0'].forEach((value, index) => {
        fireEvent.click(items[index]);
        expect(onActive.mock.calls[index][0]).toEqual([value]);
      });
    });

    it('onDrop', async () => {
      const onDragEndFn1 = vi.fn();
      const onDropFn2 = vi.fn();
      const { container: dropContainer } = getTreeDefaultMount(
        Tree,
        { draggable: true },
        { onDragEnd: onDragEndFn1, onDrop: onDropFn2 },
      );
      await mockDelay(300);
      fireEvent.dragEnd(dropContainer.querySelector('.t-tree__item:nth-child(2)'));
      await mockDelay();
      expect(onDragEndFn1).toHaveBeenCalled();
      fireEvent.drop(dropContainer.querySelector('.t-tree__item'));
      await mockDelay();
      expect(onDropFn2).toHaveBeenCalled();
    });

    (
      [
        ['onDragStart', (el: Element) => fireEvent.dragStart(el)],
        ['onDragOver', (el: Element) => fireEvent.dragOver(el)],
        ['onDragLeave', (el: Element) => fireEvent.dragLeave(el)],
        ['onDragEnd', (el: Element) => fireEvent.dragEnd(el)],
      ] as const
    ).forEach(([eventName, trigger]) => {
      it(eventName, async () => {
        const handler = vi.fn();
        const { container } = getTreeDefaultMount(
          Tree,
          { checkable: true, disableCheck: true, draggable: true },
          { [eventName]: handler },
        );
        await mockDelay(300);
        trigger(container.querySelector('.t-tree__item'));
        await mockDelay();
        expect(handler).toHaveBeenCalled();
      });
    });
  });

  describe('instanceFunctions', () => {
    const data = [
      {
        label: 't-1',
        value: 1,
        children: [
          {
            label: 't-1-1',
            value: '1-1',
          },
          {
            label: 't-1-2',
            value: '1-2',
            children: [
              {
                label: 't-1-2-1',
                value: '1-2-1',
              },
              {
                label: 't-1-2-2',
                value: '1-2-2',
              },
              {
                label: 't-1-2-3',
                value: '1-2-3',
              },
            ],
          },
        ],
      },
      {
        label: 't-2',
        value: 2,
      },
    ];

    async function renderInstanceTree() {
      return renderTreeWithProps({ data, checkable: true });
    }

    it('getIndex', async () => {
      const { ref } = await renderInstanceTree();
      expect(ref.current.getIndex(1)).toBe(0);
    });

    it('getItem', async () => {
      const { ref } = await renderInstanceTree();
      const node = ref.current.getItem(1);
      expect(node.value).toBe(1);
      expect(node.label).toBe('t-1');
    });

    it('getItems', async () => {
      const { ref } = await renderInstanceTree();
      expect(ref.current.getItems(1).length).toEqual(6);
    });

    it('getParent', async () => {
      const { ref } = await renderInstanceTree();
      expect(ref.current.getParent('1-2-1').value).toBe('1-2');
    });

    it('getParents', async () => {
      const { ref } = await renderInstanceTree();
      expect(ref.current.getParents('1-2-1').length).toBe(2);
    });

    it('getPath', async () => {
      const { ref } = await renderInstanceTree();
      expect(ref.current.getPath('1-2-1').length).toBe(3);
      ref.current.getPath('1-2-1');
    });

    it('insertBefore', async () => {
      const { ref } = await renderInstanceTree();
      ref.current.insertBefore(1, { value: 'insert-before' });
      expect(ref.current.getItem('insert-before').value).toBe('insert-before');
    });

    it('insertAfter', async () => {
      const { ref } = await renderInstanceTree();
      ref.current.insertAfter(2, { value: 'insert-after' });
      expect(ref.current.getItem('insert-after').value).toBe('insert-after');
    });

    it('appendTo', async () => {
      const { ref } = await renderInstanceTree();
      ref.current.appendTo(1, { value: '1-appendTo' });
      expect(ref.current.getItem('1-appendTo').value).toBe('1-appendTo');
    });

    it('remove', async () => {
      const { ref } = await renderInstanceTree();
      ref.current.appendTo(1, { value: '1-appendTo' });
      ref.current.remove('1-appendTo');
      expect(ref.current.getItem('1-appendTo')).toBeUndefined();
    });

    it('setItem', async () => {
      const { ref } = await renderInstanceTree();
      ref.current.setItem(1, {
        label: 't-1-new',
        checked: true,
        actived: true,
        expanded: true,
        checkable: true,
      });
      await mockDelay(300);
      expect(ref.current.getItem(1).label).toBe('t-1-new');
      expect(ref.current.getItem(1).checked).toBe(true);
      expect(ref.current.getItem(1).expanded).toBe(true);
    });
  });

  describe('scenarios', () => {
    it('operations throws when given an invalid type', async () => {
      const renderOperations: any = new Error('error operations');
      try {
        await renderTreeWithProps({ operations: renderOperations });
      } catch (err) {
        expect(err).toEqual(new Error('invalid type of operations'));
      }
    });

    describe('checkAllAffectedBy', () => {
      function renderCheckTree(scope?: TdTreeProps['checkAllAffectedBy'], props: Partial<TdTreeProps> = {}) {
        const onChange = vi.fn();
        const checkData = [
          {
            value: 'P',
            label: 'Parent',
            children: [
              { value: 'A', label: 'A' },
              { value: 'B', label: 'B' },
              { value: 'D', label: 'Disabled', disabled: true },
            ],
          },
        ];
        function ControlledTree({ strategy }: { strategy?: TdTreeProps['checkAllAffectedBy'] }) {
          const [value, setValue] = React.useState(props.value ?? []);
          return (
            <Tree
              data={checkData}
              expandAll
              checkable
              transition={false}
              valueMode="parentFirst"
              {...props}
              checkAllAffectedBy={strategy}
              value={value}
              onChange={(next, context) => {
                setValue(next);
                onChange(next, context);
              }}
            />
          );
        }
        const result = render(<ControlledTree strategy={scope} />);
        const input = (id: string) => result.container.querySelector<HTMLInputElement>(`input[name="${id}"]`);
        const parentState = () => ({
          checked: input('P').checked,
          indeterminate: input('P').closest('label').classList.contains('t-is-indeterminate'),
        });
        return {
          ...result,
          input,
          parentState,
          onChange,
          setScope: (strategy: TdTreeProps['checkAllAffectedBy']) =>
            result.rerender(<ControlledTree strategy={strategy} />),
        };
      }

      it('checkAllAffectedBy does not associate state with checkStrictly', async () => {
        const ctx = renderCheckTree('all', {
          checkStrictly: true,
          value: ['A', 'B'],
        });
        await waitFor(() =>
          expect(ctx.parentState()).toEqual({
            checked: false,
            indeterminate: false,
          }),
        );
        ctx.setScope('onlyEnabled');
        await waitFor(() =>
          expect(ctx.parentState()).toEqual({
            checked: false,
            indeterminate: false,
          }),
        );
        expect(ctx.input('A').checked).toBe(true);
        fireEvent.click(ctx.input('P'));
        await waitFor(() => expect(ctx.onChange).toHaveBeenCalledWith(['P', 'A', 'B'], expect.anything()));
        expect(ctx.input('D').checked).toBe(false);
      });

      it('checkAllAffectedBy changes recalculate parent state without emitting change', async () => {
        const ctx = renderCheckTree('onlyEnabled', { value: ['A', 'B'] });
        await waitFor(() =>
          expect(ctx.parentState()).toEqual({
            checked: true,
            indeterminate: false,
          }),
        );
        ctx.setScope('all');
        await waitFor(() =>
          expect(ctx.parentState()).toEqual({
            checked: false,
            indeterminate: true,
          }),
        );
        ctx.setScope('onlyEnabled');
        await waitFor(() =>
          expect(ctx.parentState()).toEqual({
            checked: true,
            indeterminate: false,
          }),
        );
        expect(ctx.input('D').checked).toBe(false);
        expect(ctx.onChange).not.toHaveBeenCalled();
      });

      it('checkAllAffectedBy[onlyEnabled] preserves parentFirst state during controlled toggles', async () => {
        const ctx = renderCheckTree('onlyEnabled');
        await waitFor(() => expect(ctx.input('D')).not.toBeNull());
        fireEvent.click(ctx.input('P'));
        await waitFor(() => expect(ctx.onChange).toHaveBeenCalledWith(['P'], expect.anything()));
        await waitFor(() =>
          expect(ctx.parentState()).toEqual({
            checked: true,
            indeterminate: false,
          }),
        );
        expect(ctx.input('D').checked).toBe(false);
        fireEvent.click(ctx.input('P'));
        await waitFor(() => expect(ctx.onChange).toHaveBeenLastCalledWith([], expect.anything()));
        await waitFor(() =>
          expect(ctx.parentState()).toEqual({
            checked: false,
            indeterminate: false,
          }),
        );
        expect(ctx.onChange).toHaveBeenCalledTimes(2);
      });

      it('checkAllAffectedBy[onlyEnabled] preserves an explicitly selected disabled child when toggling the parent', async () => {
        const ctx = renderCheckTree('onlyEnabled', { value: ['D'] });
        await waitFor(() => expect(ctx.input('D').checked).toBe(true));
        fireEvent.click(ctx.input('P'));
        await waitFor(() => expect(ctx.onChange).toHaveBeenCalledWith(['P', 'D'], expect.anything()));
        expect(ctx.input('D').checked).toBe(true);
        fireEvent.click(ctx.input('P'));
        await waitFor(() => expect(ctx.onChange).toHaveBeenLastCalledWith(['D'], expect.anything()));
        expect(ctx.input('D').checked).toBe(true);
      });

      [undefined, 'all', 'onlyEnabled'].forEach((scope: TdTreeProps['checkAllAffectedBy']) => {
        it(scope ? `checkAllAffectedBy[${scope}]` : 'checkAllAffectedBy', async () => {
          const ctx = renderCheckTree(scope, { value: ['A', 'B'] });
          const enabledOnly = scope === 'onlyEnabled';
          await waitFor(() =>
            expect(ctx.parentState()).toEqual({
              checked: enabledOnly,
              indeterminate: !enabledOnly,
            }),
          );
          expect(ctx.input('D').disabled).toBe(true);
          expect(ctx.input('D').checked).toBe(false);
          expect(ctx.onChange).not.toHaveBeenCalled();

          if (enabledOnly) {
            ctx.unmount();
            const disabledOnly = renderCheckTree(scope, {
              data: [{ value: 'P', children: [{ value: 'D', disabled: true }] }],
              value: ['D'],
            });
            await waitFor(() =>
              expect(disabledOnly.parentState()).toEqual({
                checked: false,
                indeterminate: false,
              }),
            );
            expect(disabledOnly.input('D').checked).toBe(true);
          }
        });
      });
    });
  });
});
