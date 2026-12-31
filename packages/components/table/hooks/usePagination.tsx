import React, { useCallback, useEffect, useRef, useState } from 'react';

import useConfig from '../../hooks/useConfig';
import Pagination from '../../pagination';
import {
  getLocalPaginatedData,
  getPaginationCurrent,
  getPaginationPageSize,
  isControlledPagination,
  resolvePageCurrent,
  resolvePaginationPageInfo,
  TABLE_DEFAULT_PAGE_CURRENT,
  TABLE_DEFAULT_PAGE_SIZE,
} from '../utils';

import type { PageInfo, PaginationProps } from '../../pagination';
import type { TableRowData, TdBaseTableProps } from '../type';

// 表头全选和表体使用同一页数据，不受虚拟滚动可见范围的影响
export const PageRowsContext = React.createContext<TableRowData[]>([]);

/**
 * 分页功能：
 * 远程数据排序受控、远程数据排序非受控、本地数据排序受控、本地数据排序非受控
 */
export default function usePagination(props: TdBaseTableProps, tableContentRef: React.RefObject<HTMLDivElement>) {
  const { pagination, data, disableDataPage } = props;
  const { classPrefix } = useConfig();

  const [innerPagination, setInnerPagination] = useState<PaginationProps>(props.pagination);
  const [dataSource, setDataSource] = useState<TableRowData[]>([]);
  const [isPaginateData, setIsPaginateData] = useState(false);

  // 记录首次启用时的默认值或用户选择的分页，数据缩减时保留原页码
  const changedPageInfoRef = useRef<Pick<PageInfo, 'current' | 'pageSize'>>(null);
  const remoteRef = useRef(false);

  const hasPagination = Boolean(pagination);
  const isControlled = isControlledPagination(pagination);

  const calculatePaginatedData = useCallback(
    (current = TABLE_DEFAULT_PAGE_CURRENT, pageSize = TABLE_DEFAULT_PAGE_SIZE) => {
      // data 数据数量超出分页大小时，则自动启动本地数据分页
      return getLocalPaginatedData(data, current, pageSize, {
        disableDataPage: disableDataPage || remoteRef.current,
      });
    },
    [data, disableDataPage],
  );

  const updateDataSourceAndPaginate = useCallback(
    (current = TABLE_DEFAULT_PAGE_CURRENT, pageSize = TABLE_DEFAULT_PAGE_SIZE) => {
      const { newData, shouldPaginate } = calculatePaginatedData(current, pageSize);
      setIsPaginateData(shouldPaginate);
      setDataSource(newData);
      return newData;
    },
    [calculatePaginatedData],
  );

  useEffect(() => {
    if (!pagination || isControlled) remoteRef.current = false;
    if (!pagination) {
      setInnerPagination(undefined);
      setIsPaginateData(false);
    }
  }, [pagination, isControlled]);

  // 受控情况
  useEffect(() => {
    if (!pagination || !isControlled) return;
    const current = getPaginationCurrent(pagination, true);
    const pageSize = getPaginationPageSize(pagination, true);
    updateDataSourceAndPaginate(current, pageSize);
    setInnerPagination({ current, pageSize });
  }, [pagination, isControlled, updateDataSourceAndPaginate]);

  // 非受控情况
  useEffect(() => {
    if (!pagination || isControlled) return;
    changedPageInfoRef.current ??= resolvePaginationPageInfo(pagination);

    const requested = changedPageInfoRef.current;
    const pageSize = pagination.pageSize ?? requested.pageSize;

    // 缩小每页条数后，接口返回前的旧数据可能超过一页，仍按远程分页处理
    const isRemote =
      !disableDataPage && data.length < pagination.total && (remoteRef.current || data.length <= pageSize);
    // 远程分页时，收到非空数据设置标记，空数据沿用上次的标记
    remoteRef.current = isRemote && (remoteRef.current || data.length > 0);

    const current =
      disableDataPage || isRemote ? requested.current : resolvePageCurrent(requested.current, pageSize, data.length);
    updateDataSourceAndPaginate(current, pageSize);
    setInnerPagination({ current, pageSize });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPagination, isControlled, pagination?.total, pagination?.pageSize, updateDataSourceAndPaginate]);

  const renderPagination = () => {
    if (!pagination) return null;
    // 非受控时，分页器与表格使用同一份页码
    const pageProps: PaginationProps = isControlled
      ? {}
      : {
          current: innerPagination?.current ?? getPaginationCurrent(pagination, false),
          pageSize: pagination.pageSize ?? innerPagination?.pageSize ?? getPaginationPageSize(pagination, false),
        };
    return (
      <div className={`${classPrefix}-table__pagination`}>
        <Pagination
          {...pagination}
          {...pageProps}
          onChange={(pageInfo: PageInfo) => {
            props.pagination?.onChange?.(pageInfo);
            if (isControlled || (pagination.pageSize !== undefined && pagination.pageSize !== pageInfo.pageSize)) {
              const { newData } = calculatePaginatedData(pageInfo.current, pageInfo.pageSize);
              props.onPageChange?.(pageInfo, newData);
            } else {
              changedPageInfoRef.current = pageInfo;
              setInnerPagination(pageInfo);
              const newData = updateDataSourceAndPaginate(pageInfo.current, pageInfo.pageSize);
              props.onPageChange?.(pageInfo, newData);
            }

            // 当切换分页时，内容区域滚动到顶部
            const ref = tableContentRef.current;
            if (ref.scrollTo) {
              ref.scrollTo({ top: 0, left: 0 });
            } else {
              // 兼容测试环境或旧浏览器
              ref.scrollTop = 0;
              ref.scrollLeft = 0;
            }
          }}
        />
      </div>
    );
  };

  return {
    isPaginateData,
    dataSource,
    innerPagination,
    renderPagination,
  };
}
