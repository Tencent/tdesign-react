import React from 'react';
import { Table } from 'tdesign-react';

import type { TableProps } from 'tdesign-react';

const data: TableProps['data'] = [];
for (let i = 0; i < 5; i++) {
  data.push({
    index: i + 1,
    applicant: ['贾明', '张三', '王芳'][i % 3],
    channel: ['电子签署', '纸质签署', '纸质签署'][i % 3],
    matters: ['宣传物料制作费用', 'algolia 服务报销', '相关周边制作费', '激励奖品快递费'][i % 4],
    createTime: ['2022-01-01', '2022-02-01', '2022-03-01', '2022-04-01', '2022-05-01'][i % 4],
  });
}

const columns: TableProps['columns'] = [
  { colKey: 'applicant', title: '申请人', width: 100 },
  { colKey: 'channel', title: '签署方式', width: 120 },
  {
    colKey: 'matters',
    title: '申请事项',
    width: 200,
    ellipsis: true,
    resize: { minWidth: 120, maxWidth: 800 },
  },
  { colKey: 'createTime', title: '申请时间', width: 150 },
];

export default function TableResizableIndependent() {
  return (
    <Table
      bordered
      rowKey="index"
      data={data}
      columns={columns}
      // 仅调整当前列的宽度，其余列宽度保持不变
      resizable={{ mode: 'independent' }}
      onColumnResizeChange={({ columnsWidth }) => {
        console.log('onColumnResizeChange', columnsWidth);
      }}
    />
  );
}
