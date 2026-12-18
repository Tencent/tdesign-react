import React from 'react';
import { Split } from 'tdesign-react';

const { SplitPanel } = Split;

const panelStyle: React.CSSProperties = {
  display: 'flex',
  boxSizing: 'border-box',
  flexDirection: 'column',
  gap: 8,
  alignItems: 'center',
  justifyContent: 'center',
  height: '100%',
  padding: 16,
  color: 'var(--td-text-color-primary)',
  textAlign: 'center',
  background: 'var(--td-bg-color-container)',
};

const descStyle: React.CSSProperties = {
  color: 'var(--td-text-color-secondary)',
};

export default function LimitSplit() {
  return (
    <div
      style={{
        width: '100%',
        height: 280,
        border: '1px solid var(--td-component-border)',
      }}
    >
      <Split panelSize={{ min: 100 }}>
        <SplitPanel defaultSize="30%" min={160} max="50%">
          <div style={panelStyle}>
            <strong>Resizable</strong>
            <span style={descStyle}>min: 160px, max: 50%</span>
          </div>
        </SplitPanel>
        <SplitPanel>
          <div style={panelStyle}>Resizable</div>
        </SplitPanel>
        <SplitPanel resizable={false} defaultSize="25%">
          <div style={panelStyle}>
            <strong>Fixed</strong>
            <span style={descStyle}>resizable: false</span>
          </div>
        </SplitPanel>
      </Split>
    </div>
  );
}
