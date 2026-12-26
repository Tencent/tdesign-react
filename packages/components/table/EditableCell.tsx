import React, { useEffect, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import { cloneDeep, get, isFunction, set } from 'lodash-es';
import { Edit1Icon as TdEdit1Icon } from 'tdesign-icons-react';
import log from '@tdesign/common-js/log/index';

import { validate } from '../form/formModel';
import useConfig from '../hooks/useConfig';
import useEventCallback from '../hooks/useEventCallback';
import useGlobalIcon from '../hooks/useGlobalIcon';
import { renderCell } from './Cell';

import type { AllValidateResult } from '../form/type';
import type { TableClassName } from './hooks/useClassName';
import type {
  PrimaryTableCellParams,
  PrimaryTableCol,
  PrimaryTableRowEditContext,
  PrimaryTableRowValidateContext,
  TableRowData,
  TdBaseTableProps,
} from './type';

export interface EditableCellProps {
  row: TableRowData;
  rowIndex: number;
  col: PrimaryTableCol<TableRowData>;
  colIndex: number;
  oldCell: PrimaryTableCol<TableRowData>['cell'];
  tableBaseClass?: TableClassName['tableBaseClass'];
  /** 行编辑需要使用 editable。单元格编辑则无需使用，设置为 undefined */
  editable?: boolean;
  readonly?: boolean;
  errors?: AllValidateResult[];
  cellEmptyContent?: TdBaseTableProps['cellEmptyContent'];
  onChange?: (context: PrimaryTableRowEditContext<TableRowData>) => void;
  onValidate?: (context: PrimaryTableRowValidateContext<TableRowData>) => void;
  onRuleChange?: (context: PrimaryTableRowEditContext<TableRowData>) => void;
}

const EditableCell = (props: EditableCellProps) => {
  const { row, col, colIndex, rowIndex, errors, editable, tableBaseClass } = props;
  const { Edit1Icon } = useGlobalIcon({ Edit1Icon: TdEdit1Icon });
  const tableEditableCellRef = useRef(null);
  const editWrapRef = useRef<HTMLDivElement>(null);
  const exitEditTimer = useRef<ReturnType<typeof setTimeout>>(null);
  // 等待保存的值。同一个值可能多次发起校验，只保存一次
  const pendingSave = useRef<{ value: any; isSaved: boolean }>(null);
  const isKeepEditMode = Boolean(col.edit?.keepEditMode);
  const [isEdit, setIsEdit] = useState(() => isKeepEditMode || props.col.edit?.defaultEditable || false);
  const [editValue, setEditValue] = useState();
  const [errorList, setErrorList] = useState<AllValidateResult[]>([]);
  const { classPrefix } = useConfig();

  useEffect(() => {
    if (isKeepEditMode) {
      setIsEdit(true);
    }
  }, [isKeepEditMode]);

  const getCurrentRow = (row: TableRowData, colKey: string, value: any) => {
    if (!colKey) return row;
    // handle colKey like a.b.c
    const [firstKey, ...restKeys] = colKey.split('.') || [];
    const newRow = { ...row };
    if (restKeys.length) {
      newRow[firstKey] = cloneDeep(row[firstKey]);
      set(newRow[firstKey], restKeys.join('.'), value);
    } else {
      set(newRow, colKey, value);
    }
    return newRow;
  };

  const cellParams: PrimaryTableCellParams<TableRowData> = useMemo(
    () => ({
      col,
      row,
      colIndex,
      rowIndex,
    }),
    [col, row, colIndex, rowIndex],
  );

  const cellValue = get(row, col.colKey);
  const currentRow = getCurrentRow(row, col.colKey, editValue);

  const updateEditedCellValue = (val: any) => {
    setEditValue(val);
  };

  const editOnListeners = useMemo(
    () =>
      col.edit?.on?.({
        ...cellParams,
        editedRow: currentRow,
        updateEditedCellValue,
      }) || {},
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cellParams, currentRow],
  );

  const cellNode = useMemo(() => {
    const node = renderCell(
      {
        row: currentRow,
        col: { ...col, cell: props.oldCell },
        rowIndex: props.rowIndex,
        colIndex: props.colIndex,
      },
      { cellEmptyContent: props.cellEmptyContent },
    );
    return node;
  }, [col, currentRow, props.cellEmptyContent, props.colIndex, props.oldCell, props.rowIndex]);

  const componentProps = useMemo(() => {
    const { edit } = col;
    if (!edit) return {};
    const editProps = isFunction(edit.props)
      ? edit.props({
          ...cellParams,
          editedRow: currentRow,
          updateEditedCellValue,
        })
      : { ...edit.props };
    // to remove warn: runtime-core.esm-bundler.js:38 [Vue warn]: Invalid prop: type check failed for prop "onChange". Expected Function, got Array
    delete editProps.onChange;
    delete editProps.value;
    edit.abortEditOnEvent?.forEach((item) => {
      delete editProps[item];
    });
    return editProps;
  }, [currentRow, cellParams, col]);

  const isAbortEditOnChange = useMemo(() => {
    const { edit } = col;
    if (!edit) return false;
    return Boolean(edit.abortEditOnEvent?.includes('onChange'));
  }, [col]);

  const getLatestRow = useEventCallback(() => row);

  const validateEdit = (trigger: 'self' | 'parent', newVal: any) =>
    new Promise<AllValidateResult[] | boolean>((resolve) => {
      const params: PrimaryTableRowValidateContext<TableRowData> = {
        result: [
          {
            ...cellParams,
            errorList: [],
            value: newVal,
          },
        ],
        trigger,
      };
      const rules = isFunction(col.edit.rules) ? col.edit.rules(cellParams) : col.edit.rules;
      if (!col.edit || !rules || !rules.length) {
        props.onValidate?.(params);
        resolve(true);
        return;
      }
      validate(newVal, rules).then((result) => {
        const list = result?.filter((t) => !t.result);
        params.result[0].errorList = list;
        props.onValidate?.(params);
        if (!list || !list.length) {
          setErrorList([]);
          resolve(true);
        } else {
          setErrorList(list);
          resolve(list);
        }
      });
    });

  const isSame = (a: any, b: any) => {
    if (typeof a === 'object' && typeof b === 'object') {
      return JSON.stringify(a) === JSON.stringify(b);
    }
    return a === b;
  };

  const updateAndSaveAbort = (outsideAbortEvent: Function, eventName: string, ...args: any) => {
    if (!pendingSave.current || !Object.is(pendingSave.current.value, args[0].value)) {
      pendingSave.current = { value: args[0].value, isSaved: false };
    }
    const currentSave = pendingSave.current;
    validateEdit('self', args[0].value).then((result) => {
      // 异步校验期间又修改了值，或其他校验已先通过并保存，不再处理
      if (result !== true || pendingSave.current !== currentSave || currentSave.isSaved) return;
      currentSave.isSaved = true;
      // 异步校验期间同一行的其他单元格可能已保存，需使用最新的行数据，避免覆盖
      const latestRow = getLatestRow();
      const oldValue = get(latestRow, col.colKey);
      // 相同的值无需触发变化
      if (isSame(args[0].value, oldValue)) {
        pendingSave.current = null;
      } else {
        // 恢复数据，保持受控
        setEditValue(oldValue);
        const [context, ...restArgs] = args;
        const newRowData = getCurrentRow(latestRow, col.colKey, context.value);
        outsideAbortEvent?.({ ...context, newRowData }, ...restArgs);
      }
      editOnListeners[eventName]?.(args[2]);
      // 此处必须在事件执行完成后异步销毁编辑组件，否则会导致事件清除不及时引起的其他问题
      const timer = setTimeout(() => {
        if (!isKeepEditMode) {
          setIsEdit(false);
        }
        setErrorList([]);
        clearTimeout(timer);
      }, 0);
    });
  };

  const listeners = useMemo<{ [key: string]: Function }>(() => {
    const { edit } = col;
    const isCellEditable = props.editable === undefined;
    if (!isEdit || !isCellEditable) return;
    if (!edit?.abortEditOnEvent?.length) return {};
    // 自定义退出编辑态的事件
    const tListeners = {};
    const outsideAbortEvent = edit?.onEdited;
    edit.abortEditOnEvent.forEach((itemEvent) => {
      if (itemEvent === 'onChange') return;
      tListeners[itemEvent] = (...args: any) => {
        updateAndSaveAbort(
          outsideAbortEvent,
          itemEvent,
          {
            ...cellParams,
            value: editValue,
            trigger: itemEvent,
            newRowData: currentRow,
          },
          ...args,
        );
      };
    });
    return tListeners;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [col, currentRow, isEdit, props.rowIndex]);

  const onEditChange = (val: any, ...args: any) => {
    // 之前的值已保存，或校验期间又修改了值，丢弃之前的保存标记
    if (pendingSave.current?.isSaved || !Object.is(pendingSave.current?.value, val)) pendingSave.current = null;
    setEditValue(val);
    const editedRow = getCurrentRow(props.row, props.col.colKey, val);
    const params = {
      ...cellParams,
      value: val,
      editedRow,
    };
    props.onChange?.(params);
    props.onRuleChange?.(params);
    editOnListeners.onChange?.(params);
    const isCellEditable = props.editable === undefined;
    if (isCellEditable && isAbortEditOnChange) {
      const outsideAbortEvent = col.edit?.onEdited;
      // editValue 和 currentRow 更新完成后再执行这个函数
      updateAndSaveAbort(
        outsideAbortEvent,
        'change',
        {
          value: val,
          trigger: 'onChange',
          newRowData: editedRow,
          rowIndex: props.rowIndex,
        },
        ...args,
      );
    }
    // 数据变化时，实时校验
    if (col.edit?.validateTrigger === 'change') {
      validateEdit('self', val);
    }
  };

  const getClickPath = (e: Event): HTMLElement[] =>
    // @ts-ignore some browser is also only support e.path
    e.composedPath?.() || e.path || [];

  const isInElement = (path: HTMLElement[], className: string) =>
    path.some((node) => node.classList?.contains(`${classPrefix}-${className}`));

  const exitEditOnClickOutside = useEventCallback(() => {
    if (!col.edit || !col.edit.component) return;
    if (!isEdit) return;
    const outsideAbortEvent = col.edit.onEdited;
    updateAndSaveAbort(outsideAbortEvent, '', {
      value: editValue,
      trigger: 'document',
      newRowData: currentRow,
      rowIndex: props.rowIndex,
    });
  });

  const documentClickHandler = useEventCallback((e: Event) => {
    clearTimeout(exitEditTimer.current);
    if (isInElement(getClickPath(e), 'popup__content')) return;
    exitEditOnClickOutside();
  });

  // 表格内的其他可编辑单元格、行选择框、展开图标等会阻止点击事件冒泡，document 收不到。
  // 因此在捕获阶段预约退出编辑；如果点击能冒泡到 document，或来自编辑组件自身（含 Portal 内容），则取消预约
  const tableClickCaptureHandler = useEventCallback((e: Event) => {
    const path = getClickPath(e);
    if (path.includes(editWrapRef.current)) return;
    if (!isInElement(path, 'table') || isInElement(path, 'popup__content')) return;
    // 始终处于编辑态的单元格，没有修改时不处理，避免点击任意单元格都触发校验
    if (isKeepEditMode && isSame(editValue, cellValue)) return;
    clearTimeout(exitEditTimer.current);
    exitEditTimer.current = setTimeout(exitEditOnClickOutside, 0);
  });

  // 单元格已卸载（如编辑中删除该行）时取消预约，避免用过期的 rowIndex 触发 onEdited
  useEffect(() => () => clearTimeout(exitEditTimer.current), []);

  useEffect(() => {
    setEditValue(cellValue);
  }, [cellValue]);

  // 保存后要等重新渲染才能清除，否则渲染前的点击会用旧的 editValue 再保存一次
  useEffect(() => {
    if (pendingSave.current?.isSaved) pendingSave.current = null;
  }, [editValue, isEdit]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isCellEditable = props.editable === undefined;
    if (!col.edit || !col.edit.component || !isCellEditable) return;
    if (isEdit) {
      document.addEventListener('click', documentClickHandler);
      document.addEventListener('click', tableClickCaptureHandler, true);
    }
    return () => {
      document.removeEventListener('click', documentClickHandler);
      document.removeEventListener('click', tableClickCaptureHandler, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [col.edit, isEdit]);

  useEffect(() => {
    // 退出编辑态时，恢复原始值，等待父组件传入新的 data 值
    if (props.editable === false) {
      setEditValue(cellValue);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cellValue, editable]);

  useEffect(() => {
    if (props.editable === true) {
      props.onRuleChange?.({
        ...cellParams,
        value: cellValue,
        editedRow: currentRow || row,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.editable, cellValue, row, col, cellParams, currentRow]);

  useEffect(() => {
    setErrorList(errors);
  }, [errors]);

  if (props.readonly) {
    return cellNode || null;
  }

  // 这是非编辑态
  if ((props.editable === undefined && !isEdit) || editable === false) {
    return (
      <div
        className={classNames(tableBaseClass.cellEditable)}
        onClick={(e) => {
          setIsEdit(true);
          e.stopPropagation();
          e.nativeEvent.stopImmediatePropagation();
        }}
      >
        {cellNode}
        {col.edit?.showEditIcon !== false && <Edit1Icon />}
      </div>
    );
  }
  const Component = col.edit?.component;
  if (!Component) {
    log.error('Table', 'edit.component is required.');
    return null;
  }
  const errorMessage = errorList?.[0]?.message;

  const tmpEditOnListeners = { ...editOnListeners };
  delete tmpEditOnListeners.onChange;
  // remove conflict events
  if (col.edit?.abortEditOnEvent?.length) {
    col.edit.abortEditOnEvent.forEach((onEventName) => {
      if (tmpEditOnListeners[onEventName]) {
        delete tmpEditOnListeners[onEventName];
      }
    });
  }
  return (
    <div
      ref={editWrapRef}
      className={tableBaseClass.cellEditWrap}
      onClickCapture={() => clearTimeout(exitEditTimer.current)}
      onClick={(e) => {
        e.stopPropagation();
        e.nativeEvent.stopImmediatePropagation();
      }}
    >
      <Component
        ref={tableEditableCellRef}
        status={errorMessage ? errorList?.[0]?.type || 'error' : undefined}
        tips={errorMessage}
        {...componentProps}
        {...listeners}
        {...tmpEditOnListeners}
        value={editValue}
        onChange={onEditChange}
      />
    </div>
  );
};

EditableCell.displayName = 'EditableCell';

export default EditableCell;
