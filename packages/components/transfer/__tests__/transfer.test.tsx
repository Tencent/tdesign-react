import React, { useState } from 'react';
import { fireEvent, render, vi, waitFor } from '@tdesign/internal-tests';

import Tree from '../../tree';
import Transfer from '../index';

import type { DataOption, TransferValue } from '../index';

describe('Transfer', () => {
  describe('props', () => {
    test('transferItem[ReactElement]', async () => {
      const list = [
        {
          value: '0',
          label: `点击test0`,
        },
        {
          value: '1',
          label: `点击test1`,
        },
      ];

      const TransferItem = ({ data }: { data?: DataOption }) => <div>{data.label}</div>;

      function TestComponent() {
        const [value, setValue] = useState<TransferValue[]>(['1']);
        return <Transfer data={list} value={value} onChange={(v) => setValue(v)} transferItem={<TransferItem />} />;
      }
      const { getByText } = render(<TestComponent />);

      expect(getByText('点击test0')).toBeInTheDocument();
      expect(getByText('点击test1')).toBeInTheDocument();
    });

    test('transferItem[function]', async () => {
      const list = [
        {
          value: '0',
          label: `点击test0`,
        },
        {
          value: '1',
          label: `点击test1`,
        },
      ];

      const TransferItem = ({ data }: { data?: DataOption }) => <div>{data.label}</div>;

      function TestComponent() {
        const [value, setValue] = useState<TransferValue[]>(['1']);
        return <Transfer data={list} value={value} onChange={(v) => setValue(v)} transferItem={TransferItem} />;
      }
      const { getByText } = render(<TestComponent />);

      expect(getByText('点击test0')).toBeInTheDocument();
      expect(getByText('点击test1')).toBeInTheDocument();
    });
  });

  describe('events', () => {
    test.each([
      {
        type: 'source',
        initialChecked: ['target'],
        label: 'Selectable source',
        checked: ['source', 'target'],
      },
      {
        type: 'target',
        initialChecked: ['source'],
        label: 'Selectable target',
        checked: ['target', 'source'],
      },
    ])(
      'onCheckedChange reports updated checked values for the $type list',
      ({ type, initialChecked, label, checked }) => {
        const onCheckedChange = vi.fn();
        const data = [
          { value: 'source', label: 'Selectable source' },
          { value: 'target', label: 'Selectable target' },
        ];
        const { getByText } = render(
          <Transfer data={data} value={['target']} checked={initialChecked} onCheckedChange={onCheckedChange} />,
        );

        fireEvent.click(getByText(label));

        expect(onCheckedChange).toHaveBeenCalledTimes(1);
        expect(onCheckedChange).toHaveBeenLastCalledWith({
          type,
          checked,
          sourceChecked: ['source'],
          targetChecked: ['target'],
        });
      },
    );
  });

  describe('scenarios', () => {
    test('data and value move the selected item to the target', async () => {
      const InputPlaceholder = '请输入关键词搜索';
      const InputValue = '4';
      const list = [];
      for (let i = 0; i < 5; i++) {
        list.push({
          value: i.toString(),
          label: `点击test${i + 1}`,
          disabled: i === 0,
        });
      }
      function TestComponent() {
        const [value, setValue] = useState<TransferValue[]>(['2']);
        return (
          <Transfer
            data={list}
            value={value}
            checked={['1']}
            search={true}
            operation={['加入', '移除']}
            onChange={(v) => setValue(v)}
          />
        );
      }
      const { container, getByText, queryAllByPlaceholderText } = render(<TestComponent />);
      // 加入前
      expect(container.firstChild).toHaveClass('t-transfer');
      expect(container.firstChild.firstChild).toHaveClass('t-transfer__list-source');
      expect(container.firstChild.firstChild).toHaveTextContent('点击test2');
      expect(container.firstChild.lastChild).toHaveClass('t-transfer__list-target');
      expect(container.firstChild.lastChild).toHaveTextContent('点击test3');
      // 点击加入
      fireEvent.click(getByText('点击test2'));
      fireEvent.click(getByText('加入'));
      // 加入后
      const transContainerL = await waitFor(() => document.querySelector('.t-transfer__list-source'));
      expect(transContainerL).not.toHaveTextContent('点击test2');
      const transContainerR = await waitFor(() => document.querySelector('.t-transfer__list-target'));
      expect(transContainerR).toHaveTextContent('点击test2');
      // 测试搜索框
      fireEvent.change(queryAllByPlaceholderText(InputPlaceholder)[0], {
        target: { value: InputValue },
      });
      const transContainerSL = await waitFor(() => document.querySelector('.t-transfer__list-source'));
      expect(transContainerSL).not.toHaveTextContent('点击test1');
    });

    test('data and value move the selected item to the source', async () => {
      const list = [];
      for (let i = 0; i < 6; i++) {
        list.push({
          value: i.toString(),
          label: `点击test${i + 1}`,
          disabled: i % 4 < 1,
        });
      }
      function TestComponent() {
        const [value, setValue] = useState<TransferValue[]>(['2', '5']);
        return (
          <Transfer data={list} value={value} operation={['加入', '移除']} onChange={(v) => setValue(v)}></Transfer>
        );
      }
      const { container, getByText } = render(<TestComponent />);
      // 移除前
      expect(container.firstChild.lastChild).toHaveTextContent('点击test3');
      // 点击移除
      fireEvent.click(getByText('点击test3'));
      fireEvent.click(getByText('移除'));
      // 移除后
      const transContainerL = await waitFor(() => document.querySelector('.t-transfer__list-source'));
      expect(transContainerL).toHaveTextContent('点击test3');
      const transContainerR = await waitFor(() => document.querySelector('.t-transfer__list-target'));
      expect(transContainerR).not.toHaveTextContent('点击test3');
    });

    test('tree moves the selected item to the target', async () => {
      const TestComponent2 = () => {
        const list = [
          {
            value: '2',
            label: '2',
            children: [
              {
                value: 'test2.1',
                label: 'test2.1',
              },
              {
                value: '2.2',
                label: '2.2',
              },
            ],
          },
        ];
        const TreeNode = (props) => <Tree {...props} checkable expandAll={true} />;
        return <Transfer data={list} operation={['加入', '移除']} checked={['2']} tree={TreeNode}></Transfer>;
      };
      const { getByText } = render(<TestComponent2 />);
      // expect(document.querySelector('.t-transfer__list-source')).toHaveTextContent('test2.1');

      fireEvent.click(getByText('加入'));
      // expect(document.querySelector('.t-transfer__list-target')).toHaveTextContent('test2.1');
    });
  });

  describe('uncontrolled', () => {
    const list = ['0', '1', '2', '3'].map((value) => ({ value, label: `item${value}` }));
    const treeData = [
      {
        value: 'a',
        label: 'A',
        children: [
          { value: 'a1', label: 'A1' },
          { value: 'a2', label: 'A2' },
        ],
      },
      { value: 'b', label: 'B', children: [{ value: 'b1', label: 'B1' }] },
    ];
    const renderTree = (props) => <Tree {...props} checkable expandAll transition={false} />;
    const getLists = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('.t-transfer__list-content')).map((content) =>
        Array.from(content.querySelectorAll('.t-transfer__list-item, .t-tree__label')).map((item) => item.textContent),
      );
    const getButtons = (container: HTMLElement) => container.querySelectorAll('.t-transfer__operations .t-button');

    test('onChange is triggered in both directions', () => {
      const onChange = vi.fn();
      const { container } = render(
        <Transfer data={list} defaultValue={['1']} defaultChecked={['0', '1']} onChange={onChange} />,
      );
      expect(getLists(container)).toEqual([['item0', 'item2', 'item3'], ['item1']]);

      fireEvent.click(getButtons(container)[0]);
      expect(onChange).toHaveBeenLastCalledWith(['1', '0'], { type: 'source', movedValue: ['0'] });
      expect(getLists(container)).toEqual([
        ['item2', 'item3'],
        ['item0', 'item1'],
      ]);

      fireEvent.click(getButtons(container)[1]);
      expect(onChange).toHaveBeenLastCalledWith(['0'], { type: 'target', movedValue: ['1'] });
      expect(getLists(container)).toEqual([['item1', 'item2', 'item3'], ['item0']]);
      expect(onChange).toHaveBeenCalledTimes(2);
    });

    test('shows data that is loaded later', () => {
      const { container, rerender } = render(<Transfer data={[]} defaultValue={['1']} />);
      rerender(<Transfer data={list} defaultValue={['1']} />);
      expect(getLists(container)).toEqual([['item0', 'item2', 'item3'], ['item1']]);
    });

    test('keeps the checked items when data gets a new reference', () => {
      const onChange = vi.fn();
      const { container, rerender } = render(<Transfer data={list} onChange={onChange} />);
      fireEvent.click(container.querySelectorAll('.t-transfer__list-item input')[0]);
      rerender(<Transfer data={[...list]} onChange={onChange} />);
      fireEvent.click(getButtons(container)[0]);
      expect(onChange).toHaveBeenLastCalledWith(['0'], { type: 'source', movedValue: ['0'] });
    });

    test('tree supports nested defaultValue and reports the moved leaves', async () => {
      const onChange = vi.fn();
      const { container } = render(
        <Transfer data={treeData} defaultValue={['a1']} tree={renderTree} onChange={onChange} />,
      );
      await waitFor(() =>
        expect(getLists(container)).toEqual([
          ['A', 'A2', 'B', 'B1'],
          ['A', 'A1'],
        ]),
      );

      // 选中 B 下的所有节点
      fireEvent.click(container.querySelectorAll('.t-transfer__list-source .t-tree input')[2]);
      fireEvent.click(getButtons(container)[0]);
      expect(onChange).toHaveBeenLastCalledWith(['a1', 'b1'], { type: 'source', movedValue: ['b1'] });

      fireEvent.click(container.querySelectorAll('.t-transfer__list-target .t-tree input')[1]);
      fireEvent.click(getButtons(container)[1]);
      expect(onChange).toHaveBeenLastCalledWith(['b1'], { type: 'target', movedValue: ['a1'] });
    });
  });
});
