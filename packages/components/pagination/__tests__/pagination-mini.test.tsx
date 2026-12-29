import React from 'react';
import { render, vi } from '@tdesign/internal-tests';

import PaginationMini from '../PaginationMini';

describe('PaginationMini', () => {
  describe('props', () => {
    it('disabled[object]', () => {
      const disabledPrev = {
        prev: true,
        current: false,
        next: false,
      };
      const disabledCurrent = {
        prev: false,
        current: true,
        next: false,
      };
      const disabledNext = {
        prev: false,
        current: false,
        next: true,
      };
      const onChange = vi.fn();
      const { container } = render(<PaginationMini disabled={disabledPrev} onChange={onChange} />);
      const { container: container2 } = render(<PaginationMini disabled={disabledCurrent} onChange={onChange} />);
      const { container: container3 } = render(<PaginationMini disabled={disabledNext} onChange={onChange} />);
      const prev = container.querySelector('.t-pagination-mini__prev');
      const current = container2.querySelector('.t-pagination-mini__current');
      const next = container3.querySelector('.t-pagination-mini__next');
      expect(prev).toHaveClass('t-is-disabled');
      expect(current).toHaveClass('t-is-disabled');
      expect(next).toHaveClass('t-is-disabled');
    });

    it('tips[boolean/JumperTipsConfig]', () => {
      const { container, rerender } = render(<PaginationMini tips />);
      const prev = container.querySelector('.t-pagination-mini__prev');
      const current = container.querySelector('.t-pagination-mini__current');
      const next = container.querySelector('.t-pagination-mini__next');

      expect(prev.getAttribute('title')).toBe('上一页');
      expect(current.getAttribute('title')).toBe('当前');
      expect(next.getAttribute('title')).toBe('下一页');

      rerender(<PaginationMini tips={{ prev: 'previous', current: 'now', next: 'next' }} />);
      expect(prev.getAttribute('title')).toBe('previous');
      expect(current.getAttribute('title')).toBe('now');
      expect(next.getAttribute('title')).toBe('next');
    });

    it('size[small]', () => {
      const { container } = render(<PaginationMini size="small" />);
      container.querySelectorAll('.t-button').forEach((item) => {
        expect(item).toHaveClass('t-size-s');
      });

      expect(container.querySelectorAll('.t-button').length).toBe(3);
    });

    it('size[medium]', () => {
      const wrapper = render(<PaginationMini />);
      expect(() => wrapper.unmount()).not.toThrow();
    });
  });

  describe('events', () => {
    it('onChange', () => {
      const onChange = vi.fn();
      const { container } = render(<PaginationMini onChange={onChange} />);
      const prev = container.querySelector('.t-pagination-mini__prev');
      const current = container.querySelector('.t-pagination-mini__current');
      const next = container.querySelector('.t-pagination-mini__next');
      prev?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(onChange.mock.calls[0][0].trigger).toBe('prev');
      current?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(onChange.mock.calls[1][0].trigger).toBe('current');
      next?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(onChange.mock.calls[2][0].trigger).toBe('next');
      expect(onChange).toHaveBeenCalledTimes(3);
    });
  });
});
