/**
 * important info: only resize happened, th width calculating allowed
 * 验证场景：多级表头调整叶子结点列宽、吸顶表头调整列宽、列数量发生变化、表格未超出、表格已超出
 * - 固定列，调整列宽，需要更新固定位置；右侧固定列，调整列宽，需特殊处理
 * - 当表格内容没有超出时，即没有出现横向滚动条时，此时认为表格有足够的列宽呈现内容，修改宽度为相邻宽度调整
 * - 当表格内容超出，出现横向滚动条时，会自动调整当前列宽和表格总列宽，不影响相邻列宽
 * - 独立调整模式（resizable.mode = 'independent'），始终只调整当前列宽和表格总列宽
 */
import { useEffect, useRef, useState } from 'react';
import { isNumber } from 'lodash-es';

import { off, on } from '../../_util/listener';
import useLatest from '../../hooks/useLatest';
import {
  DEFAULT_MAX_WIDTH,
  DEFAULT_MIN_WIDTH,
  getColumnResizeRange,
  withGroupColumnsWidth,
} from '../utils/columnWidth';

import type { CSSProperties, MouseEvent as ReactMouseEvent, MutableRefObject } from 'react';
import type { BaseTableCol, TableRowData, TdBaseTableProps } from '../type';
import type useIndependentResize from './useIndependentResize';

// 当离右边框的距离不超过 8 时，显示拖拽图标
const distance = 8;
// 鼠标右键 event.button = 2
const CONTEXTMENU = 2;

let originalSelectStart: (this: GlobalEventHandlers, ev: Event) => any;
let originalDragStart: (this: GlobalEventHandlers, ev: Event) => any;

