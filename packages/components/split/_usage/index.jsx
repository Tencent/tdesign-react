/**
 *  该脚本为自动生成，如有需要请在 /script/generate-usage.js 中调整
 */

// @ts-nocheck
import React, { useState, useEffect, useMemo } from 'react';
import BaseUsage, { useConfigChange, usePanelChange } from '@tdesign/react-site/src/components/BaseUsage';
import jsxToString from 'react-element-to-jsx-string';

import { Split } from 'tdesign-react';
import configProps from './props.json';

export default function Usage() {
  const [configList, setConfigList] = useState(configProps);

  const { changedProps, onConfigChange } = useConfigChange(configList);

  const panelList = [{ label: 'split', value: 'split' }];

  const { panel, onPanelChange } = usePanelChange(panelList);

  const [renderComp, setRenderComp] = useState();
  const panelStyle = {
    display: 'flex',
    boxSizing: 'border-box',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: 'var(--td-text-color-primary)',
    background: 'var(--td-bg-color-container)',
  };

  useEffect(() => {
    setRenderComp(
      <div
        style={{
          width: 600,
          maxWidth: '100%',
          height: 200,
          border: '1px solid var(--td-component-border)',
        }}
      >
        <Split {...changedProps}>
          <Split.SplitPanel>
            <div style={panelStyle}>Panel 1</div>
          </Split.SplitPanel>
          <Split.SplitPanel>
            <div style={panelStyle}>Panel 2</div>
          </Split.SplitPanel>
        </Split>
      </div>,
    );
  }, [changedProps]);

  const jsxStr = useMemo(() => {
    if (!renderComp) return '';
    return jsxToString(renderComp);
  }, [renderComp]);

  return (
    <BaseUsage
      code={jsxStr}
      panelList={panelList}
      configList={configList}
      onPanelChange={onPanelChange}
      onConfigChange={onConfigChange}
    >
      {renderComp}
    </BaseUsage>
  );
}
