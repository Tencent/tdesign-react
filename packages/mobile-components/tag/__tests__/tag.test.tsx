import React from 'react';
import { AppIcon } from 'tdesign-icons-react';
import { describe, expect, fireEvent, it, render, vi } from '@tdesign/internal-tests';

import { Tag, TagCheck } from '../index';

const prefix = 't';
const tagClass = `${prefix}-tag`;
const baseClass = `.${tagClass}`;

describe('Tag', () => {
  describe('props', () => {
    it('content', () => {
      const { container } = render(<Tag content="tag" />);
      const $tagItem = container.querySelector(baseClass) as HTMLElement;
      expect($tagItem.textContent).toBe('tag');
    });

    it('children', () => {
      const { container } = render(<Tag>tag</Tag>);
      const $tagItem = container.querySelector(baseClass) as HTMLElement;
      expect($tagItem.textContent).toBe('tag');
    });

    it('closable', () => {
      const { container } = render(<Tag closable />);
      const $tagItem = container.querySelector(baseClass) as HTMLElement;
      expect($tagItem.querySelector(`${baseClass}__icon-close`)).toBeInTheDocument();
    });

    it('disabled', () => {
      const { container } = render(<Tag disabled />);
      const $tagItem = container.querySelector(baseClass) as HTMLElement;
      expect($tagItem).toHaveClass(`${tagClass}--disabled`);
    });

    it('icon', () => {
      const { container } = render(<Tag icon={<AppIcon />} />);
      const $icon = container.querySelector(`${baseClass}__icon`) as HTMLElement;
      expect($icon).toBeTruthy();
    });

    it('maxWidth', () => {
      const { container } = render(<Tag maxWidth={100} />);
      const $tagItem = container.querySelector(baseClass) as HTMLElement;
      expect($tagItem.style.maxWidth).toBe('100px');
    });

    it.each(['square', 'round', 'mark'] as const)('shape[%s]', (shape) => {
      const { container } = render(<Tag shape={shape} />);
      expect(container.querySelector(baseClass)).toHaveClass(`${tagClass}--${shape}`);
    });

    it.each(['default', 'primary', 'warning', 'danger', 'success'] as const)('theme[%s]', (theme) => {
      const { container } = render(<Tag theme={theme} />);
      expect(container.querySelector(baseClass)).toHaveClass(`${tagClass}--${theme}`);
    });

    it.each(['light', 'dark', 'outline', 'light-outline'] as const)('variant[%s]', (variant) => {
      const { container } = render(<Tag variant={variant} />);
      expect(container.querySelector(baseClass)).toHaveClass(`${tagClass}--${variant}`);
    });

    it.each(['small', 'medium', 'large', 'extra-large'] as const)('size[%s]', (size) => {
      const { container } = render(<Tag size={size} />);
      expect(container.querySelector(baseClass)).toHaveClass(`${tagClass}--${size}`);
    });
  });

  describe('events', () => {
    describe('click', () => {
      it('enabled', async () => {
        const handleClick = vi.fn();
        const { container } = render(<Tag onClick={handleClick} />);
        const tag = container.querySelector(`${baseClass}`);
        fireEvent.click(tag);
        expect(handleClick).toHaveBeenCalled();
      });

      it('disabled', async () => {
        const handleClick = vi.fn();
        const { container } = render(<Tag onClick={handleClick} disabled />);
        const tag = container.querySelector(`${baseClass}`);
        fireEvent.click(tag);
        expect(handleClick).not.toHaveBeenCalled();
      });
    });

    describe('close', () => {
      it('enabled', async () => {
        const handleClose = vi.fn();
        const { container } = render(<Tag onClose={handleClose} closable />);
        const closeBtn = container.querySelector(`${baseClass}__icon-close`);
        fireEvent.click(closeBtn);
        expect(handleClose).toHaveBeenCalled();
      });

      it('disabled', async () => {
        const handleClose = vi.fn();
        const { container } = render(<Tag onClose={handleClose} disabled closable />);
        const closeBtn = container.querySelector(`${baseClass}__icon-close`);
        fireEvent.click(closeBtn);
        expect(handleClose).not.toHaveBeenCalled();
      });
    });
  });
});

