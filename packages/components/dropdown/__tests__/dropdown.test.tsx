import React from 'react';
import { act, fireEvent, mockTimeout, render, vi } from '@test/utils';

import Dropdown from '../Dropdown';

const { DropdownMenu, DropdownItem } = Dropdown;

describe('Dropdown', () => {
  const triggerElement = '触发元素';
  const triggerElement2 = '触发元素2';
  const clickElement = '弹出层内容';
  const dropOptions = [
    {
      content: '弹出层内容',
      value: 1,
    },
    {
      content: '触发元素2',
      value: 4,
      children: [
        {
          content: '弹出层内容2-1',
          value: 11,
        },
      ],
    },
  ];

  describe('scenarios', () => {
    test('nested hover navigation reveals child menu', async () => {
      const { getByText } = render(
        <Dropdown options={dropOptions}>
          <span>{triggerElement}</span>
        </Dropdown>,
      );

      // 鼠标进入前，没有元素存在
      const popupContainer1 = document.querySelector('.t-dropdown');
      expect(popupContainer1).toBeNull();

      // 模拟鼠标进入
      act(() => {
        fireEvent.mouseEnter(getByText(triggerElement));
      });
      expect(document.querySelector('.t-dropdown__item')).toHaveTextContent(dropOptions[0].content);

      // 模拟鼠标进入child
      act(() => {
        fireEvent.mouseEnter(getByText(triggerElement2));
      });
      // 鼠标进入后，有元素
      const popupContainer4 = document.querySelectorAll('.t-dropdown__item');
      expect(popupContainer4[2]).toHaveTextContent(dropOptions[1].children[0].content);

      // 模拟鼠标离开
      act(() => {
        fireEvent.mouseLeave(getByText(triggerElement));
      });
      expect(document.querySelector('.t-dropdown__menu')).not.toBeNull();
    });

    test('item selection closes menu', async () => {
      const { getByText } = render(<Dropdown options={dropOptions}>{triggerElement}</Dropdown>);

      // 鼠标进入前，没有元素存在
      expect(document.querySelector('.t-dropdown')).toBeNull();

      act(() => {
        // 模拟鼠标进入
        fireEvent.mouseEnter(getByText(triggerElement));
      });
      expect(document.querySelector('.t-dropdown')).not.toBeNull();

      act(() => {
        // 模拟鼠标点击
        fireEvent.click(getByText(clickElement));
      });
      // 鼠标点击后下拉框消失
      await mockTimeout(() => expect(document.querySelector('.t-dropdown__menu')).toBeNull());
    });

    test('declarative menu opens and closes on hover', async () => {
      const { getByText } = render(
        <Dropdown>
          {triggerElement}
          <DropdownMenu>
            <DropdownItem value={1}>弹出层内容</DropdownItem>
          </DropdownMenu>
        </Dropdown>,
      );

      // 鼠标进入前，没有元素存在
      expect(document.querySelector('.t-dropdown')).toBeNull();

      act(() => {
        // 模拟鼠标进入
        fireEvent.mouseEnter(getByText(triggerElement));
      });
      expect(document.querySelector('.t-dropdown')).not.toBeNull();

      act(() => {
        // 模拟鼠标离开
        fireEvent.mouseLeave(getByText(triggerElement));
      });

      // 鼠标点击后下拉框消失
      await mockTimeout(() => expect(document.querySelector('.t-dropdown__menu')).toBeNull());
    });

    test('dynamic disabled closes the open menu', async () => {
      const { getByText, rerender } = render(
        <Dropdown options={dropOptions}>
          <span>{triggerElement}</span>
        </Dropdown>,
      );
      fireEvent.mouseEnter(getByText(triggerElement));
      expect(document.querySelector('.t-dropdown__menu')).not.toBeNull();

      rerender(
        <Dropdown options={dropOptions} disabled>
          <span>{triggerElement}</span>
        </Dropdown>,
      );
      await mockTimeout(() => expect(document.querySelector('.t-dropdown__menu')).toBeNull());
    });

    test('forced visible popup keeps menu clickable while disabled', () => {
      const onClick = vi.fn();
      const { getByText } = render(
        <Dropdown options={dropOptions} disabled popupProps={{ visible: true }} onClick={onClick}>
          <span>{triggerElement}</span>
        </Dropdown>,
      );
      fireEvent.click(getByText(clickElement));
      expect(onClick).toHaveBeenCalled();
    });
  });
});

test('recomputes overflow when dropdown options change', () => {
  const options = Array.from({ length: 5 }, (_, value) => ({ value, content: String(value) }));
  const { container, rerender } = render(<DropdownMenu maxHeight={90} options={options} />);
  const menu = container.querySelector('.t-dropdown__menu');
  expect(menu).toHaveClass('t-dropdown__menu--overflow');
  rerender(<DropdownMenu maxHeight={90} options={options.slice(0, 1)} />);
  expect(menu).not.toHaveClass('t-dropdown__menu--overflow');
  rerender(<DropdownMenu maxHeight={90} options={options} />);
  expect(menu).toHaveClass('t-dropdown__menu--overflow');
});
