import React from 'react';
import { Split } from 'tdesign-react';

const { SplitPanel } = Split;

const panelStyle: React.CSSProperties = {
  display: 'flex',
  boxSizing: 'border-box',
  alignItems: 'center',
  justifyContent: 'center',
  height: '100%',
  padding: 24,
  color: 'var(--td-text-color-primary)',
  background: 'var(--td-bg-color-container)',
};

export default function BaseSplit() {
  return (
    <div
      style={{
        width: '100%',
        height: 280,
        border: '1px solid var(--td-component-border)',
      }}
    >
      <Split>
        <SplitPanel>
          <div style={panelStyle}>Panel 1</div>
        </SplitPanel>
        <SplitPanel>
          <div style={panelStyle}>Panel 2</div>
        </SplitPanel>
      </Split>
    </div>
  );
}