export default function useColumnResize(params: {
  columns: BaseTableCol<TableRowData>[];
  independentResize: ReturnType<typeof useIndependentResize>;
  isWidthOverflow: boolean;
  tableContentRef: MutableRefObject<HTMLDivElement>;
  showColumnShadow: {
    left: boolean;
    right: boolean;
  };
  getThWidthList: (type?: 'default' | 'calculate') => {
    [colKeys: string]: number;
  };
  updateThWidthList: (data: { [colKeys: string]: number }) => void;
  setTableElmWidth: (width: number) => void;
  updateTableAfterColumnResize: () => void;
  onColumnResizeChange: TdBaseTableProps['onColumnResizeChange'];
}) {
  const {
    columns,
    independentResize,
    isWidthOverflow,
    tableContentRef,
    showColumnShadow,
    getThWidthList,
    updateThWidthList,
    setTableElmWidth,
    updateTableAfterColumnResize,
    onColumnResizeChange,
  } = params;

  // 拖拽过程中列可能变化，结束时需按最新的列计算
  const latestRef = useLatest({ columns, independentResize });
  const resizeLineRef = useRef<HTMLDivElement>(null);
  const effectColMap = useRef<{ [colKey: string]: any }>({});
  const [leafColumns, setLeafColumns] = useState([]);

  useEffect(() => {
    const hasDocument = typeof document !== 'undefined';
    originalSelectStart = hasDocument ? document.onselectstart : null;
    originalDragStart = hasDocument ? document.ondragstart : null;
  }, []);

  const getSiblingResizableCol = (nodes: BaseTableCol<TableRowData>[], index: number, type: 'prev' | 'next') => {
    let i = index;
    while (nodes[i] && nodes[i].resizable === false) {
      if (type === 'next') {
        i += 1;
      } else {
        i -= 1;
      }
    }
    return nodes[i];
  };

  // 递归查找列宽度变化后，受影响的相关列
  const setEffectColMap = (nodes: BaseTableCol<TableRowData>[], parent: BaseTableCol<TableRowData> | null) => {
    if (!nodes) return;
    setLeafColumns(nodes);
    nodes.forEach((n, index) => {
      const prevNode = getSiblingResizableCol(nodes, index - 1, 'prev');
      const nextNode = getSiblingResizableCol(nodes, index + 1, 'next');
      const parentPrevCol = parent ? effectColMap.current[parent.colKey].prev : nextNode;
      const parentNextCol = parent ? effectColMap.current[parent.colKey].next : prevNode;
      const prev = index === 0 ? parentPrevCol : prevNode;
      const next = index === nodes.length - 1 ? parentNextCol : nextNode;
      effectColMap.current[n.colKey] = {
        prev,
        next,
        current: {
          prevSibling: getSiblingResizableCol(nodes, index - 1, 'prev'),
          nextSibling: getSiblingResizableCol(nodes, index + 1, 'next'),
        },
      };
      setEffectColMap(n.children, n);
    });
  };

  const resizeLineParams = {
    isDragging: false,
    draggingCol: null as HTMLElement,
    draggingStart: 0,
    // 列宽调整类型：影响右侧列宽度、影响左侧列宽度、或者仅影响自身
    effectCol: 'next' as 'next' | 'prev',
    resizeLineStyle: {} as CSSProperties,
  };

  const [resizeLineStyle, setResizeLineStyle] = useState<CSSProperties>({
    display: 'none',
    left: '10px',
    height: '10px',
    bottom: '0',
  });

  // 当前列是否配置右侧固定并且处于固定激活状态
  const isColRightFixActive = (col: BaseTableCol<TableRowData>) => col.fixed === 'right' && showColumnShadow.right;

  /**
   * 独立调整模式：根据鼠标位置，获取分割线所属的列。
   * 分割线属于其左侧的列；激活状态的右侧固定列，左边框属于固定列自身
   */
  const getIndependentResizeTarget = (
    e: ReactMouseEvent<HTMLTableHeaderCellElement, MouseEvent>,
    col: BaseTableCol<TableRowData>,
  ) => {
    const th = (e.target as HTMLElement)?.closest?.('th');
    const index = leafColumns.findIndex((t) => t.colKey === col.colKey);
    if (!th || index === -1) return null;
    const { left, right } = th.getBoundingClientRect();
    // 单行合并表头包含多列，右边框属于最后一列
    const lastIndex = Math.min(index + Math.max(col.colspan || 1, 1) - 1, leafColumns.length - 1);

    let targetCol: BaseTableCol<TableRowData>;
    let edge: 'left' | 'right' = 'right';
    let linePosition = right;
    if (right - e.clientX <= distance) {
      const nextCol = leafColumns[lastIndex + 1];
      if (!isColRightFixActive(leafColumns[lastIndex])) {
        targetCol = leafColumns[lastIndex];
      } else if (nextCol) {
        targetCol = nextCol;
        edge = 'left';
      }
    } else if (e.clientX - left <= distance) {
      linePosition = left;
      if (isColRightFixActive(col)) {
        targetCol = col;
        edge = 'left';
      } else {
        targetCol = leafColumns[index - 1];
      }
    }
    if (!targetCol || targetCol.resizable === false) return null;
    return { th, col: targetCol, edge, linePosition };
  };

  // 表格列宽拖拽事件
  // 只在表头显示拖拽图标
  const onColumnMouseover = (
    e: ReactMouseEvent<HTMLTableHeaderCellElement, MouseEvent>,
    col: BaseTableCol<TableRowData>,
  ) => {
    // 当前列是否可以拖拽宽度，因为外层有判断props.resizable，所以这里只需要确定col.resizable
    const colResizable = col.resizable ?? true;
    // calculate mouse cursor before drag start
    if (!resizeLineRef.current || resizeLineParams.isDragging || !e.target) return;
    const target = (e.target as HTMLElement).closest('th');
    if (!target) return;
    if (independentResize.isIndependent) {
      if (leafColumns.some((t) => t.colKey === col.colKey)) {
        target.style.cursor = getIndependentResizeTarget(e, col) ? 'col-resize' : '';
      }
      return;
    }
    // 判断是否为叶子阶段，仅叶子结点允许拖拽
    const colKey = target.getAttribute('data-colkey');
    if (!leafColumns.find((t) => t.colKey === colKey)) {
      resizeLineParams.draggingCol = null;
      resizeLineParams.effectCol = null;
      return;
    }
    const targetBoundRect = target.getBoundingClientRect();
    const thRightCursor = targetBoundRect.right - e.clientX <= distance;
    const thLeftCursor = e.clientX - targetBoundRect.left <= distance;
    const isFixedToRight = isColRightFixActive(col);

    // 在单元格分割线的右侧
    if (thRightCursor || isFixedToRight) {
      if (colResizable) {
        target.style.cursor = thRightCursor || (isFixedToRight && thLeftCursor) ? 'col-resize' : '';
        const isCurrent = (thRightCursor && !isFixedToRight) || (isFixedToRight && thLeftCursor);
        resizeLineParams.draggingCol = isCurrent ? target : (target.nextElementSibling as HTMLElement);
        resizeLineParams.effectCol = 'next';
        return;
      }
    } // 在单元格分割线的左侧操作
    else if (thLeftCursor) {
      const prevEl = target.previousElementSibling;
      if (prevEl && colResizable) {
        target.style.cursor = 'col-resize';
        resizeLineParams.draggingCol = prevEl as HTMLElement;
        resizeLineParams.effectCol = 'prev';
        return;
      }
    }
    // 重置记录值
    target.style.cursor = '';
    resizeLineParams.draggingCol = null;
    resizeLineParams.effectCol = null;
  };

  const getMinMaxColWidth = (targetCol: BaseTableCol<TableRowData>) => {
    const propMinWidth = isNumber(targetCol?.minWidth) ? targetCol.minWidth : parseInt(targetCol?.minWidth || '0', 10);
    return {
      minColWidth: Math.max(targetCol?.resize?.minWidth || DEFAULT_MIN_WIDTH, propMinWidth),
      maxColWidth: targetCol?.resize?.maxWidth || DEFAULT_MAX_WIDTH,
    };
  };

  const getNormalResizeInfo = (
    col: BaseTableCol,
    effectPrevCol: BaseTableCol,
    targetBoundRect: DOMRect,
    tableBoundRect: DOMRect,
  ) => {
    const resizeLinePos = targetBoundRect.right - tableBoundRect.left;
    const colLeft = targetBoundRect.left - tableBoundRect.left;
    const targetCol = resizeLineParams.effectCol === 'next' ? col : effectPrevCol;
    const { minColWidth, maxColWidth } = getMinMaxColWidth(targetCol);
    return {
      resizeLinePos,
      minResizeLineLeft: colLeft + minColWidth,
      maxResizeLineLeft: colLeft + maxColWidth,
    };
  };

  const getFixedToRightResizeInfo = (
    target: HTMLElement,
    col: BaseTableCol,
    effectPrevCol: BaseTableCol,
    targetBoundRect: DOMRect,
    tableBoundRect: DOMRect,
  ) => {
    const resizeLinePos = targetBoundRect.left - tableBoundRect.left;
    const targetCol = target.dataset.colkey === col.colKey ? col : effectPrevCol;
    const colLeft = targetBoundRect.left - tableBoundRect.left;
    const { minColWidth, maxColWidth } = getMinMaxColWidth(targetCol);
    return {
      resizeLinePos,
      minResizeLineLeft: colLeft + (targetBoundRect.width - maxColWidth),
      maxResizeLineLeft: colLeft + (targetBoundRect.width - minColWidth),
    };
  };

  const getIndependentResizeInfo = (
    { col, edge, linePosition }: ReturnType<typeof getIndependentResizeTarget>,
    tableBoundRect: DOMRect,
    scale: number,
  ) => {
    const resizeLinePos = (linePosition - tableBoundRect.left) / scale;
    const width = independentResize.getColumnsWidth()[col.colKey];
    const { min, max } = getColumnResizeRange(col, width);
    return edge === 'right'
      ? {
          resizeLinePos,
          minResizeLineLeft: resizeLinePos - width + min,
          maxResizeLineLeft: resizeLinePos - width + max,
        }
      : {
          resizeLinePos,
          minResizeLineLeft: resizeLinePos + width - max,
          maxResizeLineLeft: resizeLinePos + width - min,
        };
  };

  const getTotalTableWidth = (thWidthList: { [key: string]: number }): number => {
    let tableWidth = 0;
    leafColumns.forEach((col) => {
      tableWidth += thWidthList[col.colKey];
    });
    return tableWidth;
  };

  const getSiblingColCanResizable = (
    newThWidthList: { [key: string]: number },
    effectNextCol: BaseTableCol,
    distance: number,
    index: number,
  ) => {
    let isWidthAbnormal = true;
    if (effectNextCol) {
      const { minColWidth, maxColWidth } = getMinMaxColWidth(effectNextCol);
      const targetNextColWidth = newThWidthList[effectNextCol.colKey] + distance;
      isWidthAbnormal = targetNextColWidth < minColWidth || targetNextColWidth > maxColWidth;
    }
    return !(isWidthAbnormal || isWidthOverflow || index === leafColumns.length - 1);
  };

  // 调整表格列宽
  const onColumnMousedown = (
    e: ReactMouseEvent<HTMLTableHeaderCellElement, MouseEvent>,
    col: BaseTableCol<TableRowData>,
    index: number,
  ) => {
    const independentTarget = independentResize.isIndependent ? getIndependentResizeTarget(e, col) : null;
    const target = independentResize.isIndependent ? independentTarget?.th : resizeLineParams.draggingCol;
    if (e.button === CONTEXTMENU || !target || !leafColumns.some((item) => item.colKey === col.colKey)) return;
    const targetBoundRect = target.getBoundingClientRect();
    const tableBoundRect = tableContentRef.current?.getBoundingClientRect();
    const scale = independentTarget ? independentResize.getScale() : 1;
    const effectNextCol = effectColMap.current[col.colKey]?.next;
    const effectPrevCol = effectColMap.current[col.colKey]?.prev;
    const getAdjacentResizeInfo = () =>
      isColRightFixActive(col)
        ? getFixedToRightResizeInfo(target, col, effectNextCol, targetBoundRect, tableBoundRect)
        : getNormalResizeInfo(col, effectPrevCol, targetBoundRect, tableBoundRect);
    const { resizeLinePos, minResizeLineLeft, maxResizeLineLeft } = independentTarget
      ? getIndependentResizeInfo(independentTarget, tableBoundRect, scale)
      : getAdjacentResizeInfo();

    // 开始拖拽，记录下鼠标起始位置
    resizeLineParams.isDragging = true;
    resizeLineParams.draggingStart = e.clientX || 0;

    // 初始化 resizeLine 标记线
    if (resizeLineRef?.current) {
      const styles: CSSProperties = { ...resizeLineStyle };
      styles.display = 'block';
      styles.height = `${(tableBoundRect.bottom - targetBoundRect.top) / scale}px`;
      styles.left = `${resizeLinePos}px`;
      const parent = tableContentRef.current.parentElement.getBoundingClientRect();
      styles.bottom = `${(parent.bottom - tableBoundRect.bottom) / scale}px`;
      setResizeLineStyle(styles);
      resizeLineParams.resizeLineStyle = styles;
    }

    const onDragOver: EventListener = (e: MouseEvent) => {
      if ((e.buttons & 1) === 0) {
        onDragEnd();
        return;
      }
      if (resizeLineParams.isDragging) {
        const left = resizeLinePos + (e.clientX - resizeLineParams.draggingStart) / scale;
        const styles = {
          ...resizeLineParams.resizeLineStyle,
          left: `${Math.min(Math.max(left, minResizeLineLeft), maxResizeLineLeft)}px`,
        };
        resizeLineParams.resizeLineStyle = styles;
        setResizeLineStyle(styles);
      }
    };

    const resizeAdjacentColumns = (moveDistance: number) => {
      /**
       * 计算列宽
       *  - 若表格宽度已经超出，存在横向滚动，则直接改变当前列宽，也意味着改变表格总宽度
       *  - 操作边框右侧，改变当前列和上一列；若上一列禁用宽度调整，则改变上一列的上一列，依次往前寻找
       *  - 操作边框左侧，改变当前列和下一列；若下一列禁用宽度调整，则改变下一列的下一列，依次往后寻找
       */
      const thWidthList = getThWidthList('calculate');
      const currentCol = effectColMap.current[col.colKey]?.current;
      const currentSibling = resizeLineParams.effectCol === 'next' ? currentCol.prevSibling : currentCol.nextSibling;
      // 多行表头，列宽为最后一层的宽度，即叶子结点宽度
      const newThWidthList = { ...thWidthList };
      const initTableElmWidth = getTotalTableWidth(newThWidthList);
      // 当前列不允许修改宽度，就调整相邻列的宽度
      const tmpCurrentCol = col.resizable !== false ? col : currentSibling;
      // 是否允许调整相邻列宽：列宽未超出时，且并非是最后一列（最后一列的右侧拉伸会认为是表格整体宽度调整）
      const rightCol = resizeLineParams.effectCol === 'next' ? currentCol.nextSibling : col;
      const canResizeSiblingColWidth = getSiblingColCanResizable(newThWidthList, rightCol, moveDistance, index);

      if (resizeLineParams.effectCol === 'next') {
        // 右侧激活态的固定列，需特殊调整
        if (isColRightFixActive(col)) {
          // 如果不相同，则表示改变相临的右侧列宽
          if (target.dataset.colkey !== col.colKey) {
            newThWidthList[effectNextCol.colKey] += moveDistance;
          } else {
            newThWidthList[tmpCurrentCol.colKey] += moveDistance;
          }
        } else {
          // 非右侧激活态的固定列
          newThWidthList[tmpCurrentCol.colKey] -= moveDistance;
          if (canResizeSiblingColWidth) {
            newThWidthList[effectNextCol.colKey] += moveDistance;
          }
        }
      } else if (resizeLineParams.effectCol === 'prev') {
        if (canResizeSiblingColWidth) {
          newThWidthList[tmpCurrentCol.colKey] += moveDistance;
        }
        effectPrevCol && (newThWidthList[effectPrevCol.colKey] -= moveDistance);
      }

      updateThWidthList(newThWidthList);
      const tableWidth = getTotalTableWidth(newThWidthList);
      // 整个表格只有一列可以调整的场景
      if (!effectNextCol?.colKey) setTableElmWidth(Math.max(initTableElmWidth, Math.round(tableWidth)));
      else setTableElmWidth(Math.round(tableWidth));
      updateTableAfterColumnResize();
      return newThWidthList;
    };

    // 宽度没有变化，或拖拽过程中表格已经卸载、当前列已经移除时，不需要更新
    const resizeIndependentColumn = (moveDistance: number) => {
      if (!tableContentRef.current || Math.abs(moveDistance) < 0.01) return;
      const { col: targetCol, edge } = independentTarget;
      const latest = latestRef.current;
      const width = latest.independentResize.getColumnsWidth()[targetCol.colKey];
      if (!width) return;
      const leafWidths = latest.independentResize.resizeColumn(
        targetCol.colKey,
        edge === 'right' ? width - moveDistance : width + moveDistance,
      );
      return withGroupColumnsWidth(latest.columns, leafWidths);
    };

    // 拖拽时鼠标可能会超出 table 范围，需要给 document 绑定拖拽相关事件
    function onDragEnd() {
      if (!resizeLineParams.isDragging) return;
      const moveDistance = resizeLinePos - (parseFloat(String(resizeLineParams.resizeLineStyle?.left || '')) || 0);
      const columnsWidth = independentTarget
        ? resizeIndependentColumn(moveDistance)
        : resizeAdjacentColumns(moveDistance);

      // 恢复设置
      resizeLineParams.isDragging = false;
      resizeLineParams.draggingCol = null;
      resizeLineParams.effectCol = null;
      resizeLineParams.resizeLineStyle = null;
      target.style.cursor = '';
      setResizeLineStyle({
        ...resizeLineStyle,
        display: 'none',
        left: undefined,
      });
      off(document, 'mouseup', onDragEnd);
      off(document, 'mousemove', onDragOver);
      document.onselectstart = originalSelectStart;
      document.ondragstart = originalDragStart;
      columnsWidth && onColumnResizeChange?.({ columnsWidth });
    }

    on(document, 'mouseup', onDragEnd);
    on(document, 'mousemove', onDragOver);

    // 禁用鼠标的选中文字和拖放
    document.onselectstart = () => false;
    document.ondragstart = () => false;
  };

  /**
   * 对外暴露函数：更新列数量减少时的表格宽度
   * @params colKeys 减少的列
   */
  const updateTableWidthOnColumnChange = (colKeys: string[]) => {
    if (independentResize.isColumnResized) return;
    const thWidthList = getThWidthList('calculate');
    let reduceWidth = 0;
    colKeys.forEach((key) => {
      reduceWidth += thWidthList[key] || 0;
    });
    const oldTotalWidth = Object.values(thWidthList).reduce((r = 0, n) => r + n);
    setTableElmWidth(oldTotalWidth - reduceWidth);
  };

  return {
    resizeLineRef,
    resizeLineStyle,
    onColumnMouseover,
    onColumnMousedown,
    setEffectColMap,
    updateTableWidthOnColumnChange,
  };
}
