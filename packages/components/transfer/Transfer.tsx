import React, { useEffect, useMemo, useState } from 'react';
import classnames from 'classnames';
import { difference, isArray } from 'lodash-es';
import { ChevronLeftIcon as TdChevronLeftIcon, ChevronRightIcon as TdChevronRightIcon } from 'tdesign-icons-react';

import Button from '../button';
import useConfig from '../hooks/useConfig';
import useControlled from '../hooks/useControlled';
import useDefaultProps from '../hooks/useDefaultProps';
import useGlobalIcon from '../hooks/useGlobalIcon';
import { useLocaleReceiver } from '../locale/LocalReceiver';
import { transferDefaultProps } from './defaultProps';
import TransferList from './TransferList';
import {
  filterCheckedTreeNodes,
  getDefaultValue,
  getJSX,
  getLeafNodes,
  getMovedLeafValues,
  getTargetNodes,
  keepExistingValues,
  splitData,
} from './utils';

import type { StyledProps, TNode } from '../common';
import type { DataOption, TdTransferProps, TransferListType, TransferValue } from './type';

export interface TransferProps extends TdTransferProps, StyledProps {
  content?: Array<TNode>;
}

interface StateInterface {
  source: DataOption[];
  target: DataOption[];
}

interface CheckedInterface {
  source: Array<TransferValue>;
  target: Array<TransferValue>;
}

