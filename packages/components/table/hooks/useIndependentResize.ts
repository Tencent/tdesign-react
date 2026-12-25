/**
 * 独立调整列宽：调整某一列时，其余列的宽度保持不变，表格总宽度等于各列宽度之和，允许大于或小于容器宽度
 *
 * - 未调整过列宽：不介入，由浏览器按 table-layout: fixed 分配列宽
 * - 调整过列宽：记录各列宽度和容器宽度作为基准，列宽均为确定值；容器宽度变化时，以基准值等比缩放
 */
import { useRef } from 'react';
import { mapValues } from 'lodash-es';

import useLayoutEffect from '../../hooks/useLayoutEffect';
import {
  getColumnInitialWidth,
  getColumnsTotalWidth,
  isIndependentResize,
  scaleColumnsWidth,
} from '../utils/columnWidth';

import type { MutableRefObject } from 'react';
import type { BaseTableProps } from '../interface';
import type { BaseTableCol, TableRowData } from '../type';
import type { ColumnsWidth } from '../utils/columnWidth';

export default function useIndependentResize(params: {
  resizable: BaseTableProps['resizable'];
  // 叶子列
  columns: BaseTableCol<TableRowData>[];
  tableContentRef: MutableRefObject<HTMLDivElement>;
  thWidthList: MutableRefObject<ColumnsWidth>;
  measureColumnsWidth: () => ColumnsWidth;
  onColumnsWidthChange: (tableWidth: number) => void;
  onColumnsWidthReset: () => void;
}) {
  const {
    resizable,
    columns,
    tableContentRef,
    thWidthList,
    measureColumnsWidth,
    onColumnsWidthChange,
    onColumnsWidthReset,
  } = params;
  const isIndependent = isIndependentResize(resizable);

  const baseRef = useRef<{ widths: ColumnsWidth; containerWidth: number }>(null);
  const isResized = () => isIndependent && Boolean(baseRef.current);

  // 使用包含滚动条的宽度，避免纵向滚动条出现或消失时引起列宽变化
  const getContainerWidth = () => tableContentRef.current?.offsetWidth || 0;

  // 表格处于隐藏状态时，容器宽度为 0，保持原有比例
  const getRatio = () => {
    const { containerWidth } = baseRef.current;
    const currentWidth = getContainerWidth();
    return currentWidth && containerWidth ? currentWidth / containerWidth : undefined;
  };

  const updateColumnsWidth = (widths: ColumnsWidth) => {
    // eslint-disable-next-line no-param-reassign
    thWidthList.current = widths;
    onColumnsWidthChange(getColumnsTotalWidth(columns, widths));
  };

  // 恢复为未调整过列宽的状态，由浏览器重新分配列宽
  const resetColumnsWidth = () => {
    baseRef.current = null;
    // eslint-disable-next-line no-param-reassign
    thWidthList.current = {};
    onColumnsWidthReset();
  };

  // 表格处于 transform: scale 的容器中时，getBoundingClientRect 和鼠标坐标均为缩放后的数值，需要换算为列宽使用的布局尺寸
  const getScale = () => {
    const layoutWidth = getContainerWidth();
    const visualWidth = tableContentRef.current?.getBoundingClientRect().width;
    // offsetWidth 为整数，差值小于 1 时视为没有缩放
    if (!layoutWidth || !visualWidth || Math.abs(visualWidth - layoutWidth) < 1) return 1;
    return visualWidth / layoutWidth;
  };

  const getColumnsWidth = (): ColumnsWidth => {
    if (isResized()) return thWidthList.current;
    const scale = getScale();
    return mapValues(measureColumnsWidth(), (width) => width / scale);
  };

  const resizeColumn = (colKey: string, width: number): ColumnsWidth => {
    const currentWidths = getColumnsWidth();
    const widths: ColumnsWidth = {};
    columns.forEach((col) => {
      widths[col.colKey] = col.colKey === colKey ? width : currentWidths[col.colKey];
    });
    // 已经隐藏的列也需要转换到新的基准，重新显示时可以恢复原有宽度
    const hiddenWidths: ColumnsWidth = {};
    if (baseRef.current) {
      const ratio = getRatio() ?? 1;
      Object.entries(baseRef.current.widths).forEach(([key, value]) => {
        hiddenWidths[key] = value * ratio;
      });
    }
    baseRef.current = {
      widths: { ...hiddenWidths, ...widths },
      containerWidth: getContainerWidth(),
    };
    updateColumnsWidth(widths);
    return widths;
  };

  const updateWidthOnContainerResize = () => {
    if (!isResized()) return;
    const ratio = getRatio();
    if (!ratio) return;
    const widths = scaleColumnsWidth(columns, baseRef.current.widths, ratio);
    if (columns.every((col) => widths[col.colKey] === thWidthList.current[col.colKey])) return;
    updateColumnsWidth(widths);
  };

  // 列数量或顺序变化：保留已有列宽，新增列使用其声明的宽度；整体换成另一组列时，已有列宽不再适用
  const colKeys = columns.map((col) => col.colKey).join();
  useLayoutEffect(() => {
    if (!isResized()) return;
    const { widths: baseWidths } = baseRef.current;
    if (columns.length && !columns.some((col) => baseWidths[col.colKey])) {
      resetColumnsWidth();
      return;
    }
    const ratio = getRatio() ?? 1;
    columns.forEach((col) => {
      if (!baseWidths[col.colKey]) {
        baseWidths[col.colKey] = getColumnInitialWidth(col) / ratio;
      }
    });
    updateColumnsWidth(scaleColumnsWidth(columns, baseWidths, ratio));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colKeys]);

  // 切换为其他模式后，不再保留独立调整的结果
  useLayoutEffect(() => {
    if (!isIndependent && baseRef.current) {
      resetColumnsWidth();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isIndependent]);

  return {
    isIndependent,
    isColumnResized: isResized(),
    getScale,
    getColumnsWidth,
    resizeColumn,
    updateWidthOnContainerResize,
  };
}
