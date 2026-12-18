import React from 'react';
import { fireEvent, render, vi } from '@tdesign/internal-tests';

import Split from '../Split';

const { SplitPanel } = Split;

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const getPanelSizes = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('.t-split__panel')).map((panel) => {
    const style = panel.getAttribute('style') || '';
    const match = style.match(/([\d.]+)px/);
    return match ? Number.parseFloat(match[1]) : 0;
  });

describe('SplitPanel', () => {
  describe('props', () => {
    it(':defaultSize[string/number]', () => {
      const { container } = render(
        <Split>
          <SplitPanel defaultSize={100}>First</SplitPanel>
          <SplitPanel defaultSize="50%">Second</SplitPanel>
          <SplitPanel>Third</SplitPanel>
        </Split>,
      );
      const styles = Array.from(container.querySelectorAll<HTMLElement>('.t-split__panel')).map(
        (panel) => panel.getAttribute('style') || '',
      );

      expect(styles[0]).toContain('100px');
      expect(styles[1]).toContain('300px');
      expect(styles[2]).toContain('200px');
    });

    it(':min[string/number] + :max[string/number]', () => {
      const { container } = render(
        <Split>
          <SplitPanel min="40%" max={300}>
            First
          </SplitPanel>
          <SplitPanel>Second</SplitPanel>
        </Split>,
      );
      const separator = container.querySelector('.t-split__bar-inner') as HTMLElement;

      fireEvent.mouseDown(separator, { clientX: 300 });
      fireEvent.mouseMove(document, { clientX: 100 });
      fireEvent.mouseUp(document);
      expect(getPanelSizes(container)[0]).toBeCloseTo(240, 3);

      fireEvent.mouseDown(separator, { clientX: 240 });
      fireEvent.mouseMove(document, { clientX: 400 });
      fireEvent.mouseUp(document);
      expect(getPanelSizes(container)[0]).toBeCloseTo(300, 3);
    });

    it(':defaultSize[number] keeps every specified size and shares the rest', () => {
      const { container } = render(
        <Split>
          <SplitPanel defaultSize={100}>First</SplitPanel>
          <SplitPanel defaultSize={100}>Second</SplitPanel>
          <SplitPanel defaultSize={100}>Third</SplitPanel>
        </Split>,
      );

      expect(getPanelSizes(container)).toEqual([200, 200, 200]);
    });

    it(':defaultSize[number] shrinks specified sizes proportionally when they overflow', () => {
      const { container } = render(
        <Split>
          <SplitPanel defaultSize={400}>First</SplitPanel>
          <SplitPanel defaultSize={300}>Second</SplitPanel>
        </Split>,
      );
      const sizes = getPanelSizes(container);

      expect(sizes[0] + sizes[1]).toBeCloseTo(600, 3);
      expect(sizes[0]).toBeCloseTo(600 * (400 / 700), 3);
      expect(sizes[1]).toBeCloseTo(600 * (300 / 700), 3);
    });

    it(':resizable[boolean]', () => {
      const onResizeStart = vi.fn();
      const { container } = render(
        <Split onResizeStart={onResizeStart}>
          <SplitPanel resizable={false}>First</SplitPanel>
          <SplitPanel>Second</SplitPanel>
        </Split>,
      );
      const separator = container.querySelector('.t-split__bar-inner') as HTMLElement;

      expect(separator.getAttribute('tabindex')).toBe('-1');
      fireEvent.mouseDown(separator, { clientX: 300 });
      expect(onResizeStart).not.toHaveBeenCalled();
    });
  });

  describe('slots', () => {
    it('renders the children', () => {
      const { container } = render(
        <SplitPanel>
          <span className="panel-content">Content</span>
        </SplitPanel>,
      );

      expect(container.querySelector('.panel-content')?.textContent).toBe('Content');
    });
  });
});