describe('TagCheck', () => {
  describe('props', () => {
    it('content', () => {
      const { container } = render(<TagCheck content="tag" />);
      const $tagItem = container.querySelector(baseClass) as HTMLElement;
      expect($tagItem.textContent).toBe('tag');
    });

    it('children', () => {
      const { container } = render(<TagCheck>tag</TagCheck>);
      const $tagItem = container.querySelector(baseClass) as HTMLElement;
      expect($tagItem.textContent).toBe('tag');
    });

    it('checked[false] and defaultChecked', () => {
      const { container, rerender } = render(<TagCheck defaultChecked content={['已选中态', '未选中态']}></TagCheck>);
      const $tagItem = container.querySelector(baseClass) as HTMLElement;
      expect($tagItem).toHaveClass(`${tagClass}--checked`);

      rerender(<TagCheck checked={false} content={['已选中态', '未选中态']}></TagCheck>);
      expect($tagItem).not.toHaveClass(`${tagClass}--checked`);
      expect(container.querySelector(`${baseClass}__text`).innerHTML).toBe('未选中态');
    });

    it('closable', () => {
      const { container } = render(<TagCheck closable />);
      const $tagItem = container.querySelector(baseClass) as HTMLElement;
      expect($tagItem.querySelector(`${baseClass}__icon-close`)).toBeInTheDocument();
    });

    it('disabled', () => {
      const { container } = render(<TagCheck disabled />);
      const $tagItem = container.querySelector(baseClass) as HTMLElement;
      expect($tagItem).toHaveClass(`${tagClass}--disabled`);
    });

    it('icon', () => {
      const { container } = render(<TagCheck icon={<AppIcon />} />);
      const $tagItem = container.querySelector(baseClass) as HTMLElement;
      expect($tagItem.querySelector(`${baseClass}__icon`)).toBeInTheDocument();
    });

    it('defaultChecked', () => {
      const { container } = render(<TagCheck defaultChecked />);
      const $tagItem = container.querySelector(baseClass) as HTMLElement;
      expect($tagItem).toHaveClass(`${tagClass}--checked`);
    });

    it.each(['square', 'round', 'mark'] as const)('shape[%s]', (shape) => {
      const { container } = render(<TagCheck shape={shape} />);
      expect(container.querySelector(baseClass)).toHaveClass(`${tagClass}--${shape}`);
    });

    it.each(['small', 'medium', 'large'] as const)('size[%s]', (size) => {
      const { container } = render(<TagCheck size={size} />);
      expect(container.querySelector(baseClass)).toHaveClass(`${tagClass}--${size}`);
    });

    it.each(['dark', 'light', 'outline', 'light-outline'] as const)('variant[%s]', (variant) => {
      const { container } = render(<TagCheck variant={variant} />);
      expect(container.querySelector(baseClass)).toHaveClass(`${tagClass}--${variant}`);
    });
  });

  describe('events', () => {
    describe('click', () => {
      it('enabled', () => {
        const handleClick = vi.fn();
        const { container } = render(<TagCheck onClick={handleClick} />);
        const $tagItem = container.querySelector(baseClass) as HTMLElement;
        fireEvent.click($tagItem);
        expect(handleClick).toHaveBeenCalled();
      });

      it('disabled', () => {
        const handleClick = vi.fn();
        const { container } = render(<TagCheck onClick={handleClick} disabled />);
        const $tagItem = container.querySelector(baseClass) as HTMLElement;
        fireEvent.click($tagItem);
        expect(handleClick).not.toHaveBeenCalled();
      });
    });

    describe('close', () => {
      it('enabled', () => {
        const handleClose = vi.fn();
        const { container } = render(<TagCheck onClose={handleClose} closable />);
        const closeBtn = container.querySelector(`${baseClass}__icon-close`);
        fireEvent.click(closeBtn);
        expect(handleClose).toHaveBeenCalled();
      });

      it('disabled', () => {
        const handleClose = vi.fn();
        const { container } = render(<TagCheck onClose={handleClose} closable disabled />);
        const closeBtn = container.querySelector(`${baseClass}__icon-close`);
        fireEvent.click(closeBtn);
        expect(handleClose).not.toHaveBeenCalled();
      });
    });
  });
});
