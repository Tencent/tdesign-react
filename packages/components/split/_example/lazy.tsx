import React, { useState } from 'react';
import { Space, Split, Switch } from 'tdesign-react';

const { SplitPanel } = Split;

const panelStyle: React.CSSProperties = {
  display: 'flex',
  boxSizing: 'border-box',
  alignItems: 'center',
  justifyContent: 'center',
  height: '100%',
  color: 'var(--td-text-color-primary)',
  background: 'var(--td-bg-color-container)',
};

export default function LazySplit() {
  const [lazy, setLazy] = useState(true);
  const [status, setStatus] = useState('等待拖拽');
  const [sizes, setSizes] = useState<number[]>([]);

  const updateStatus = (value: number[], text: string) => {
    setStatus(text);
    setSizes(value.map((size) => Math.round(size)));
  };

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Switch value={lazy} onChange={(value) => setLazy(Boolean(value))} />
      <div
        style={{
          width: '100%',
          height: 260,
          border: '1px solid var(--td-component-border)',
        }}
      >
        <Split
          lazy={lazy}
          onResizeStart={(value) => updateStatus(value, '开始拖拽')}
          onResize={(value) => updateStatus(value, '拖拽中')}
          onResizeEnd={(value) => updateStatus(value, '拖拽结束')}
        >
          <SplitPanel>
            <div style={panelStyle}>Panel 1</div>
          </SplitPanel>
          <SplitPanel>
            <div style={panelStyle}>Panel 2</div>
          </SplitPanel>
        </Split>
      </div>
      <div style={{ color: 'var(--td-text-color-secondary)' }}>
        {status}：{sizes.join(' / ') || '-'}
      </div>
    </Space>
  );
}
