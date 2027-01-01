import React from 'react';
import { isEmpty, isFunction, isString } from 'lodash-es';

import type { TNode } from '../common';
import type { DataOption, TransferValue } from './type';

export const getDefaultValue = <T>(value: T | T[], defaultValue?: T): T[] => {
  if (isEmpty(value)) {
    return Array.isArray(defaultValue) ? defaultValue : [defaultValue, defaultValue];
  }

  if (Array.isArray(value)) return value;

  return [defaultValue, defaultValue];
};

export const getJSX = (value: string | TNode) => {
  if (isString(value)) return value;

  if (isFunction(value)) return value();

  if (React.isValidElement(value)) return value;

  return value;
};

// 获取所有叶子节点
export const getLeafNodes = (nodes: DataOption[]): DataOption[] => {
  const resData = [];
  const map = (nodes: DataOption[]) => {
    nodes.forEach((child) => {
      if (child.children && child.children.length > 0) {
        return map(child.children);
      }
      resData.push(child);
    });
  };
  map(nodes);
  return resData;
};

// tree 过滤 checkeds 数组中的 key
export const filterCheckedTreeNodes = (nodes: DataOption[], checkeds: TransferValue[]): DataOption[] =>
  nodes
    .filter((item) => !checkeds.includes(item.value))
    .map((item) => {
      const newItem = { ...item };
      if (item.children && item.children.length > 0) {
        newItem.children = filterCheckedTreeNodes(item.children, checkeds);
      }
      return newItem;
    })
    .filter((item) => (item.children && item.children.length !== 0) || !item.children);

// 获取目的树结构
export const getTargetNodes = (sourceNodes: DataOption[], data: DataOption[]): DataOption[] => {
  const source = getLeafNodes(sourceNodes).map((item) => item.value);
  return filterCheckedTreeNodes(data, source);
};

// 按目标列表的值，将数据划分为源列表和目标列表
export const splitData = (data: DataOption[], targetValue: TransferValue[], isTree: boolean) => {
  if (isTree) {
    const source = filterCheckedTreeNodes(data, targetValue);
    return { source, target: getTargetNodes(source, data) };
  }
  return {
    source: data.filter((item) => !targetValue.includes(item.value)),
    target: data.filter((item) => targetValue.includes(item.value)),
  };
};

// 树结构下，获取从列表中移走的叶子节点的值
export const getMovedLeafValues = (nodes: DataOption[], restNodes: DataOption[]): TransferValue[] => {
  const rest = new Set(getLeafNodes(restNodes).map((item) => item.value));
  return getLeafNodes(nodes)
    .map((item) => item.value)
    .filter((value) => !rest.has(value));
};

// 过滤掉列表中已不存在的值
export const keepExistingValues = (values: TransferValue[], nodes: DataOption[]): TransferValue[] => {
  if (!values.length) return values;
  const existing = new Set<TransferValue>();
  const collect = (list: DataOption[]) =>
    list.forEach((item) => {
      existing.add(item.value);
      if (item.children?.length) collect(item.children);
    });
  collect(nodes);
  return values.filter((value) => existing.has(value));
};
