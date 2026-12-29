import React from 'react';
import { describe, mockTimeout, render, vi } from '@tdesign/internal-tests';

import Affix from '../index';

describe('Affix', () => {
  const mockFn = vi.spyOn(HTMLDivElement.prototype, 'getBoundingClientRect');
  const mockScrollTo = async (top: number) => {
    mockFn.mockImplementation(() => ({
      top,
      bottom: 0,
      left: 0,
      right: 0,
      height: 0,
      width: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }));
  };

  beforeEach(async () => {
    await mockScrollTo(0);
  });

  describe('props', () => {
    it('className', async () => {
      const { container } = render(
        <Affix className="custom-class-name">
          <div>固钉</div>
        </Affix>,
      );

      const affixElement = container.querySelector('.custom-class-name');
      expect(affixElement).not.toBeNull();
      expect(affixElement?.className).toContain('custom-class-name');
    });

    it('style', async () => {
      const { container } = render(
        <Affix style={{ background: 'red' }} className="custom-class-name">
          <div>固钉</div>
        </Affix>,
      );
      const affixElement = container.querySelector('.custom-class-name');
      expect(affixElement).not.toBeNull();
      expect((affixElement as HTMLElement)?.style.background).toBe('red');
    });

    it('content and children', () => {
      const contentWrapper = render(<Affix content={<div>content</div>} />);
      const childrenWrapper = render(<Affix>children</Affix>);

      expect(contentWrapper.queryByText('content')).toBeInTheDocument();
      expect(childrenWrapper.queryByText('children')).toBeInTheDocument();
    });
  });

  describe('scenarios', () => {
    describe('fixed offsets', () => {
      it('offsetTop trigger onFixedChange and zIndex', async () => {
        const onFixedChangeMock = vi.fn();

        const { getByText } = render(
          <Affix offsetTop={20} onFixedChange={onFixedChangeMock} zIndex={2}>
            <div>固钉</div>
          </Affix>,
        );
        // 默认
        expect(onFixedChangeMock).toHaveBeenCalledTimes(0);
        expect(getByText('固钉').parentNode).not.toHaveClass('t-affix');
        expect(getByText('固钉').parentElement?.style.zIndex).toBe('');

        // offsetTop
        await mockScrollTo(30);
        await mockScrollTo(10);
        await mockTimeout(() => false, 200);
        expect(onFixedChangeMock).toHaveBeenCalledTimes(1);

        expect(getByText('固钉').parentNode).toHaveClass('t-affix');
        expect(getByText('固钉').parentElement?.style.zIndex).toBe('2');
      });

      it('offsetBottom trigger onFixedChange and zIndex', async () => {
        const onFixedChangeMock = vi.fn();

        const { getByText } = render(
          <Affix offsetBottom={20} onFixedChange={onFixedChangeMock} zIndex={2}>
            <div>固钉</div>
          </Affix>,
        );
        // 默认
        expect(onFixedChangeMock).toHaveBeenCalledTimes(0);
        expect(getByText('固钉').parentNode).not.toHaveClass('t-affix');
        expect(getByText('固钉').parentElement?.style.zIndex).toBe('');

        const { innerHeight } = window;
        mockFn.mockImplementation(() => ({
          top: innerHeight - 10,
          bottom: innerHeight,
          left: 0,
          right: 0,
          height: 10,
          width: 0,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }));
        await mockTimeout(() => false, 200);
        expect(onFixedChangeMock).toHaveBeenCalledTimes(1);

        expect(getByText('固钉').parentNode).toHaveClass('t-affix');
        expect(getByText('固钉').parentElement?.style.zIndex).toBe('2');
      });

      it('offsetTop and offsetBottom trigger onFixedChange and zIndex', async () => {
        const onFixedChangeMock = vi.fn();

        const { getByText } = render(
          <Affix offsetBottom={20} offsetTop={20} onFixedChange={onFixedChangeMock} zIndex={2}>
            <div>固钉</div>
          </Affix>,
        );
        // 默认
        expect(onFixedChangeMock).toHaveBeenCalledTimes(0);
        expect(getByText('固钉').parentNode).not.toHaveClass('t-affix');
        expect(getByText('固钉').parentElement?.style.zIndex).toBe('');

        // offsetTop
        await mockScrollTo(30);
        await mockScrollTo(10);
        await mockTimeout(() => false, 200);
        expect(onFixedChangeMock).toHaveBeenCalledTimes(1);

        //  offsetBottom
        const isWindow = typeof window !== 'undefined' && window.innerHeight !== undefined;
        const { clientHeight } = document.documentElement;
        const { innerHeight } = window;
        await mockScrollTo((isWindow ? innerHeight : clientHeight) - 40);
        await mockScrollTo(isWindow ? innerHeight : clientHeight);
        await mockTimeout(() => false, 200);

        expect(onFixedChangeMock).toHaveBeenCalledTimes(1);

        expect(getByText('固钉').parentNode).toHaveClass('t-affix');
        expect(getByText('固钉').parentElement?.style.zIndex).toBe('2');
      });
    });
  });
});
