import React, { useState } from 'react';
import { Space, Table } from 'tdesign-react';

import type { TableProps, TableSort } from 'tdesign-react';

const columns: TableProps['columns'] = [
  {
    colKey: 'name',
    title: '产品名称',
    // 首次点击按升序排列
    sortType: 'asc',
    sorter: (a, b) => a.name.localeCompare(b.name),
  },
  {
    colKey: 'category',
    title: '分类',
    // 未设置 sortType 时，首次点击按升序排列
    sorter: (a, b) => a.category.localeCompare(b.category),
  },
  {
    colKey: 'quantity',
    title: '销量',
    align: 'right',
    // 首次点击按降序排列
    sortType: 'desc',
    sorter: (a, b) => a.quantity - b.quantity,
  },
  { colKey: 'remark', title: '备注' },
];

const initialData: TableProps['data'] = [
  { id: 1, name: 'Phone A', category: '手机', quantity: 320, remark: '主推' },
  { id: 2, name: 'Charger C', category: '配件', quantity: 860, remark: '-' },
  { id: 3, name: 'Phone B', category: '手机', quantity: 150, remark: '新品' },
  { id: 4, name: 'Earphone D', category: '配件', quantity: 540, remark: '-' },
];

export default function TableToggleSort() {
  const [data, setData] = useState(initialData);
  const [sort, setSort] = useState<TableSort>({
    sortBy: 'quantity',
    descending: true,
  });

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <div>排序方式：{JSON.stringify(sort)}</div>
      <Table
        rowKey="id"
        columns={columns}
        data={data}
        sortMode="toggle"
        sort={sort}
        onSortChange={setSort}
        onDataChange={setData}
      />
    </Space>
  );
}
