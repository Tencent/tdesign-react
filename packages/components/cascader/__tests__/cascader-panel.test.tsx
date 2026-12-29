import React, { useState } from 'react';
import { fireEvent, render } from '@tdesign/internal-tests';

import { CascaderPanel } from '../index';

const options = [
  {
    children: [
      {
        label: '子选项一',
        value: '1.1',
      },
      {
        label: '子选项二',
        value: '1.2',
      },
    ],
    label: '选项一',
    value: '1',
  },
  {
    children: [
      {
        label: '子选项一',
        value: '2.1',
      },
      {
        label: '子选项二',
        value: '2.2',
      },
    ],
    label: '选项二',
    value: '2',
  },
];

const options2 = [
  {
    children: [
      {
        label: '子选项一一',
        value: '1.1',
      },
      {
        label: '子选项一二',
        value: '1.2',
      },
    ],
    label: '选项一',
    value: '1',
  },
  {
    children: [
      {
        label: '子选项一',
        value: '2.1',
      },
      {
        label: '子选项二',
        value: '2.2',
      },
    ],
    label: '选项二',
    value: '2',
  },
];

describe('CascaderPanel', () => {
  describe('props', () => {
    it('trigger[hover]', () => {
      const { container, getByText } = render(<CascaderPanel options={options} trigger="hover" />);
      expect(container.querySelectorAll('.t-cascader__menu').length).toBe(1);
      fireEvent.mouseEnter(getByText('选项一'));
      expect(getByText('子选项一')).toBeInTheDocument();
      expect(container.querySelectorAll('.t-cascader__menu').length).toBe(2);
    });
  });

  describe('scenarios', () => {
    it('multiple coordinates parent and child selection states', () => {
      const { getByText, getByTitle } = render(<CascaderPanel options={options} multiple />);
      fireEvent.click(getByText('选项一'));
      expect(getByTitle('子选项一')).not.toHaveClass('t-is-checked');
      // 选中一个子选项，父级应为 indeterminate 状态
      fireEvent.click(getByText('子选项一'));
      expect(getByTitle('选项一')).toHaveClass('t-is-indeterminate');
      expect(getByTitle('子选项一')).toHaveClass('t-is-checked');
      // 选中全部子选项，父级应该为 checked 状态
      fireEvent.click(getByText('子选项二'));
      expect(getByTitle('选项一')).toHaveClass('t-is-checked');
      expect(getByTitle('子选项二')).toHaveClass('t-is-checked');
    });

    it('max with multiple updates disabled selection state', async () => {
      const btnText = 'set max 1';
      const TestComponent = () => {
        const [max, setMax] = useState(3);
        return (
          <>
            <button onClick={() => setMax(1)}>{btnText}</button>
            <CascaderPanel options={options} multiple max={max} />
          </>
        );
      };
      const { getByText, getByTitle } = render(<TestComponent />);
      // 所选内容不超过 max ，都可选中
      fireEvent.click(getByTitle('选项一').querySelector('input'));
      expect(getByTitle('选项一')).toHaveClass('t-is-checked');
      expect(getByTitle('子选项一')).toHaveClass('t-is-checked');
      expect(getByTitle('子选项二')).toHaveClass('t-is-checked');
      // 清空所有选中
      fireEvent.click(getByTitle('选项一').querySelector('input'));
      // 设置 max 为 1，点击父级无法选中任何节点
      fireEvent.click(getByText(btnText));
      fireEvent.click(getByTitle('选项一'));
      fireEvent.click(getByTitle('选项一').querySelector('input'));
      expect(getByTitle('选项一')).not.toHaveClass('t-is-checked');
      expect(getByTitle('子选项一')).not.toHaveClass('t-is-checked');
      // 选中一个子节点后所有节点为 disabled
      fireEvent.click(getByTitle('子选项一'));
      expect(getByTitle('子选项一')).toHaveClass('t-is-checked');
      expect(getByTitle('选项二')).toHaveClass('t-is-disabled');
    });

    it('value and multiple update the controlled panel', () => {
      const btnText = 'change';
      const TestComponent = () => {
        const [value, setValue] = useState();
        const [multiple, setMultiple] = useState(false);
        const onChange = (nextValue) => {
          setValue(nextValue);
        };
        const onClick = () => {
          setMultiple(!multiple);
        };
        return (
          <>
            <button onClick={onClick}>{btnText}</button>
            <CascaderPanel options={options} value={value} onChange={onChange} multiple={multiple} />
          </>
        );
      };

      const { container, getByText } = render(<TestComponent />);
      expect(getByText('选项一')).toBeInTheDocument();
      expect(container.querySelectorAll('.t-cascader__menu').length).toBe(1);
      // 首次展开子选项会插入新的 ul
      fireEvent.click(getByText('选项一'));
      expect(getByText('子选项一')).toBeInTheDocument();
      expect(container.querySelectorAll('.t-cascader__menu').length).toBe(2);
      // multiple 测试，存在 checkbox
      expect(container.querySelector('input')).toBeNull();
      fireEvent.click(getByText(btnText));
      expect(container.querySelector('input')).toBeInTheDocument();
    });

    describe('columnHeader', () => {
      it('columnHeader and columnFooter coordinate filtering across columns', () => {
        const columnHeader = ({ panelIndex, filteredOptions, onFilter }) => (
          <div data-testid={`header-${panelIndex}`}>
            <input
              aria-label={`filter-${panelIndex}`}
              onChange={(event) => onFilter((event.target as HTMLInputElement).value)}
            />
            <span>{filteredOptions.length}</span>
          </div>
        );
        const columnFooter = ({ panelIndex, options, filteredOptions }) => (
          <div data-testid={`footer-${panelIndex}`}>{`${filteredOptions.length}/${options.length}`}</div>
        );
        const { container, getByLabelText, getByTestId, getByText, queryByText } = render(
          <CascaderPanel options={options} columnHeader={columnHeader} columnFooter={columnFooter} trigger="click" />,
        );

        expect(getByTestId('footer-0')).toHaveTextContent('2/2');
        fireEvent.change(getByLabelText('filter-0'), {
          target: { value: '二' },
        });
        expect(queryByText('选项一')).not.toBeInTheDocument();
        expect(getByTestId('footer-0')).toHaveTextContent('1/2');

        fireEvent.click(getByText('选项二'));
        expect(container.querySelectorAll('.t-cascader__menu')).toHaveLength(2);
        expect(getByTestId('footer-1')).toHaveTextContent('2/2');

        fireEvent.change(getByLabelText('filter-1'), {
          target: { value: '二' },
        });
        expect(getByTestId('footer-0')).toHaveTextContent('1/2');
        expect(getByTestId('footer-1')).toHaveTextContent('1/2');
      });

      it('columnHeader onFilter predicate filters options', () => {
        const { getByText, queryByText } = render(
          <CascaderPanel
            options={options}
            columnHeader={({ onFilter }) => (
              <button onClick={() => onFilter((option) => option.value === '1')}>filter</button>
            )}
          />,
        );

        fireEvent.click(getByText('filter'));
        expect(getByText('选项一')).toBeInTheDocument();
        expect(queryByText('选项二')).not.toBeInTheDocument();
      });

      it('columnHeader onFilter query resets child columns', () => {
        const { container, getByLabelText, getByText, queryByText } = render(
          <CascaderPanel
            options={options2}
            trigger="click"
            columnHeader={({ panelIndex, onFilter }) =>
              panelIndex === 0 ? (
                <input aria-label="filter-0" onChange={(event) => onFilter((event.target as HTMLInputElement).value)} />
              ) : null
            }
          />,
        );

        fireEvent.change(getByLabelText('filter-0'), {
          target: { value: '一' },
        });
        fireEvent.click(getByText('选项一'));
        expect(getByText('子选项一一')).toBeInTheDocument();
        expect(container.querySelectorAll('.t-cascader__menu')).toHaveLength(2);

        fireEvent.change(getByLabelText('filter-0'), {
          target: { value: '二' },
        });

        expect(queryByText('选项一')).not.toBeInTheDocument();
        expect(getByText('选项二')).toBeInTheDocument();
        expect(queryByText('子选项一一')).not.toBeInTheDocument();
        expect(queryByText('子选项一二')).not.toBeInTheDocument();
        expect(container.querySelectorAll('.t-cascader__menu')).toHaveLength(1);
      });
    });
  });
});
