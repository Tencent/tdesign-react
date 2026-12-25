import React from 'react';
import { act, createEvent, fireEvent, mockElementSizes, mockResizeObserver, render, vi } from '@tdesign/internal-tests';

import { Table } from '..';

import type { PrimaryTableProps } from '../interface';
import type { PrimaryTableCol } from '../type';

const DATA = [{ id: 1, a: 'A', b: 'B', c: 'C' }];
const COLUMNS: PrimaryTableCol[] = [
  { colKey: 'a', title: 'A', width: 150 },
  { colKey: 'b', title: 'B', width: 300 },
  { colKey: 'c', title: 'C', width: 450 },
];

describe('Table column resize', () => {
  let containerWidth: number;
  let triggerResize: () => void;
  let restoreSizes: () => void;
  let restoreResizeObserver: () => void;

  const getLeafThList = (th: Element) => {
    const table = th.closest('table');
    const colCount = table.querySelectorAll('col').length;
    const thList = Array.from(table.querySelectorAll<HTMLElement>('th[data-colkey]')).filter(
      (item) => !(item.colSpan > 1),
    );
    return thList.slice(0, colCount);
  };
  const isLeaf = (th: Element) => getLeafThList(th).includes(th as HTMLElement);

  // jsdom 没有布局能力，以 col 元素的宽度模拟 table-layout: fixed 的结果
  const getColWidth = (th: Element) => {
    const col = th.closest('table').querySelectorAll('col')[getLeafThList(th).indexOf(th as HTMLElement)];
    return parseFloat(col.style.width);
  };
  const getWidth = (th: Element) => (isLeaf(th) ? getColWidth(th) : 0);
  const getLeft = (th: Element) => {
    const thList = getLeafThList(th);
    return thList.slice(0, thList.indexOf(th as HTMLElement)).reduce((total, item) => total + getColWidth(item), 0);
  };

  const fireMouse = (
    target: Element | Document,
    type: 'mouseMove' | 'mouseDown' | 'mouseUp',
    clientX: number,
    init: { button?: number; buttons?: number } = {},
  ) => {
    fireEvent(
      target,
      createEvent[type](target, {
        button: 0,
        buttons: 0,
        clientX,
        clientY: 20,
        ...init,
      }),
    );
  };

  const queryTh = (container: Element, colKey: string) =>
    container.querySelector<HTMLElement>(`.t-table__content th[data-colkey="${colKey}"]`);

  const drag = (container: Element, colKey: string, distance: number, edge: 'left' | 'right' = 'right') => {
    const th = queryTh(container, colKey);
    const { left, right } = th.getBoundingClientRect();
    const start = edge === 'right' ? right - 1 : left + 1;
    fireMouse(th, 'mouseMove', start);
    fireMouse(th, 'mouseDown', start, { buttons: 1 });
    fireMouse(document, 'mouseMove', start + distance, { buttons: 1 });
    fireMouse(document, 'mouseUp', start + distance);
  };

  const getLayout = (container: Element, selector = '.t-table__content') => {
    const table = container.querySelector<HTMLElement>(`${selector} table`);
    return {
      cols: Array.from(table.querySelectorAll('col')).map((col) => parseFloat(col.style.width)),
      table: table.style.width,
    };
  };

  const resizeContainer = (width: number) => {
    containerWidth = width;
    act(() => triggerResize());
  };

  const renderTable = (props: Partial<PrimaryTableProps> = {}) => {
    const getElement = (extra: Partial<PrimaryTableProps> = {}) => (
      <Table rowKey="id" data={DATA} columns={COLUMNS} resizable={{ mode: 'independent' }} {...props} {...extra} />
    );
    const result = render(getElement());
    return {
      ...result,
      update: (extra: Partial<PrimaryTableProps>) => result.rerender(getElement(extra)),
    };
  };

  beforeEach(() => {
    vi.useFakeTimers();
    containerWidth = 900;
    restoreSizes = mockElementSizes([
      {
        selector: '.t-table__content',
        width: () => containerWidth,
        height: 200,
        scrollWidth: (element: HTMLElement) =>
          Math.max(
            containerWidth,
            Array.from(element.querySelectorAll('col')).reduce((total, col) => total + parseFloat(col.style.width), 0),
          ),
      },
      { selector: '.t-table', width: () => containerWidth, height: 200 },
      {
        selector: 'table',
        width: (element: HTMLElement) => parseFloat(element.style.width) || containerWidth,
        height: 80,
      },
      { selector: 'th', width: getWidth, left: getLeft, height: 40 },
    ]);
    restoreResizeObserver = mockResizeObserver(
      {},
      {
        observe: (element: HTMLElement, callback: () => void) => {
          if (element.classList.contains('t-table__content')) triggerResize = callback;
        },
      },
    );
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    restoreSizes();
    restoreResizeObserver();
  });

  describe('props', () => {
    it.each([
      { name: 'boolean', resizable: true },
      { name: 'object', resizable: {} },
      {
        name: 'object.mode.adjacent',
        resizable: { mode: 'adjacent' as const },
      },
    ])('resizable[$name] resizes adjacent column together', ({ resizable }) => {
      const onColumnResizeChange = vi.fn();
      const { container } = renderTable({ resizable, onColumnResizeChange });
      drag(container, 'a', -40);
      expect(onColumnResizeChange).toHaveBeenCalledWith({
        columnsWidth: { a: 110, b: 340, c: 450 },
      });
      expect(getLayout(container)).toEqual({
        cols: [110, 340, 450],
        table: '',
      });
    });

    it('resizable[object.mode.independent] keeps native layout before resizing', () => {
      const { container } = renderTable();
      expect(getLayout(container)).toEqual({
        cols: [150, 300, 450],
        table: '',
      });
      resizeContainer(1200);
      expect(getLayout(container)).toEqual({
        cols: [150, 300, 450],
        table: '',
      });
    });

    it('columns.resizable[false] and resizable[object.mode.independent]', () => {
      const onColumnResizeChange = vi.fn();
      const { container } = renderTable({
        columns: [COLUMNS[0], { ...COLUMNS[1], resizable: false }, COLUMNS[2]],
        onColumnResizeChange,
      });
      // b 的右边框和 c 的左边框是同一条分割线，均属于 b
      drag(container, 'b', 20);
      drag(container, 'c', 20, 'left');
      expect(queryTh(container, 'c')).not.toHaveStyle({ cursor: 'col-resize' });
      expect(onColumnResizeChange).not.toHaveBeenCalled();
      drag(container, 'b', 20, 'left');
      expect(getLayout(container)).toEqual({
        cols: [170, 300, 450],
        table: '920px',
      });
    });

    it('columns.minWidth/resize/width limit dragging range', () => {
      const { container } = renderTable({
        columns: [
          { colKey: 'a', title: 'A', width: 50 },
          { colKey: 'b', title: 'B', width: '300px', minWidth: 120 },
          {
            colKey: 'c',
            title: 'C',
            width: 450,
            resize: { minWidth: 200, maxWidth: 500 },
          },
          { colKey: 'd', title: 'D', width: 899 },
        ],
      });
      drag(container, 'a', -30);
      drag(container, 'b', -300);
      drag(container, 'c', -400);
      // 已经超过默认最大宽度 600 的列，不会跳变，也不能继续拉宽
      drag(container, 'd', 10);
      expect(getLayout(container)).toEqual({
        cols: [50, 120, 200, 899],
        table: '1269px',
      });
      drag(container, 'c', 400);
      drag(container, 'd', -399);
      expect(getLayout(container).cols).toEqual([50, 120, 500, 500]);
      // 小于默认最大宽度后，重新受其限制
      drag(container, 'd', 300);
      expect(getLayout(container).cols).toEqual([50, 120, 500, 600]);
    });
  });

  describe('events', () => {
    it('onColumnResizeChange only triggers when width changed by dragging', () => {
      const onColumnResizeChange = vi.fn();
      const { container } = renderTable({ onColumnResizeChange });
      drag(container, 'a', 0);
      expect(onColumnResizeChange).not.toHaveBeenCalled();
      expect(getLayout(container).table).toBe('');

      drag(container, 'a', -40);
      expect(onColumnResizeChange).toHaveBeenCalledTimes(1);
      expect(onColumnResizeChange).toHaveBeenCalledWith({
        columnsWidth: { a: 110, b: 300, c: 450 },
      });

      resizeContainer(1800);
      expect(onColumnResizeChange).toHaveBeenCalledTimes(1);
    });

    it('onColumnResizeChange does not trigger when unmounted during dragging', () => {
      const onColumnResizeChange = vi.fn();
      const { container, unmount } = renderTable({ onColumnResizeChange });
      const th = queryTh(container, 'a');
      fireMouse(th, 'mouseDown', 149, { buttons: 1 });
      fireMouse(document, 'mouseMove', 109, { buttons: 1 });
      unmount();
      fireMouse(document, 'mouseUp', 109);
      expect(onColumnResizeChange).not.toHaveBeenCalled();
    });

    it('onColumnResizeChange uses the latest columns when columns change during dragging', () => {
      const onColumnResizeChange = vi.fn();
      const { container, update } = renderTable({ onColumnResizeChange });
      const dragWithColumns = (colKey: string, distance: number, columns: PrimaryTableCol[]) => {
        const th = queryTh(container, colKey);
        const start = th.getBoundingClientRect().right - 1;
        fireMouse(th, 'mouseDown', start, { buttons: 1 });
        fireMouse(document, 'mouseMove', start + distance, { buttons: 1 });
        update({ columns });
        fireMouse(document, 'mouseUp', start + distance);
      };

      // 新增的列包含在结果中，之后可以正常调整
      dragWithColumns('a', -40, [...COLUMNS, { colKey: 'd', title: 'D', width: 200 }]);
      expect(onColumnResizeChange).toHaveBeenLastCalledWith({
        columnsWidth: { a: 110, b: 300, c: 450, d: 200 },
      });
      drag(container, 'd', -50);
      expect(onColumnResizeChange).toHaveBeenLastCalledWith({
        columnsWidth: { a: 110, b: 300, c: 450, d: 150 },
      });

      // 正在调整的列被移除时忽略本次操作，之后可以正常调整
      onColumnResizeChange.mockClear();
      dragWithColumns('a', -20, [
        { colKey: 'e', title: 'E', width: 200 },
        { colKey: 'f', title: 'F', width: 700 },
      ]);
      expect(onColumnResizeChange).not.toHaveBeenCalled();
      drag(container, 'e', -50);
      expect(onColumnResizeChange).toHaveBeenLastCalledWith({
        columnsWidth: { e: 150, f: 700 },
      });
    });
  });

  describe('scenarios', () => {
    describe('resizable[object.mode.independent]', () => {
      it.each([
        { colKey: 'a', distance: -40, cols: [110, 300, 450], table: '860px' },
        { colKey: 'a', distance: 40, cols: [190, 300, 450], table: '940px' },
        { colKey: 'b', distance: -100, cols: [150, 200, 450], table: '800px' },
        { colKey: 'b', distance: 100, cols: [150, 400, 450], table: '1000px' },
        { colKey: 'c', distance: -60, cols: [150, 300, 390], table: '840px' },
        { colKey: 'c', distance: 60, cols: [150, 300, 510], table: '960px' },
      ])('only changes column $colKey when dragging $distance', ({ colKey, distance, cols, table }) => {
        const { container } = renderTable();
        drag(container, colKey, distance);
        expect(getLayout(container)).toEqual({ cols, table });
      });

      it('left edge belongs to previous column, except the first column', () => {
        const { container } = renderTable();
        drag(container, 'c', -50, 'left');
        expect(getLayout(container)).toEqual({
          cols: [150, 250, 450],
          table: '850px',
        });
        drag(container, 'a', 50, 'left');
        expect(getLayout(container)).toEqual({
          cols: [150, 250, 450],
          table: '850px',
        });
      });

      it('context menu on the border does not affect the next click', () => {
        const onColumnResizeChange = vi.fn();
        const { container } = renderTable({ onColumnResizeChange });
        const th = queryTh(container, 'a');
        fireMouse(th, 'mouseDown', 149, { button: 2, buttons: 2 });
        fireMouse(th, 'mouseDown', 75, { buttons: 1 });
        fireMouse(document, 'mouseMove', 100, { buttons: 1 });
        fireMouse(document, 'mouseUp', 100);
        expect(onColumnResizeChange).not.toHaveBeenCalled();
      });

      it('scales columns by container width and restores after shrinking', () => {
        const { container } = renderTable();
        drag(container, 'c', -150);
        expect(getLayout(container)).toEqual({
          cols: [150, 300, 300],
          table: '750px',
        });

        resizeContainer(1350);
        expect(getLayout(container)).toEqual({
          cols: [225, 450, 450],
          table: '1125px',
        });

        // a 列受最小宽度 80 限制
        resizeContainer(300);
        expect(getLayout(container)).toEqual({
          cols: [80, 100, 100],
          table: '280px',
        });

        // 隐藏时保持不变
        resizeContainer(0);
        expect(getLayout(container)).toEqual({
          cols: [80, 100, 100],
          table: '280px',
        });

        resizeContainer(900);
        expect(getLayout(container)).toEqual({
          cols: [150, 300, 300],
          table: '750px',
        });
      });

      it('converts mouse distance and column width inside scaled container', () => {
        const getRect = Element.prototype.getBoundingClientRect;
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
          const { left, top, width, height } = getRect.call(this);
          return new DOMRect(left / 2, top / 2, width / 2, height / 2);
        });
        const { container } = renderTable();
        drag(container, 'a', -20);
        expect(getLayout(container)).toEqual({
          cols: [110, 300, 450],
          table: '860px',
        });
        drag(container, 'b', 30);
        expect(getLayout(container)).toEqual({
          cols: [110, 360, 450],
          table: '920px',
        });
        // 最小宽度按缩放前的尺寸计算
        drag(container, 'a', -100);
        expect(getLayout(container).cols).toEqual([80, 360, 450]);
      });

      it('uses latest width as base after resizing again', () => {
        const { container } = renderTable();
        drag(container, 'c', -150);
        resizeContainer(1800);
        drag(container, 'a', -100);
        expect(getLayout(container)).toEqual({
          cols: [200, 600, 600],
          table: '1400px',
        });
        resizeContainer(900);
        expect(getLayout(container)).toEqual({
          cols: [100, 300, 300],
          table: '700px',
        });
      });

      it('keeps width when data or columns changed', () => {
        const { container, update } = renderTable();
        drag(container, 'b', -100);
        update({ data: [{ id: 2, a: 'A2', b: 'B2', c: 'C2' }] });
        expect(getLayout(container)).toEqual({
          cols: [150, 200, 450],
          table: '800px',
        });

        update({ columns: [COLUMNS[0], COLUMNS[2]] });
        expect(getLayout(container)).toEqual({
          cols: [150, 450],
          table: '600px',
        });

        // 隐藏期间基准变化，重新显示后恢复原有宽度；新增列使用声明的宽度
        drag(container, 'a', 50);
        update({
          columns: [...COLUMNS, { colKey: 'd', title: 'D', width: 120 }, { colKey: 'e', title: 'E' }],
        });
        expect(getLayout(container)).toEqual({
          cols: [200, 200, 450, 120, 100],
          table: '1070px',
        });
      });

      it('restores native layout when all columns are replaced', () => {
        const { container, update } = renderTable({ headerAffixedTop: true });
        drag(container, 'a', -40);
        update({ columns: [] });
        update({ columns: COLUMNS });
        expect(getLayout(container)).toEqual({
          cols: [110, 300, 450],
          table: '860px',
        });

        update({
          columns: [
            { colKey: 'd', title: 'D', width: 200 },
            { colKey: 'e', title: 'E' },
          ],
        });
        expect(getLayout(container)).toEqual({ cols: [200, NaN], table: '' });
        expect(getLayout(container, '.t-table__affixed-header-elm')).toEqual({
          cols: [200, NaN],
          table: '900px',
        });

        // 不再保留之前调整的结果，可以重新调整
        update({ columns: COLUMNS });
        expect(getLayout(container)).toEqual({
          cols: [150, 300, 450],
          table: '',
        });
        drag(container, 'b', -100);
        expect(getLayout(container)).toEqual({
          cols: [150, 200, 450],
          table: '800px',
        });
      });

      it.each([
        { name: 'false', resizable: false },
        { name: 'true', resizable: true },
        { name: 'object', resizable: {} },
      ])('restores native layout after switching to resizable[$name]', ({ resizable }) => {
        const { container, update } = renderTable({ headerAffixedTop: true });
        drag(container, 'b', -100);
        update({ resizable });
        expect(getLayout(container)).toEqual({
          cols: [150, 300, 450],
          table: '',
        });
        expect(getLayout(container, '.t-table__affixed-header-elm')).toEqual({
          cols: [150, 300, 450],
          table: '900px',
        });
      });

      it('resizes leaf column across group headers', () => {
        const onColumnResizeChange = vi.fn();
        const { container } = renderTable({
          bordered: true,
          onColumnResizeChange,
          columns: [
            { colKey: 'g1', title: 'G1', children: [COLUMNS[0], COLUMNS[1]] },
            {
              colKey: 'g2',
              title: 'G2',
              children: [COLUMNS[2], { colKey: 'd', title: 'D', width: 100 }],
            },
          ],
        });
        // c 是分组 g2 的第一列，其左边框属于分组 g1 的 b
        drag(container, 'c', -100, 'left');
        expect(getLayout(container)).toEqual({
          cols: [150, 200, 450, 100],
          table: '900px',
        });
        expect(onColumnResizeChange).toHaveBeenCalledWith({
          columnsWidth: { g1: 350, a: 150, b: 200, g2: 550, c: 450, d: 100 },
        });
      });

      it('resizes column with merged header when col element has no bounding rect in Safari', () => {
        const { container } = renderTable({
          columns: [{ ...COLUMNS[0], colspan: 2 }, COLUMNS[1], COLUMNS[2]],
        });
        container.querySelectorAll('.t-table__content col').forEach((col: HTMLElement) => {
          expect(col.getBoundingClientRect().width).toBe(0);
          Object.defineProperty(col, 'offsetWidth', {
            value: parseFloat(col.style.width),
          });
        });
        const mockRect = (colKey: string, left: number, right: number) => {
          queryTh(container, colKey).getBoundingClientRect = () =>
            ({
              left,
              right,
              width: right - left,
              top: 0,
              bottom: 40,
              height: 40,
            }) as DOMRect;
        };
        mockRect('a', 0, 450);
        mockRect('c', 450, 900);
        drag(container, 'c', -50);
        expect(getLayout(container)).toEqual({
          cols: [150, 300, 400],
          table: '850px',
        });
        // 合并表头的右边框，属于其包含的最后一列
        drag(container, 'a', 30);
        expect(getLayout(container)).toEqual({
          cols: [150, 330, 400],
          table: '880px',
        });
      });

      it('right fixed column resizes from left edge when it is active', () => {
        containerWidth = 600;
        const { container } = renderTable({
          columns: [COLUMNS[0], COLUMNS[1], { ...COLUMNS[2], fixed: 'right' }],
        });
        drag(container, 'c', 50, 'left');
        expect(getLayout(container)).toEqual({
          cols: [150, 300, 400],
          table: '850px',
        });
      });

      it('affixed header stays in sync', () => {
        const { container } = renderTable({ headerAffixedTop: true });
        drag(container, 'a', -40);
        const layout = { cols: [110, 300, 450], table: '860px' };
        expect(getLayout(container)).toEqual(layout);
        expect(getLayout(container, '.t-table__affixed-header-elm')).toEqual(layout);
        resizeContainer(1800);
        expect(getLayout(container, '.t-table__affixed-header-elm')).toEqual({
          cols: [220, 600, 900],
          table: '1720px',
        });
      });
    });
  });
});
