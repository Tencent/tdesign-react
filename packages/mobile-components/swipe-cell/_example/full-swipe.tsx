import React from 'react';
import { Cell, SwipeCell, Toast } from 'tdesign-mobile-react';

import type { SwipeActionItem } from 'tdesign-mobile-react';

const DemoBlock = ({
  summary,
  style,
  children,
}: {
  summary?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) => (
  <div className="tdesign-mobile-demo-block tdesign-mobile-demo-block_subtitle" style={style}>
    {summary && (
      <div className="tdesign-mobile-demo-block__header">
        <p className="tdesign-mobile-demo-block__summary tdesign-mobile-demo-block_subtitle">{summary}</p>
      </div>
    )}
    <div className="tdesign-mobile-demo-block__slot">{children}</div>
  </div>
);

export default function Demo() {
  const handleClick = (message: string) => {
    Toast({
      message,
    });
  };

  const singleAction: SwipeActionItem[] = [
    {
      text: '删除',
      className: 'btn delete-btn',
      onClick: () => handleClick('删除'),
    },
  ];

  const multiActions: SwipeActionItem[] = [
    {
      text: '收藏',
      className: 'btn favor-btn',
      onClick: () => handleClick('收藏'),
    },
    {
      text: '删除',
      className: 'btn delete-btn',
      onClick: () => handleClick('删除'),
    },
  ];

  const slotSingle = (
    <div className="btn delete-btn" onClick={() => handleClick('删除')}>
      删除
    </div>
  );

  const slotMulti = (
    <>
      <div className="btn favor-btn" onClick={() => handleClick('收藏')}>
        收藏
      </div>
      <div className="btn edit-btn" onClick={() => handleClick('编辑')}>
        编辑
      </div>
      <div className="btn delete-btn" onClick={() => handleClick('删除')}>
        删除
      </div>
    </>
  );

  return (
    <DemoBlock summary="滑动到底自动执行操作">
      <SwipeCell
        fullSwipe
        left={singleAction}
        right={singleAction}
        content={<Cell title="左右滑到底删除" note="数组 · 单操作项" />}
      />

      <SwipeCell
        fullSwipe
        left={multiActions}
        right={multiActions}
        style={{ marginTop: '16px' }}
        content={<Cell title="左右滑到底删除（最外侧项）" note="数组 · 多操作项" />}
      />

      <SwipeCell
        fullSwipe
        left={slotSingle}
        right={slotSingle}
        style={{ marginTop: '16px' }}
        content={<Cell title="左右滑到底删除" note="插槽 · 单操作项" />}
      />

      <SwipeCell
        fullSwipe
        left={slotMulti}
        right={slotMulti}
        style={{ marginTop: '16px' }}
        content={<Cell title="左右滑到底删除（最外侧项）" note="插槽 · 多操作项" />}
      />
    </DemoBlock>
  );
}