const Transfer: React.FunctionComponent<TransferProps> = (originalProps) => {
  const props = useDefaultProps<TransferProps>(originalProps, transferDefaultProps);
  const {
    data,
    search,
    checked,
    defaultChecked,
    onCheckedChange,
    empty,
    disabled,
    pagination,
    title,
    operation,
    footer,
    transferItem,
    content,
    tree,
    showCheckAll,
    direction = 'both',
  } = props;
  const [value, setValue] = useControlled(props, 'value', props.onChange);
  const [state, setState] = useState<StateInterface>(() => splitData(data, value ?? [], !!tree));
  const [checkeds, setCheckeds] = useState<CheckedInterface>(() => ({
    source: state.source
      .filter((item) => !item.disabled && defaultChecked.includes(item.value))
      .map((item) => item.value),
    target: state.target
      .filter((item) => !item.disabled && defaultChecked.includes(item.value))
      .map((item) => item.value),
  }));
  const [searchState, setSearchState] = useState<{ source: string; target: string }>({ source: '', target: '' });

  const isCheckedControlled = 'checked' in props;

  const { classPrefix } = useConfig();
  const { ChevronRightIcon, ChevronLeftIcon } = useGlobalIcon({
    ChevronLeftIcon: TdChevronLeftIcon,
    ChevronRightIcon: TdChevronRightIcon,
  });
  const transferClassName = `${classPrefix}-transfer`;

  const [local, t] = useLocaleReceiver('transfer');

  const [sourceData, targetData] = useMemo(() => {
    const { source, target } = state;
    const { source: searchSource, target: searchTarget } = searchState;
    return [
      source.filter((item) => !searchSource || item.label.indexOf(searchState.source) > -1),
      target.filter((item) => !searchTarget || item.label.indexOf(searchState.target) > -1),
    ];
  }, [searchState, state]);

  const [SourceEmptyCmp, TargetEmptyCmp] = getDefaultValue(empty, t(local.empty)).map((item) => getJSX(item));
  const sourceDisabled = isArray(disabled) ? disabled[0] : disabled;
  const targetDisabled = isArray(disabled) ? disabled[1] : disabled;

  const [sourcePagination, targetPagination] = getDefaultValue(pagination);
  const [sourceTitle, targetTitle] = getDefaultValue(title as any as any).map((item) => getJSX(item));
  const [leftOperation, rightOperation] = getDefaultValue(operation as any, [
    () => <ChevronRightIcon />,
    () => <ChevronLeftIcon />,
  ]).map((item) => getJSX(item));
  const [sourceFooter, targetFooter] = getDefaultValue(footer as any).map((item) => getJSX(item));

  const [sourceContent, targetContent] = getDefaultValue(content);

  const [showCheckAllSource, showCheckAllTarget] = useMemo(
    () =>
      Array.isArray(showCheckAll) ? [showCheckAll[0] ?? true, showCheckAll[1] ?? true] : [showCheckAll, showCheckAll],
    [showCheckAll],
  );

  const transformSource = () => {
    const { source, target } = state;
    const sourceCheckeds = source.filter((item) => checkeds.source.includes(item.value));
    let newTargetValue = [...target, ...sourceCheckeds].map((t) => t.value);
    let movedValue = sourceCheckeds.map((s) => s.value);

    // 树结构处理 source/target 节点数据
    if (tree) {
      const newSource = filterCheckedTreeNodes(source, checkeds.source);
      newTargetValue = getLeafNodes(getTargetNodes(newSource, data)).map((t) => t.value);
      movedValue = getMovedLeafValues(source, newSource);
    }
    setValue(newTargetValue, { type: 'source', movedValue });
  };
  const transformTarget = () => {
    const { target } = state;
    const targetCheckeds = target.filter((item) => checkeds.target.includes(item.value));
    let newTargetValue = difference(target, targetCheckeds).map((t) => t.value);
    let movedValue = targetCheckeds.map((s) => s.value);

    // 树结构处理 source/target 节点数据
    if (tree) {
      const newTarget = filterCheckedTreeNodes(target, checkeds.target);
      newTargetValue = getLeafNodes(newTarget).map((t) => t.value);
      movedValue = getMovedLeafValues(target, newTarget);
    }
    setValue(newTargetValue, { type: 'target', movedValue });
  };

  const OperationsCmp = () => {
    const isSourceDisabled = sourceDisabled || !checkeds.source.length;
    const isTargetDisabled = targetDisabled || !checkeds.target.length;
    const isToRightShow = direction !== 'left';
    const isToLeftShow = direction !== 'right';

    return (
      <div className={`${transferClassName}__operations`}>
        {isToRightShow && (
          <Button
            size="small"
            key={isSourceDisabled ? 'right-outline' : 'right-base'}
            variant="outline"
            disabled={isSourceDisabled}
            onClick={transformSource}
          >
            {leftOperation}
          </Button>
        )}
        {isToLeftShow && (
          <Button
            size="small"
            key={isSourceDisabled ? 'left-outline' : 'left-base'}
            variant="outline"
            disabled={isTargetDisabled}
            onClick={transformTarget}
          >
            {rightOperation}
          </Button>
        )}
      </div>
    );
  };

  const handleCheckChange = (value: Array<TransferValue>, type: TransferListType) => {
    const nextChecked = { ...checkeds, [type]: value };
    const inverseMap = { source: 'target', target: 'source' };
    isCheckedControlled
      ? onCheckedChange?.({
          type,
          checked: value.concat(checkeds[inverseMap[type]]),
          sourceChecked: nextChecked.source,
          targetChecked: nextChecked.target,
        })
      : setCheckeds(nextChecked);
  };

  // value 或 data 变化时，重新划分两侧列表，并保留仍在原列表中的选中项
  const isTree = !!tree;
  useEffect(() => {
    const newState = splitData(data, value ?? [], isTree);
    setState(newState);
    setCheckeds((prev) => ({
      source: keepExistingValues(prev.source, newState.source),
      target: keepExistingValues(prev.target, newState.target),
    }));
  }, [value, data, isTree]);

  // checked 受控
  useEffect(() => {
    const { source, target } = state;
    if (isCheckedControlled && Array.isArray(checked)) {
      const newSourceChecked = source
        .filter((item) => !item.disabled && checked.includes(item.value))
        .map((item) => item.value);
      const newTargetChecked = target
        .filter((item) => !item.disabled && checked.includes(item.value))
        .map((item) => item.value);
      setCheckeds({ source: newSourceChecked, target: newTargetChecked });
    }
  }, [checked, state, isCheckedControlled]);

  return (
    <div
      className={classnames(transferClassName, {
        [`${transferClassName}__search`]: search,
        [`${transferClassName}__pagination`]: pagination,
        [`${transferClassName}__footer`]: footer,
        [`${transferClassName}--with-tree`]: tree,
      })}
    >
      <TransferList
        className={`${transferClassName}__list-source`}
        listType="source"
        data={sourceData}
        search={search}
        checked={checkeds.source}
        empty={SourceEmptyCmp}
        disabled={sourceDisabled}
        pagination={sourcePagination}
        title={sourceTitle}
        footer={sourceFooter}
        transferItem={transferItem}
        content={sourceContent}
        onCheckbox={(value) => handleCheckChange(value, 'source')}
        onSearch={(val: string) => setSearchState({ ...searchState, source: val })}
        tree={tree}
        showCheckAll={showCheckAllSource}
      ></TransferList>
      {OperationsCmp()}
      <TransferList
        className={`${transferClassName}__list-target`}
        listType="target"
        data={targetData}
        search={search}
        checked={checkeds.target}
        empty={TargetEmptyCmp}
        disabled={targetDisabled}
        pagination={targetPagination}
        title={targetTitle}
        footer={targetFooter}
        transferItem={transferItem}
        content={targetContent}
        onCheckbox={(value) => handleCheckChange(value, 'target')}
        onSearch={(val: string) => setSearchState({ ...searchState, target: val })}
        tree={tree}
        showCheckAll={showCheckAllTarget}
      ></TransferList>
    </div>
  );
};

Transfer.displayName = 'Transfer';

export default Transfer;
