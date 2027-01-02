import React from 'react';
import classNames from 'classnames';

import useConfig from '../../hooks/useConfig';

interface Props {
  pause: boolean;
  duration: number;
  reverse: boolean;
}

const Gradient: React.FC<Props> = (props) => {
  const { pause, duration, reverse } = props;
  const { classPrefix } = useConfig();

  return (
    <div
      style={
        pause
          ? { animation: 'none' }
          : {
              animation: `t-spin ${duration / 1000}s linear infinite`,
              animationDirection: `${reverse ? 'reverse' : 'normal'}`,
            }
      }
      className={classNames(`${classPrefix}-loading__gradient`, `${classPrefix}-icon-loading`)}
    ></div>
  );
};

export default Gradient;
