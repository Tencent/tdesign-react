import React from 'react';
import { Space, Split } from 'tdesign-react';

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

export default function DirectionSplit() {
  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div
        style={{
          width: '100%',
          height: 220,
          border: '1px solid var(--td-component-border)',
        }}
      >
        <Split>
          <SplitPanel>
            <div style={panelStyle}>Left</div>
          </SplitPanel>
          <SplitPanel>
            <div style={panelStyle}>Right</div>
          </SplitPanel>
        </Split>
      </div>

      <div
        style={{
          width: '100%',
          height: 320,
          border: '1px solid var(--td-component-border)',
        }}
      >
        <Split direction="vertical">
          <SplitPanel defaultSize="40%">
            <div style={panelStyle}>Top</div>
          </SplitPanel>
          <SplitPanel>
            <div style={panelStyle}>Bottom</div>
          </SplitPanel>
        </Split>
      </div>
    </Space>
  );
}
