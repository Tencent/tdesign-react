import React, { useEffect, useRef, useState } from 'react';
import { isFunction } from 'lodash-es';

import useControlled from '../../hooks/useControlled';
import SorterButton from '../SorterButton';
import useClassName from './useClassName';

import type { MouseEvent } from 'react';
import type { PrimaryTableProps } from '../interface';
import type { SortOrder } from '../SorterButton';
import type { CellData, PrimaryTableCol, SortInfo, TableRowData } from '../type';

export type SortMap = Record<string, SortInfo & { index: number }>;

export default function useSorter(props: PrimaryTableProps) {
  const { classPrefix, tableSortClasses, tableFilterClasses } = useClassName();
  const [originalData, setOriginalData] = useState<TableRowData[]>();
  const [tSortInfo, setTSortInfo] = useControlled(props, 'sort', props.onSortChange);
  const [tData, setTData] = useControlled(props, 'data', props.onDataChange);
  // 本地数据排序：用于记录哪些字段是自定义排序函数
  const sorterFuncMap = getSorterFuncMap(props.columns);
  const [innerSort, setInnerSort] = useState<SortInfo | SortInfo[]>();
  // 点击列头切换排序方向。不会取消排序，因此不适用于多列排序
  const isToggleMode = props.sortMode === 'toggle' && !props.multipleSort;
  const isResizeHandlePressed = useRef(false);

  const sortArray = (() => {
    const sort = tSortInfo;
    if (!sort) return [];
    return Array.isArray(sort) ? sort : [sort];
  })();

  const sortMap = (() => {
    const sortMap = {};
    sortArray.forEach((info, index) => {
      const { sortBy } = info;
      sortMap[sortBy] = { index, ...info };
    });
    return sortMap;
  })();

  function getSorterFuncMap(columns: PrimaryTableCol[], map: { [key: string]: Function } = {}) {
    for (let i = 0, len = columns.length; i < len; i++) {
      const col = columns[i];
      if (isFunction(col.sorter)) {
        // eslint-disable-next-line no-param-reassign
        map[col.colKey] = col.sorter;
      }
      // 多级表头中的排序功能
      if (col.children?.length) {
        getSorterFuncMap(col.children, map);
      }
    }
    return map;
  }

  function handleDataSort(sortInfo: SortInfo | Array<SortInfo>) {
    const sort = sortInfo;
    if (!sorterFuncMap || !Object.keys(sorterFuncMap).length) return;
    if (!originalData) {
      setOriginalData(tData);
    }
    const isEmptyArraySort = !sort || (sort instanceof Array && !sort.length);
    const isEmptyObjectSort = !(sort instanceof Array) && !sort?.sortBy;
    if (isEmptyArraySort || isEmptyObjectSort) {
      setTData(originalData, { trigger: 'sort' });
      return originalData;
    }
    const formattedSort = sort instanceof Array ? sort : [sort];
    // data 为受控属性，data.slice() 浅拷贝，防止 sort 导致原数据变异
    const newData: TableRowData[] = tData.slice().sort((a: TableRowData, b: TableRowData) => {
      let sortResult = 0;
      for (let i = 0, len = formattedSort.length; i < len; i++) {
        const item = formattedSort[i];
        const sortFunc = sorterFuncMap[item.sortBy];
        // 上一个排序字段值相同时才会进行下一个字段的大小对比
        if (sortResult === 0 && sortFunc) {
          sortResult = item.descending ? sortFunc(b, a) : sortFunc(a, b);
        } else {
          break;
        }
      }
      return sortResult;
    });
    // Data 变化返回的是数据引用，为避免死循环，特此检测排序数据前后是否相同，如果相同则不再触发事件
    if (JSON.stringify(newData) === JSON.stringify(tData)) return;
    setTData(newData, { trigger: 'sort' });
    return newData;
  }

  function handleSortHeaderClick(col: PrimaryTableCol<TableRowData>, p: { descending: boolean }) {
    let sortInfo: SortInfo | Array<SortInfo>;
    if (props.multipleSort) {
      sortInfo = getMultipleNextSort(col, p);
    } else {
      const sort = tSortInfo instanceof Array ? tSortInfo[0] : tSortInfo;
      sortInfo = getSingleNextSort(col, sort, p);
    }
    // 本地数据 data 排序，需同时抛出 data-change
    const newData = handleDataSort(sortInfo);
    const currentData = newData || tData;
    const currentDataSource = currentData;
    setTSortInfo(sortInfo, { currentDataSource, col });
    props.onChange?.({ sorter: sortInfo }, { currentData, trigger: 'sorter' });
    setInnerSort(sortInfo);
  }

  function getSortOrder(descending: boolean): SortOrder {
    if (descending === undefined) return;
    return descending ? 'desc' : 'asc';
  }

  // 点击新排序字段，则默认按照降序排序；点击原字段，则排序字段不变仅切换排序方式
  function getSingleNextSort(col: PrimaryTableCol, sortInfo: SortInfo, p: { descending: boolean }): SortInfo {
    // 排序字段和排序方式均相同，则取消排序
    if (sortInfo && sortInfo.sortBy === col.colKey && sortInfo.descending === p.descending) {
      return undefined;
    }
    return { sortBy: col.colKey, descending: p.descending };
  }

  function getMultipleNextSort(col: PrimaryTableCol<TableRowData>, p: { descending: boolean }): Array<SortInfo> {
    const sort = tSortInfo || [];
    if (!(sort instanceof Array)) return;
    const { colKey } = col;
    const result = [...sort];
    for (let i = 0, len = sort.length; i < len; i++) {
      if (sort[i].sortBy === colKey) {
        const next = getSingleNextSort(col, sort[i], p);
        next ? (result[i] = next) : result.splice(i, 1);
        return result;
      }
    }
    result.push({ sortBy: colKey, descending: p.descending });
    return result;
  }

  function getNextSortOrder(col: PrimaryTableCol<TableRowData>): SortOrder {
    const sortOrder = getSortOrder(sortMap[col.colKey]?.descending);
    if (!sortOrder) return col.sortType === 'desc' ? 'desc' : 'asc';
    return sortOrder === 'desc' ? 'asc' : 'desc';
  }

  // 列头内的筛选图标、筛选浮层（含渲染到其他节点的浮层，React 事件仍会冒泡至列头）不触发排序
  function isSortArea(e: MouseEvent<HTMLElement>) {
    const target = e.target as HTMLElement;
    return e.currentTarget.contains(target) && !target.closest(`.${tableFilterClasses.icon}, .${classPrefix}-popup`);
  }

  // 点击列头切换排序方向：为列头添加点击事件
  function formatToToggleSortColumn(col: PrimaryTableCol<TableRowData>): PrimaryTableCol<TableRowData> {
    if (!isToggleMode || !col.sorter) return col;
    return {
      ...col,
      thClassName: [].concat(col.thClassName, tableSortClasses.toggleTh),
      attrs: (params: CellData<TableRowData>) => {
        const attrs = isFunction(col.attrs) ? col.attrs(params) : col.attrs;
        if (params.type !== 'th') return attrs;
        return {
          ...attrs,
          onMouseDownCapture: (e: MouseEvent<HTMLElement>) => {
            attrs?.onMouseDownCapture?.(e);
            // 鼠标位于列宽调整区域时，useColumnResize 会设置该光标。调整列宽后，浏览器仍可能触发列头的 click
            isResizeHandlePressed.current = e.currentTarget.style.cursor === 'col-resize';
          },
          onClick: (e: MouseEvent<HTMLElement>) => {
            attrs?.onClick?.(e);
            if (isResizeHandlePressed.current || !isSortArea(e)) return;
            handleSortHeaderClick(col, {
              descending: getNextSortOrder(col) === 'desc',
            });
          },
        };
      },
    };
  }

  function renderSortIcon({ col }: { col: PrimaryTableCol<TableRowData>; colIndex: number }) {
    if (!col.sorter) return null;
    const sortOrder = getSortOrder(sortMap[col.colKey]?.descending);
    const sorterButtonsProps = {
      sortType: col.sortType,
      sortOrder,
      sortIcon: props.sortIcon,
      hideSortTips: props.hideSortTips,
    };
    if (isToggleMode) {
      const nextSortOrder = getNextSortOrder(col);
      // 仅展示一个图标：已排序时为当前方向，未排序时为首次点击的方向
      return (
        <SorterButton
          key={`sorter-button-${col.colKey}`}
          {...sorterButtonsProps}
          sortType={sortOrder || nextSortOrder}
          nextSortOrder={nextSortOrder}
        />
      );
    }
    return (
      // @ts-ignore TODO 待类型完善后移除
      <SorterButton
        key={`sorter-button-${col.colKey}`}
        {...sorterButtonsProps}
        onSortIconClick={(_: MouseEvent<HTMLSpanElement>, p: { descending: boolean }) => handleSortHeaderClick(col, p)}
      />
    );
  }

  const isSortInfoSame = (a: SortInfo | SortInfo[], b: SortInfo | SortInfo[]) => {
    const tmpSortInfo = Array.isArray(a) ? a : [a];
    const tmpInnerSortInfo = Array.isArray(b) ? b : [b];
    if (tmpSortInfo.length && !b) return false;
    // eslint-disable-next-line
    for (let i = 0, len = tmpSortInfo.length; i < len; i++) {
      const item = tmpSortInfo[i];
      const result = tmpInnerSortInfo.find((t) => t.sortBy === item.sortBy);
      if (!result) return false;
      return item.descending === result.descending;
    }
  };

  useEffect(() => {
    if (!tSortInfo || !Object.keys(tSortInfo).length || !tData.length) return;
    // isSortInfoSame 的两个参数顺序不可变
    if (!isSortInfoSame(tSortInfo, innerSort)) {
      handleDataSort(tSortInfo);
    }
    // eslint-disable-next-line
  }, [tSortInfo, tData]);

  return {
    renderSortIcon,
    formatToToggleSortColumn,
  };
}
