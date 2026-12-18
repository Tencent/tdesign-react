import React, { createRef } from 'react';
import { act, fireEvent, render, vi } from '@tdesign/internal-tests';

import Split from '../Split';

import type { SplitProps } from '../Split';
import type { SplitInstanceFunctions } from '../type';

const { SplitPanel } = Split;

let mockContainerWidth = 600;
let mockContainerHeight = 400;

beforeEach(() => {
  mockContainerWidth = 600;
  mockContainerHeight = 400;
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => mockContainerWidth);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => mockContainerHeight);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const getPanelSizes = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('.t-split__panel')).map((panel) => {
    const style = panel.getAttribute('style') || '';
    const match = style.match(/([\d.]+)px/);
    return match ? Number.parseFloat(match[1]) : 0;
  });

const mountSplit = (props: SplitProps = {}) =>
  render(
    <Split {...props}>
      <SplitPanel>First</SplitPanel>
      <SplitPanel>Second</SplitPanel>
    </Split>,
  );

const dispatchDocumentMouseEvent = (type: string, options: MouseEventInit = {}) => {
  act(() => {
    document.dispatchEvent(new MouseEvent(type, options));
  });
};

describe('Split', () => {
  describe('props', () => {
    it(':direction[string]', () => {
      const { container } = mountSplit({ direction: 'vertical' });

      expect(container.firstElementChild).toHaveClass('t-split--vertical');
      expect(getPanelSizes(container)).toEqual([200, 200]);
      expect(container.querySelector('[role="separator"]')?.getAttribute('aria-orientation')).toBe('horizontal');
    });

    it(':splitSize[number] only sizes the inner bar and never takes panel space', () => {
      const { container } = mountSplit({ splitSize: 20 });

      expect(container.querySelector('.t-split__bar')?.getAttribute('style') || '').not.toContain('width');
      expect(container.querySelector('.t-split__bar-inner')?.getAttribute('style') || '').toContain('width: 20px');
      expect(getPanelSizes(container)).toEqual([300, 300]);
    });

    it(':splitSize[number] defaults to 6px', () => {
      const { container } = mountSplit();

      expect(container.querySelector('.t-split__bar-inner')?.getAttribute('style') || '').toContain('width: 6px');
      expect(getPanelSizes(container)).toEqual([300, 300]);
    });

    it(':splitClassName[string] + :splitStyle[object]', () => {
      const { container } = mountSplit({
        splitClassName: 'custom-split',
        splitStyle: { backgroundColor: 'red' },
      });
      const bar = container.querySelector('.t-split__bar-inner') as HTMLElement;

      expect(bar).toHaveClass('custom-split');
      expect(bar.getAttribute('style')).toContain('background-color: red');
    });

    it(':draggerIcon[string/function]', () => {
      const { container, unmount } = mountSplit({ draggerIcon: 'drag' });
      expect(container.querySelector('.t-split__dragger')?.textContent).toBe('drag');
      unmount();

      const { container: functionContainer } = mountSplit({
        draggerIcon: () => <span className="custom-dragger">D</span>,
      });
      expect(functionContainer.querySelector('.custom-dragger')?.textContent).toBe('D');
    });

    it(':panelSize[object]', () => {
      const { container } = mountSplit({ panelSize: { min: 250, max: 350 } });
      const separator = container.querySelector('.t-split__bar-inner') as HTMLElement;

      fireEvent.mouseDown(separator, { clientX: 300 });
      dispatchDocumentMouseEvent('mousemove', { clientX: 500 });
      dispatchDocumentMouseEvent('mouseup');

      expect(getPanelSizes(container)).toEqual([350, 250]);
    });

    it(':gap[number]', () => {
      const { container } = mountSplit({ gap: 20 });
      const bar = container.querySelector('.t-split__bar') as HTMLElement;

      expect(bar.getAttribute('style') || '').toContain('width: 20px');
      expect(getPanelSizes(container)).toEqual([290, 290]);
    });

    it(':lazy[boolean]', () => {
      const { container } = mountSplit({ lazy: true });
      const separator = container.querySelector('.t-split__bar-inner') as HTMLElement;

      fireEvent.mouseDown(separator, { clientX: 300 });
      dispatchDocumentMouseEvent('mousemove', { clientX: 350 });
      expect(getPanelSizes(container)).toEqual([300, 300]);
      expect(container.querySelector('.t-split__bar')?.getAttribute('style') || '').toContain('translateX(50px)');

      dispatchDocumentMouseEvent('mouseup');
      expect(getPanelSizes(container)).toEqual([350, 250]);
    });
  });

  describe('events', () => {
    it('emits resize lifecycle callbacks with pixel sizes', () => {
      const onResizeStart = vi.fn();
      const onResize = vi.fn();
      const onResizeEnd = vi.fn();
      const { container } = mountSplit({
        onResizeStart,
        onResize,
        onResizeEnd,
      });
      const separator = container.querySelector('.t-split__bar-inner') as HTMLElement;

      fireEvent.mouseDown(separator, { clientX: 300 });
      dispatchDocumentMouseEvent('mousemove', { clientX: 340 });
      dispatchDocumentMouseEvent('mouseup');

      expect(onResizeStart).toHaveBeenCalledWith([300, 300]);
      expect(onResize).toHaveBeenCalledWith([340, 260]);
      expect(onResizeEnd).toHaveBeenCalledWith([340, 260]);
    });
  });

  describe('slots', () => {
    it('renders draggerIcon node', () => {
      const { container } = render(
        <Split draggerIcon={<span className="slot-dragger">Slot</span>}>
          <SplitPanel>First</SplitPanel>
          <SplitPanel>Second</SplitPanel>
        </Split>,
      );

      expect(container.querySelector('.slot-dragger')?.textContent).toBe('Slot');
    });
  });

  describe('instanceFunctions', () => {
    it('supports getSizes, setSizes and reset', () => {
      const ref = createRef<SplitInstanceFunctions>();
      const customStyle = { width: 500 };
      const { container } = render(
        <Split ref={ref} className="custom-split" style={customStyle}>
          <SplitPanel>First</SplitPanel>
          <SplitPanel>Second</SplitPanel>
        </Split>,
      );

      expect(ref.current?.className).toBe('t-split t-split--horizontal custom-split');
      expect(ref.current?.style).toBe(customStyle);
      expect(ref.current?.getSizes?.()).toEqual([300, 300]);
      act(() => {
        ref.current?.setSizes?.(['25%', 'auto']);
      });
      expect(ref.current?.getSizes?.()).toEqual([150, 450]);
      expect(getPanelSizes(container)).toEqual([150, 450]);

      act(() => {
        ref.current?.reset?.();
      });
      expect(ref.current?.getSizes?.()).toEqual([300, 300]);
    });
  });

  describe('scenarios', () => {
    describe('container resize during dragging', () => {
      let notifyResize: () => void;

      beforeEach(() => {
        vi.stubGlobal(
          'ResizeObserver',
          class {
            constructor(callback: () => void) {
              notifyResize = callback;
            }

            observe() {}

            unobserve() {}

            disconnect() {}
          },
        );
      });

      afterEach(() => {
        vi.unstubAllGlobals();
      });

      const scenarios = [false, true].flatMap((lazy) =>
        (['horizontal', 'vertical'] as const).flatMap((direction) =>
          [300, 1200].flatMap((total) => [0, 20].map((movement) => ({ lazy, direction, total, movement }))),
        ),
      );

      it.each(scenarios)(
        'preserves resized panels with lazy=$lazy, direction=$direction, total=$total, movement=$movement',
        ({ lazy, direction, total, movement }) => {
          const dimension = direction === 'vertical' ? 'clientHeight' : 'clientWidth';
          const coordinate = direction === 'vertical' ? 'clientY' : 'clientX';
          const transform = direction === 'vertical' ? 'translateY' : 'translateX';
          const setContainerSize = (size: number) => {
            if (dimension === 'clientHeight') mockContainerHeight = size;
            else mockContainerWidth = size;
          };
          setContainerSize(600);
          const onResizeEnd = vi.fn();
          const { container, unmount } = mountSplit({
            lazy,
            direction,
            onResizeEnd,
          });
          try {
            const separator = container.querySelector('.t-split__bar-inner') as HTMLElement;
            fireEvent.mouseDown(separator, { [coordinate]: 300 });
            dispatchDocumentMouseEvent('mousemove', { [coordinate]: 350 });

            setContainerSize(total);
            act(() => {
              notifyResize();
            });
            const ratio = total / 600;
            expect(getPanelSizes(container)).toEqual(lazy ? [total / 2, total / 2] : [350 * ratio, 250 * ratio]);
            if (lazy) {
              expect(container.querySelector('.t-split__bar')?.getAttribute('style') || '').toContain(
                `${transform}(${50 * ratio}px)`,
              );
            }

            if (movement) {
              // An unchanged pointer must preserve the scaled preview before further movement.
              dispatchDocumentMouseEvent('mousemove', { [coordinate]: 350 });
              if (lazy) {
                expect(container.querySelector('.t-split__bar')?.getAttribute('style') || '').toContain(
                  `${transform}(${50 * ratio}px)`,
                );
              } else {
                expect(getPanelSizes(container)).toEqual([350 * ratio, 250 * ratio]);
              }
              dispatchDocumentMouseEvent('mousemove', {
                [coordinate]: 350 + movement,
              });
              if (lazy) expect(getPanelSizes(container)).toEqual([total / 2, total / 2]);
            }
            dispatchDocumentMouseEvent('mouseup');

            const expected = [350 * ratio + movement, 250 * ratio - movement];
            expect(getPanelSizes(container)).toEqual(expected);
            expect(onResizeEnd).toHaveBeenCalledExactlyOnceWith(expected);
          } finally {
            unmount();
          }
        },
      );
    });

    describe('keyboard interaction', () => {
      it('resizes horizontal panels with arrow keys', () => {
        const onResize = vi.fn();
        const { container } = mountSplit({ onResize });
        const separator = container.querySelector('.t-split__bar-inner') as HTMLElement;

        fireEvent.keyDown(separator, { key: 'ArrowRight' });

        expect(getPanelSizes(container)).toEqual([310, 290]);
        expect(onResize).toHaveBeenCalledWith([310, 290]);
      });

      it('resizes vertical panels with arrow keys', () => {
        const { container } = mountSplit({ direction: 'vertical' });
        const separator = container.querySelector('.t-split__bar-inner') as HTMLElement;

        fireEvent.keyDown(separator, { key: 'ArrowUp' });

        expect(getPanelSizes(container)).toEqual([190, 210]);
      });
    });
  });
});
