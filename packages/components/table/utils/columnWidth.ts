import { isNumber } from 'lodash-es';

import type { BaseTableProps } from '../interface';
import type { BaseTableCol } from '../type';

export type ColumnsWidth = { [colKey: string]: number };

export const DEFAULT_MIN_WIDTH = 80;
export const DEFAULT_MAX_WIDTH = 600;

/** 是否为独立调整模式：调整列宽时仅影响当前列 */
export function isIndependentResize(resizable: BaseTableProps['resizable']): boolean {
  return typeof resizable === 'object' && resizable?.mode === 'independent';
}

// 仅解析像素值；百分比等单位依赖容器宽度，无法作为列宽边界
function parsePixel(width: string | number): number | undefined {
  const value = isNumber(width) || /^\s*[\d.]+(px)?\s*$/.test(width || '') ? parseFloat(String(width)) : undefined;
  return value > 0 ? value : undefined;
}

/**
 * 独立调整模式下的列最小宽度。
 * 未配置最小宽度时，允许声明宽度本身就小于默认最小宽度的列（如选择列）保持其声明宽度
 */
export function getColumnMinWidth(col: BaseTableCol): number {
  const configured = [parsePixel(col.resize?.minWidth), parsePixel(col.minWidth)].filter(Boolean);
  if (configured.length) return Math.max(...configured);
  return Math.min(DEFAULT_MIN_WIDTH, parsePixel(col.width) ?? DEFAULT_MIN_WIDTH);
}

/**
 * 独立调整模式下的列宽拖拽范围。
 * 铺满或等比缩放后，列宽可能已经超出限制，此时以当前宽度为边界，避免一拖拽就出现跳变
 */
export function getColumnResizeRange(col: BaseTableCol, currentWidth: number): { min: number; max: number } {
  return {
    min: Math.min(getColumnMinWidth(col), currentWidth),
    max: Math.max(col.resize?.maxWidth || DEFAULT_MAX_WIDTH, currentWidth),
  };
}

/** 以基准列宽等比缩放。列宽不会小于最小宽度；基准宽度已经小于最小宽度的，不会小于基准宽度 */
export function scaleColumnsWidth(columns: BaseTableCol[], baseWidths: ColumnsWidth, ratio: number): ColumnsWidth {
  const widths: ColumnsWidth = {};
  columns.forEach((col) => {
    const baseWidth = baseWidths[col.colKey];
    if (!baseWidth) return;
    widths[col.colKey] = Math.max(Math.min(getColumnMinWidth(col), baseWidth), baseWidth * ratio);
  });
  return widths;
}

export function getColumnsTotalWidth(columns: BaseTableCol[], widths: ColumnsWidth): number {
  return columns.reduce((total, col) => total + (widths[col.colKey] || 0), 0);
}

/** 新增列的初始宽度 */
export function getColumnInitialWidth(col: BaseTableCol): number {
  return parsePixel(col.width) ?? Math.max(100, getColumnMinWidth(col));
}

/** 补充多级表头中分组列的宽度，分组列宽度等于其叶子列宽度之和 */
export function withGroupColumnsWidth(columns: BaseTableCol[], leafWidths: ColumnsWidth): ColumnsWidth {
  const widths: ColumnsWidth = {};
  const getWidth = (col: BaseTableCol): number => {
    const width = col.children?.length
      ? col.children.reduce((total, child) => total + getWidth(child), 0)
      : leafWidths[col.colKey] || 0;
    widths[col.colKey] = width;
    return width;
  };
  columns.forEach(getWidth);
  return widths;
}
