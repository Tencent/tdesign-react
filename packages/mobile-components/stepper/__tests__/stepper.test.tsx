import React from 'react';
import { describe, expect, it, vi } from '@tdesign/internal-tests';
import { fireEvent, render, screen } from '@testing-library/react';

import { Stepper } from '../index';

const prefix = 't';
const baseClass = `.${prefix}-stepper`;

describe('stepper', () => {
  describe('props', () => {
    it('className[string]', async () => {
      const { container } = render(<Stepper className="t-custom-stepper"></Stepper>);
      expect(container.querySelector('.t-custom-stepper')).toBeTruthy();
    });

    it('style[CSSProperties]', async () => {
      const { container } = render(<Stepper style={{ color: 'red' }}></Stepper>);
      expect(container.querySelector(baseClass).getAttribute('style')).toContain('color: red;');
    });

    it('disableInput[boolean]', () => {
      const { container } = render(<Stepper disableInput></Stepper>);
      const $stepperItem = container.querySelector('.t-stepper__input') as HTMLElement;
      expect($stepperItem.classList.contains(`${baseClass}--disabled`));
    });

    it('disabled[boolean]', () => {
      const { container } = render(<Stepper disabled></Stepper>);
      const $stepperItem = container.querySelector('.t-stepper__input') as HTMLElement;
      expect($stepperItem.classList.contains(`${baseClass}--disabled`));
    });

    it('inputWidth[number]', () => {
      const { container } = render(<Stepper inputWidth={100}></Stepper>);
      const $stepperItem = container.querySelector('.t-stepper__input') as HTMLElement;
      expect($stepperItem.style.width).toBe('100px');
    });

    it('integer[boolean]', () => {
      const { container } = render(<Stepper integer={false} value={0.5}></Stepper>);
      const $stepperItem = container.querySelector('.t-stepper__input') as HTMLElement;
      expect($stepperItem.getAttribute('value')).toBe('0.5');
    });

    it('max[number]', () => {
      const { container } = render(<Stepper max={10} value={10}></Stepper>);
      const $stepperItem = container.querySelector('.t-stepper__plus') as HTMLElement;
      expect($stepperItem.classList.contains(`${baseClass}--filled-disabled`));
    });

    it('min[number]', () => {
      const { container } = render(<Stepper min={1} value={1}></Stepper>);
      const $stepperItem = container.querySelector(`${baseClass}__minus`) as HTMLElement;
      expect($stepperItem.classList.contains(`${baseClass}--filled-disabled`));
    });

    it('size[SizeEnum]', () => {
      const size = ['small', 'medium', 'large'] as ('small' | 'medium' | 'large')[];
      size.forEach((s) => {
        const { container } = render(<Stepper size={s}></Stepper>);
        const $stepperItem = container.querySelector(`${baseClass}`) as HTMLElement;
        expect($stepperItem.classList.contains(`${baseClass}--${s}`));
      });
    });

    it('step[number]', () => {
      const { container } = render(<Stepper theme="filled" defaultValue={0.5} integer={false} step={0.5}></Stepper>);
      const $stepperPlus = container.querySelector('.t-stepper__plus') as HTMLElement;
      const $stepperItem = container.querySelector('.t-stepper__input') as HTMLElement;
      fireEvent.click($stepperPlus);
      expect($stepperItem.getAttribute('value')).toBe('1.0');
    });

    it('theme[normal/filled/outline]', () => {
      const theme = ['normal', 'filled', 'outline'] as ('normal' | 'filled' | 'outline')[];
      theme.forEach((t) => {
        const { container } = render(<Stepper theme={t}></Stepper>);
        const $stepperItem = container.querySelector(`${baseClass}`) as HTMLElement;
        expect($stepperItem.classList.contains(`${baseClass}--${t}`));
      });
    });

    it('value[string/number]', () => {
      const { container } = render(<Stepper value={10}></Stepper>);
      const $stepperItem = container.querySelector(`${baseClass}__input`) as HTMLElement;
      expect($stepperItem.getAttribute('value')).toBe('10');

      const { container: stringContainer } = render(<Stepper value="12"></Stepper>);
      const $stringItem = stringContainer.querySelector(`${baseClass}__input`) as HTMLElement;
      expect($stringItem.getAttribute('value')).toBe('12');
    });

    it('defaultValue[string/number]', () => {
      const { container } = render(<Stepper defaultValue={10}></Stepper>);
      const $stepperItem = container.querySelector(`${baseClass}__input`) as HTMLElement;
      expect($stepperItem.getAttribute('value')).toBe('10');

      const { container: stringContainer } = render(<Stepper defaultValue="12"></Stepper>);
      const $stringItem = stringContainer.querySelector(`${baseClass}__input`) as HTMLElement;
      expect($stringItem.getAttribute('value')).toBe('12');
    });
  });

  describe('events', () => {
    describe('event', () => {
      it(': blur', async () => {
        const onChange = vi.fn();
        const onBlur = vi.fn();
        const { container } = render(<Stepper defaultValue={99} onBlur={onBlur} onChange={onChange} />);
        const $input = container.querySelector(`${baseClass}__input`) as HTMLElement;
        fireEvent.blur($input);
        expect(onBlur).toHaveBeenCalled();
      });

      it(': change minus', async () => {
        const onChange = vi.fn();
        const { container } = render(<Stepper defaultValue={99} onChange={onChange} />);
        const $minusBtn = container.querySelector(`${baseClass}__minus`) as HTMLElement;
        fireEvent.click($minusBtn);
        expect(onChange).toHaveBeenCalled();
      });

      it(': change input valid', async () => {
        const onChange = vi.fn();
        render(<Stepper defaultValue={10} onChange={onChange} />);

        const input = screen.getByRole('textbox');
        fireEvent.change(input, { target: { value: '20' } });
        expect(onChange).toHaveBeenCalled();
      });

      it(': change input invalid', async () => {
        const onChange = vi.fn();
        render(<Stepper defaultValue={10} onChange={onChange} />);
        const input = screen.getByRole('textbox');
        fireEvent.change(input, { target: { value: 'not number' } });
        expect(onChange).not.toHaveBeenCalled();
      });

      it(': change blur valid', async () => {
        const onChange = vi.fn();
        render(<Stepper defaultValue={10} onChange={onChange} />);
        const input = screen.getByRole('textbox');
        fireEvent.blur(input, { target: { value: '20' } });
        expect(onChange).toHaveBeenCalled();
      });

      it(': change blur invalid', async () => {
        const onChange = vi.fn();
        render(<Stepper defaultValue={10} onChange={onChange} />);
        const input = screen.getByRole('textbox');
        fireEvent.blur(input, { target: { value: 'not number' } });
        expect(onChange).not.toHaveBeenCalled();
      });

      it(': overlimit plus', async () => {
        const onOverlimit = vi.fn();
        const { container } = render(<Stepper defaultValue={10} max={10} onOverlimit={onOverlimit} />);
        const $plusBtn = container.querySelector(`${baseClass}__plus`) as HTMLElement;
        fireEvent.click($plusBtn);
        expect(onOverlimit).toHaveBeenCalledWith('plus');
      });

      it(': overlimit minus', async () => {
        const onOverlimit = vi.fn();
        const { container } = render(<Stepper defaultValue={10} min={10} onOverlimit={onOverlimit} />);
        const $plusBtn = container.querySelector(`${baseClass}__minus`) as HTMLElement;
        fireEvent.click($plusBtn);
        expect(onOverlimit).toHaveBeenCalledWith('minus');
      });

      it(': overlimit disabled', async () => {
        const onOverlimit = vi.fn();
        const { container } = render(<Stepper defaultValue={10} disabled onOverlimit={onOverlimit} />);
        const $plusBtn = container.querySelector(`${baseClass}__plus`) as HTMLElement;
        fireEvent.click($plusBtn);
        expect(onOverlimit).toHaveBeenCalledWith('plus');
      });

      it(': focus', async () => {
        const onFocus = vi.fn();
        const { container } = render(<Stepper defaultValue={10} max={10} onFocus={onFocus} />);
        const $input = container.querySelector(`${baseClass}__input`) as HTMLElement;
        fireEvent.focus($input);
        expect(onFocus).toHaveBeenCalled();
      });
    });
  });
});
