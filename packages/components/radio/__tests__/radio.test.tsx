import React from 'react';
import { fireEvent, render, vi } from '@tdesign/internal-tests';

import { Radio } from '..';

describe('Radio', () => {
  describe('props', () => {
    it('allowUncheck', () => {
      const { container } = render(<Radio allowUncheck={true} checked={true} />);
      fireEvent.click(container.firstChild);
      expect(container.firstChild).toHaveClass('t-radio', 't-is-checked');
    });

    it('checked[boolean]', () => {
      // checked default value is false
      const { container: container1 } = render(<Radio></Radio>);
      expect(container1.querySelector(`.${'t-is-checked'}`)).toBeFalsy();
      // checked = true
      const { container: container2 } = render(<Radio checked={true}></Radio>);
      expect(container2.firstChild).toHaveClass('t-is-checked');
      expect(container2.querySelector('input').checked).toBeTruthy();
      expect(container2).toMatchSnapshot();
      // checked = false
      const { container: container3 } = render(<Radio checked={false}></Radio>);
      expect(container3.querySelector(`.${'t-is-checked'}`)).toBeFalsy();
      expect(container3).toMatchSnapshot();
      const { container: container4, queryByText } = render(<Radio checked={true}>单选框</Radio>);
      expect(container4.firstChild).toHaveClass('t-radio', 't-is-checked');
      expect(queryByText('单选框')).toBeInTheDocument();
    });

    it('disabled[boolean]', () => {
      // disabled default value is undefined
      const { container: container1 } = render(<Radio>Text</Radio>);
      expect(container1.querySelector(`.${'t-is-disabled'}`)).toBeFalsy();
      // disabled = true
      const { container: container2 } = render(<Radio disabled={true}>Text</Radio>);
      expect(container2.firstChild).toHaveClass('t-is-disabled');
      expect(container2).toMatchSnapshot();
      // disabled = false
      const { container: container3 } = render(<Radio disabled={false}>Text</Radio>);
      expect(container3.querySelector(`.${'t-is-disabled'}`)).toBeFalsy();
      expect(container3).toMatchSnapshot();
    });

    it('name', () => {
      const wrapper = render(<Radio name="radio-gender-name"></Radio>);
      const container = wrapper.container.querySelector('input');
      expect(container.getAttribute('name')).toBe('radio-gender-name');
    });

    it('value', () => {
      const { container } = render(<Radio value="radio-value"></Radio>);
      const domWrapper = container.querySelector('input');
      expect(domWrapper.value).toBe('radio-value');
    });

    it('defaultChecked', () => {
      const { container } = render(<Radio defaultChecked={true}></Radio>);
      expect(container.firstChild).toHaveClass('t-radio', 't-is-checked');
    });

    it('children', () => {
      const { container } = render(
        <Radio>
          <span className="custom-node">TNode</span>
        </Radio>,
      );
      expect(container.querySelector('.custom-node')).toBeTruthy();
      expect(container).toMatchSnapshot();
    });

    describe('label', () => {
      it('label[TNode]', () => {
        const { container } = render(<Radio label={<span className="custom-node">TNode</span>}></Radio>);
        expect(container.querySelector('.custom-node')).toBeTruthy();
        expect(container.querySelector('.t-radio__label')).toBeTruthy();
        expect(container).toMatchSnapshot();
      });

      it('label[string]', () => {
        const { queryByText } = render(<Radio label="选中项" />);
        expect(queryByText('选中项')).toBeInTheDocument();
      });
    });
  });

  describe('events', () => {
    it('click', () => {
      const onClickFn = vi.fn();
      const { container } = render(<Radio onClick={onClickFn}></Radio>);
      fireEvent.click(container.firstChild);
      expect(onClickFn).toHaveBeenCalled();
      expect(onClickFn.mock.calls[0][0].e.stopPropagation).toBeTruthy();
    });

    it('onChange', () => {
      const onChangeFn = vi.fn();
      const { container } = render(<Radio checked={true} allowUncheck={true} onChange={onChangeFn} />);
      fireEvent.click(container.firstChild);
      expect(onChangeFn).toHaveBeenCalled();
      expect(onChangeFn.mock.calls[0][0]).toBe(false);
      expect(onChangeFn.mock.calls[0][1].e.type).toBe('click');

      const disabledOnChangeFn = vi.fn();
      const { container: disabledContainer } = render(<Radio disabled={true} onChange={disabledOnChangeFn} />);
      fireEvent.click(disabledContainer.firstElementChild);
      expect(disabledOnChangeFn).not.toHaveBeenCalled();
    });
  });
});
