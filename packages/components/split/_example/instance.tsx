import React, { useRef, useState } from 'react';
import { Button, Space, Split } from 'tdesign-react';

import type { SplitInstanceFunctions } from 'tdesign-react';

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

export default function InstanceSplit() {
  const splitRef = useRef<SplitInstanceFunctions>(null);
  const [currentSizes, setCurrentSizes] = useState<number[]>([]);

  const readSizes = () => {
    setCurrentSizes(splitRef.current?.getSizes?.().map((size) => Math.round(size)) || []);
  };
  const setEqualSizes = () => {
    splitRef.current?.setSizes?.(['33.33%', '33.33%', 'auto']);
    readSizes();
  };
  const setCustomSizes = () => {
    splitRef.current?.setSizes?.(['25%', 'auto', 180]);
    readSizes();
  };
  const reset = () => {
    splitRef.current?.reset?.();
    readSizes();
  };

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Space>
        <Button variant="outline" onClick={setEqualSizes}>
          Equal sizes
        </Button>
        <Button variant="outline" onClick={setCustomSizes}>
          25% / auto / 180px
        </Button>
        <Button variant="outline" onClick={reset}>
          Reset
        </Button>
        <Button variant="text" onClick={readSizes}>
          Get sizes
        </Button>
      </Space>

      <div
        style={{
          width: '100%',
          height: 280,
          border: '1px solid var(--td-component-border)',
        }}
      >
        <Split ref={splitRef}>
          <SplitPanel defaultSize="30%">
            <div style={panelStyle}>Panel 1</div>
          </SplitPanel>
          <SplitPanel>
            <div style={panelStyle}>Panel 2</div>
          </SplitPanel>
          <SplitPanel defaultSize="180">
            <div style={panelStyle}>Panel 3</div>
          </SplitPanel>
        </Split>
      </div>
      <div style={{ color: 'var(--td-text-color-secondary)' }}>Current sizes: {currentSizes.join(' / ') || '-'}</div>
    </Space>
  );
}
