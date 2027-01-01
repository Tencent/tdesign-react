import { isEmpty } from 'lodash-es';
import { PATH_SEPARATOR } from '@tdesign/common-js/tree-v1/tree-node-model';

import type {
  CascaderContextType,
  CascaderValue,
  FilterValue,
  TdCascaderProps,
  TreeNode,
  TreeNodeValue,
  TreeOptionData,
} from '../interface';

/**
 * 单选状态下内容
 * @param isHover
 * @param cascaderContext
 * @returns
 */
export function getSingleContent(cascaderContext: CascaderContextType): string {
  const { value, multiple, treeStore, showAllLevels, valueType } = cascaderContext;

  const isEmpty = (!value && value !== 0 && typeof value !== 'bigint') || (Array.isArray(value) && value.length === 0);
  const isInvalidFullPathValue = valueType === 'full' && !Array.isArray(value);
  if (multiple || isEmpty || isInvalidFullPathValue) return '';

  const formatContent = (path: TreeNode[]) => {
    if (!path?.length) return '';
    return showAllLevels ? path.map((node) => node.label).join(` ${PATH_SEPARATOR} `) : path[path.length - 1].label;
  };

  const getDefaultDisplay = (val: any) => (Array.isArray(val) ? val.join(` ${PATH_SEPARATOR} `) : String(val));

  // valueType = 'full'
  if (valueType === 'full' && Array.isArray(value) && value.length > 0) {
    const node = treeStore?.getNode(value as string[]);
    const path = node?.getPath();
    return path?.length ? formatContent(path) : getDefaultDisplay(value);
  }

  // valueType = 'single'
  const nodes = treeStore?.getNodes(value as TreeNodeValue | TreeNode);
  if (!nodes?.length) {
    return getDefaultDisplay(value);
  }

  const path = nodes[0].getPath();
  return path?.length ? formatContent(path) : getDefaultDisplay(value);
}

/**
 * 获取多选值中某一项对应的节点
 */
export function getNodeOfValue(
  item: TreeNodeValue | TreeNodeValue[],
  cascaderContext: Pick<CascaderContextType, 'treeStore' | 'valueType'>,
): TreeNode | undefined {
  const { treeStore, valueType } = cascaderContext;
  // valueType='full' 时，item 是路径数组，使用 getNode 获取节点
  if (valueType === 'full' && Array.isArray(item)) {
    return treeStore?.getNode(item) ?? undefined;
  }
  return treeStore?.getNodes(item as TreeNodeValue)?.[0];
}

/**
 * 多选状态下展示的标签，index 为该标签在 value 中的下标
 * 选项中不存在的值（如懒加载尚未加载的节点）不会展示标签，因此标签的下标与 value 的下标可能不一致
 */
export function getMultipleTags(cascaderContext: CascaderContextType) {
  const { value, multiple, showAllLevels } = cascaderContext;

  if (!multiple || !Array.isArray(value)) return [];

  return (value as TreeNodeValue[])
    .map((item, index) => {
      const node = getNodeOfValue(item, cascaderContext);
      return { index, label: node && (showAllLevels ? getFullPathLabel(node) : node.label) };
    })
    .filter(({ label }) => !!label);
}

/**
 * 多选状态下选中内容
 * @param isHover
 * @param cascaderContext
 * @returns
 */
export function getMultipleContent(cascaderContext: CascaderContextType) {
  return getMultipleTags(cascaderContext).map(({ label }) => label);
}

/**
 * 面板数据计算方法
 * @param treeNodes
 * @returns
 */
export function getPanels(treeNodes: CascaderContextType['treeNodes']) {
  const panels: TreeNode[][] = [];
  treeNodes.forEach((node: TreeNode) => {
    if (panels[node.level]) {
      panels[node.level].push(node);
    } else {
      panels[node.level] = [node];
    }
  });
  return panels;
}

/**
 * 获取node的全部路径
 * @param node
 * @returns
 */
export function getFullPathLabel(node: TreeNode, separator = '/') {
  return node
    ?.getPath()
    .map((node: TreeNode) => node.label)
    .join(separator);
}

/**
 * treeValue计算方法
 * @param value
 * @returns
 */
export const getTreeValue = (value: CascaderContextType['value']) => {
  let treeValue: TreeNodeValue[] = [];
  if (Array.isArray(value)) {
    if (value.length > 0 && typeof value[0] === 'object') {
      treeValue = (value as TreeOptionData[]).map((val) => val.value);
    } else if (value.length) {
      treeValue = value as TreeNodeValue[];
    }
  } else if (value || value === 0 || typeof value === 'bigint') {
    if (typeof value === 'object') {
      treeValue = [(value as TreeOptionData).value];
    } else {
      treeValue = [value];
    }
  }
  return treeValue;
};

/**
 * 获取用于展开的节点值
 */
export const getExpandValue = (value: CascaderContextType['value'], valueType?: TdCascaderProps['valueType']) => {
  if (valueType === 'full' && Array.isArray(value) && value.length > 0) {
    // valueType='full' 时，value 是完整路径数组
    // 返回最后一个值用于展开
    return value[value.length - 1] as TreeNodeValue;
  }
  const treeValue = getTreeValue(value);
  return treeValue[0];
};

/**
 * 空值校验
 * 补充value为Number时的空值校验逻辑，排除NaN
 * @param value
 * @returns
 */
export function isEmptyValues(value: unknown): boolean {
  if (typeof value === 'bigint') return false;
  if (typeof value === 'number' && !isNaN(value)) return false;
  return isEmpty(value);
}

/**
 * 初始化数据校验
 * @param value
 * @param cascaderContext
 * @returns boolean
 */
export function isValueInvalid(value: CascaderValue, cascaderContext: CascaderContextType) {
  const { multiple, showAllLevels, valueType } = cascaderContext;

  // 多选模式：
  // value 必须是数组
  if (multiple) {
    return !Array.isArray(value);
  }

  // 单选模式：
  // valueType === 'full' 时，使用完整路径数组
  if (valueType === 'full') {
    return !Array.isArray(value);
  }

  // 其它情况默认 value 为非数组
  // 若是数组，仅在 showAllLevels=true 时合法
  if (Array.isArray(value)) {
    return !showAllLevels;
  }

  return false;
}

export const FILTER_INACTIVE_LEVEL = -1;

export function isFilterLevelActive(level: number): boolean {
  return level !== FILTER_INACTIVE_LEVEL;
}

export function isFilterActive(filter: FilterValue | undefined): boolean {
  if (filter === undefined) return false;
  return typeof filter === 'string' ? Boolean(filter.trim()) : true;
}

export function filterOptions(nodes: TreeNode[], filter: FilterValue, panelIndex: number): TreeNode[] {
  if (typeof filter === 'string') {
    const keyword = filter.trim().toLowerCase();
    if (!keyword) return nodes;
    return nodes.filter((node) =>
      String(node.label ?? '')
        .toLowerCase()
        .includes(keyword),
    );
  }
  return nodes.filter((node) => filter(node.data, panelIndex));
}
