import React from 'react';
import classNames from 'classnames';

import useConfig from '../hooks/useConfig';
import useDefaultProps from '../hooks/useDefaultProps';
import { splitPanelDefaultProps } from './defaultProps';

import type { StyledProps } from '../common';
import type { TdSplitPanelProps } from './type';

export interface SplitPanelProps extends TdSplitPanelProps, StyledProps {
  children?: React.ReactNode;
}

const SplitPanel: React.FC<SplitPanelProps> = (props) => {
  const { className, style, children } = useDefaultProps<SplitPanelProps>(props, splitPanelDefaultProps);
  const { classPrefix } = useConfig();

  return (
    <div className={classNames(`${classPrefix}-split__panel`, className)} style={style}>
      {children}
    </div>
  );
};

SplitPanel.displayName = 'SplitPanel';

export default SplitPanel;
