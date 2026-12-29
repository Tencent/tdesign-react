import React from 'react';
import { describe, expect, it, vi } from '@tdesign/internal-tests';
import { fireEvent, render, screen } from '@testing-library/react';

import { Stepper } from '../index';

const prefix = 't';
const stepperClass = `${prefix}-stepper`;
const baseClass = `.${stepperClass}`;

describe('Stepper', () => {
  describe('props', () => {
    it('className', async () => {
      const { container } = render(<Stepper className="t-custom-stepper"></Stepper>);
      expect(container.querySelector('.t-custom-stepper')).toBeTruthy();
    });

    it('style', async () => {
      const { container } = render(<Stepper style={{ color: 'red' }}></Stepper>);
      expect(container.querySelector(baseClass).getAttribute('style')).toContain('color: red;');
    });

    it('disableInput', () => {
      const { container } = render(<Stepper disableInput></Stepper>);
      const $stepperItem = container.querySelector('.t-stepper__input') as HTMLElement;
      expect($stepperItem).toBeDisabled();
    });

    it('disabled', () => {
      const { container } = render(<Stepper disabled></Stepper>);
      const $stepperItem = container.querySelector('.t-stepper__input') as HTMLElement;
      expect($stepperItem).toBeDisabled();
    });

    it('inputWidth', () => {
      const { container } = render(<Stepper inputWidth={100}></Stepper>);
      const $stepperItem = container.querySelector('.t-stepper__input') as HTMLElement;
      expect($stepperItem.style.width).toBe('100px');
    });

    it('integer[false]', () => {
      const { container } = render(<Stepper integer={false} value={0.5}></Stepper>);
      const $stepperItem = container.querySelector('.t-stepper__input') as HTMLElement;
      expect($stepperItem.getAttribute('value')).toBe('0.5');
    });

    it('max', () => {
      const { container } = render(<Stepper max={10} value={10}></Stepper>);
      const $stepperItem = container.querySelector('.t-stepper__plus') as HTMLElement;
      expect($stepperItem).toHaveClass(`${stepperClass}--normal-disabled`);
    });

    it('min', () => {
      const { container } = render(<Stepper min={1} value={1}></Stepper>);
      const $stepperItem = container.querySelector(`${baseClass}__minus`) as HTMLElement;
      expect($stepperItem).toHaveClass(`${stepperClass}--normal-disabled`);
    });

    it('step', () => {
      const { container } = render(<Stepper theme="filled" defaultValue={0.5} integer={false} step={0.5}></Stepper>);
      const $stepperPlus = container.querySelector('.t-stepper__plus') as HTMLElement;
      const $stepperItem = container.querySelector('.t-stepper__input') as HTMLElement;
      fireEvent.click($stepperPlus);
      expect($stepperItem.getAttribute('value')).toBe('1.0');
    });

    it('value', () => {
      const { container } = render(<Stepper value={10}></Stepper>);
      const $stepperItem = container.querySelector(`${baseClass}__input`) as HTMLElement;
      expect($stepperItem.getAttribute('value')).toBe('10');
    });

    it('defaultValue', () => {
      const { container } = render(<Stepper defaultValue={10}></Stepper>);
      const $stepperItem = container.querySelector(`${baseClass}__input`) as HTMLElement;
      expect($stepperItem.getAttribute('value')).toBe('10');
    });

    it.each(['small', 'medium', 'large'] as const)('size[%s]', (size) => {
      const { container } = render(<Stepper size={size} />);
      expect(container.querySelector(baseClass)).toHaveClass(`${stepperClass}--${size}`);
    });

    it.each(['normal', 'filled', 'outline'] as const)('theme[%s]', (theme) => {
      const { container } = render(<Stepper theme={theme} />);
      expect(container.querySelector(`${baseClass}__input`)).toHaveClass(`${stepperClass}__input--${theme}`);
      expect(container.querySelector(`${baseClass}__plus`)).toHaveClass(`${stepperClass}__plus--${theme}`);
      expect(container.querySelector(`${baseClass}__minus`)).toHaveClass(`${stepperClass}__minus--${theme}`);
    });
  });

  describe('events', () => {
    it('blur', async () => {
      const onChange = vi.fn();
      const onBlur = vi.fn();
      const { container } = render(<Stepper defaultValue={99} onBlur={onBlur} onChange={onChange} />);
      const $input = container.querySelector(`${baseClass}__input`) as HTMLElement;
      fireEvent.blur($input);
      expect(onBlur).toHaveBeenCalled();
    });

    it('focus', async () => {
      const onFocus = vi.fn();
      const { container } = render(<Stepper defaultValue={10} max={10} onFocus={onFocus} />);
      const $input = container.querySelector(`${baseClass}__input`) as HTMLElement;
      fireEvent.focus($input);
      expect(onFocus).toHaveBeenCalled();
    });

    describe('onChange', () => {
      it('decrement', async () => {
        const onChange = vi.fn();
        const { container } = render(<Stepper defaultValue={99} onChange={onChange} />);
        const $minusBtn = container.querySelector(`${baseClass}__minus`) as HTMLElement;
        fireEvent.click($minusBtn);
        expect(onChange).toHaveBeenCalled();
      });

      it('valid input', async () => {
        const onChange = vi.fn();
        render(<Stepper defaultValue={10} onChange={onChange} />);

        const input = screen.getByRole('textbox');
        fireEvent.change(input, { target: { value: '20' } });
        expect(onChange).toHaveBeenCalled();
      });

      it('invalid input', async () => {
        const onChange = vi.fn();
        render(<Stepper defaultValue={10} onChange={onChange} />);
        const input = screen.getByRole('textbox');
        fireEvent.change(input, { target: { value: 'not number' } });
        expect(onChange).not.toHaveBeenCalled();
      });

      it('valid input on blur', async () => {
        const onChange = vi.fn();
        render(<Stepper defaultValue={10} onChange={onChange} />);
        const input = screen.getByRole('textbox');
        fireEvent.blur(input, { target: { value: '20' } });
        expect(onChange).toHaveBeenCalled();
      });

      it('invalid input on blur', async () => {
        const onChange = vi.fn();
        render(<Stepper defaultValue={10} onChange={onChange} />);
        const input = screen.getByRole('textbox');
        fireEvent.blur(input, { target: { value: 'not number' } });
        expect(onChange).not.toHaveBeenCalled();
      });
    });

    describe('onOverlimit', () => {
      it('increment', async () => {
        const onOverlimit = vi.fn();
        const { container } = render(<Stepper defaultValue={10} max={10} onOverlimit={onOverlimit} />);
        const $plusBtn = container.querySelector(`${baseClass}__plus`) as HTMLElement;
        fireEvent.click($plusBtn);
        expect(onOverlimit).toHaveBeenCalledWith('plus');
      });

      it('decrement', async () => {
        const onOverlimit = vi.fn();
        const { container } = render(<Stepper defaultValue={10} min={10} onOverlimit={onOverlimit} />);
        const $plusBtn = container.querySelector(`${baseClass}__minus`) as HTMLElement;
        fireEvent.click($plusBtn);
        expect(onOverlimit).toHaveBeenCalledWith('minus');
      });

      it('disabled', async () => {
        const onOverlimit = vi.fn();
        const { container } = render(<Stepper defaultValue={10} disabled onOverlimit={onOverlimit} />);
        const $plusBtn = container.querySelector(`${baseClass}__plus`) as HTMLElement;
        fireEvent.click($plusBtn);
        expect(onOverlimit).toHaveBeenCalledWith('plus');
      });
    });
  });
});
