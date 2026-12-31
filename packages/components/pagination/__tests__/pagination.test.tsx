import React from 'react';
import { fireEvent, render, vi } from '@tdesign/internal-tests';

import Pagination from '../index';

describe('Pagination', () => {
  describe('props', () => {
    test('defaultPageSize[number]', () => {
      const { getByText, container, getByDisplayValue } = render(<Pagination total={100} defaultPageSize={5} />);
      const pager = container.querySelector('.t-pagination__pager');
      expect(pager.childNodes.length).toBe(7);

      fireEvent.click(getByDisplayValue('5 条/页'));
      fireEvent.click(getByText('10 条/页'));
      expect(pager.childNodes.length).toBe(10);

      fireEvent.click(getByText('10'));
      expect(document.querySelector('.t-is-current')).toHaveTextContent('10');

      fireEvent.click(getByDisplayValue('10 条/页'));
      fireEvent.click(getByText('20 条/页'));
      expect(container.querySelector('.t-pagination__pager').childNodes.length).toBe(5);
      expect(document.querySelector('.t-is-current')).toHaveTextContent('5');
    });

    test('theme[simple]', () => {
      const { container, unmount } = render(<Pagination total={100} defaultPageSize={20} theme="simple" />);
      const input = container.querySelector('.t-pagination__jump .t-input__inner') as HTMLInputElement;

      fireEvent.change(input, { target: { value: '5' } });
      fireEvent.keyDown(input, { keyCode: 13 });
      expect(input.value).toBe('5');

      unmount();
      const { container: decimalContainer } = render(<Pagination total={100} defaultPageSize={20} theme="simple" />);
      const decimalInput = decimalContainer.querySelector('.t-pagination__jump .t-input__inner') as HTMLInputElement;
      fireEvent.change(decimalInput, { target: { value: '5.555' } });
      fireEvent.keyDown(decimalInput, { keyCode: 13 });
      expect(decimalInput.value).toBe('5');
    });

    test('showJumper', () => {
      const { container } = render(<Pagination total={300} pageSize={15} showJumper />);
      const input = container.querySelector('.t-pagination__jump .t-input__inner');

      fireEvent.change(input, { target: { value: '5' } });
      fireEvent.keyDown(input, { keyCode: 13 });
      expect(container.querySelector('.t-is-current')).toHaveTextContent('5');

      fireEvent.change(input, { target: { value: '30' } });
      fireEvent.keyDown(input, { keyCode: 13 });
      expect(container.querySelector('.t-is-current')).toHaveTextContent('20');

      fireEvent.change(input, { target: { value: '-1' } });
      fireEvent.keyDown(input, { keyCode: 13 });
      expect(container.querySelector('.t-is-current')).toHaveTextContent('1');
    });

    test('total[number]', () => {
      const wrapper = render(<Pagination total={0} />);
      expect(() => wrapper.unmount()).not.toThrow();
    });

    describe('totalContent', () => {
      it('[string/function] - switches to a renderer after the total shrinks', () => {
        const props = { defaultCurrent: 3, defaultPageSize: 10 };
        const { getByText, rerender } = render(<Pagination {...props} total={25} totalContent="总条数" />);
        expect(getByText('总条数')).toBeInTheDocument();

        const totalContent = vi.fn(() => null);
        rerender(<Pagination {...props} total={15} totalContent={totalContent as unknown as React.ReactNode} />);
        expect(totalContent).toHaveBeenLastCalledWith(15, [0, 0]);
      });

      it.each([
        { total: 0, current: 1, range: [0, 0] },
        { total: 25, current: 1, range: [1, 10] },
        { total: 25, current: 3, range: [21, 25] },
        { total: 21, current: 3, range: [21, 21] },
        { total: 20, current: 3, range: [0, 0] },
        { total: 15, current: 3, range: [0, 0] },
      ])('[function] - total=$total, current=$current', ({ total, current, range }) => {
        const totalContent = vi.fn(() => null);
        render(
          <Pagination
            total={total}
            current={current}
            pageSize={10}
            totalContent={totalContent as unknown as React.ReactNode}
          />,
        );
        expect(totalContent).toHaveBeenLastCalledWith(total, range);
      });
    });
  });

  describe('scenarios', () => {
    test('total with pageSize clamps navigation at page boundaries', () => {
      const { container, getByText } = render(<Pagination total={300} pageSize={15} />);

      fireEvent.click(getByText('20'));
      expect(container.querySelector('.t-is-current')).toHaveTextContent('20');

      fireEvent.click(container.querySelector('.t-pagination__btn-next'));
      expect(container.querySelector('.t-is-current')).toHaveTextContent('20');

      fireEvent.click(container.querySelector('.t-pagination__btn-prev'));
      expect(container.querySelector('.t-is-current')).toHaveTextContent('19');
    });

    test('total with defaultPageSize navigates folded page groups', () => {
      const changeFn = vi.fn();
      const { getByText, container } = render(<Pagination total={100} defaultPageSize={5} onChange={changeFn} />);
      expect(container.querySelector('.t-icon-ellipsis')).toBeInTheDocument();

      fireEvent.click(getByText('2'));
      expect(changeFn.mock.calls[0][0]).toEqual({
        current: 2,
        previous: 1,
        pageSize: 5,
      });

      fireEvent.mouseOver(container.querySelector('.t-pagination__number--more'));
      expect(container.querySelector('.t-icon-chevron-right-double')).toBeInTheDocument();
      fireEvent.mouseOut(container.querySelector('.t-pagination__number--more'));
      expect(container.querySelector('.t-icon-chevron-right-double')).not.toBeInTheDocument();

      fireEvent.click(container.querySelector('.t-pagination__number--more'));
      expect(changeFn.mock.calls[1][0]).toEqual({
        current: 7,
        previous: 2,
        pageSize: 5,
      });

      fireEvent.mouseOver(container.querySelector('.t-pagination__number--more'));
      expect(container.querySelector('.t-icon-chevron-left-double')).toBeInTheDocument();
      fireEvent.mouseOut(container.querySelector('.t-pagination__number--more'));
      expect(container.querySelector('.t-icon-chevron-left-double')).not.toBeInTheDocument();

      fireEvent.click(container.querySelector('.t-pagination__number--more'));
      expect(container.querySelector('.t-is-current')).toHaveTextContent('2');
    });
  });

  describe('events', () => {
    test('onCurrentChange and onChange skip jumps normalized to the current page', () => {
      const onCurrentChange = vi.fn();
      const onChange = vi.fn();
      const { getByRole } = render(
        <Pagination
          total={100}
          defaultPageSize={10}
          showPageSize={false}
          showJumper
          onCurrentChange={onCurrentChange}
          onChange={onChange}
        />,
      );
      const input = getByRole('textbox');
      const jump = (value: string) => {
        fireEvent.focus(input);
        fireEvent.change(input, { target: { value } });
        fireEvent.keyDown(input, { key: 'Enter', keyCode: 13 });
        fireEvent.blur(input);
      };

      jump('0');
      expect(input).toHaveValue('1');
      jump('1.5');
      expect(input).toHaveValue('1');
      expect(onCurrentChange).not.toHaveBeenCalled();
      expect(onChange).not.toHaveBeenCalled();

      jump('12');
      expect(input).toHaveValue('10');
      const pageInfo = { current: 10, previous: 1, pageSize: 10 };
      expect(onCurrentChange).toHaveBeenCalledWith(10, pageInfo);
      expect(onChange).toHaveBeenCalledWith(pageInfo);

      jump('99');
      expect(input).toHaveValue('10');
      expect(onCurrentChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledTimes(1);
    });
  });
});
