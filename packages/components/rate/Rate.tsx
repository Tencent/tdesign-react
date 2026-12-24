import React, { useState } from 'react';
import classNames from 'classnames';
import { StarFilledIcon as TdStarFilledIcon } from 'tdesign-icons-react';

import useConfig from '../hooks/useConfig';
import useControlled from '../hooks/useControlled';
import useDefaultProps from '../hooks/useDefaultProps';
import useGlobalIcon from '../hooks/useGlobalIcon';
import { useLocaleReceiver } from '../locale/LocalReceiver';
import { TooltipLite } from '../tooltip';
import { rateDefaultProps } from './defaultProps';

import type { StyledProps } from '../common';
import type { TdRateProps } from './type';

export interface RateProps extends TdRateProps, StyledProps {}

interface RateIconProps {
  icon: React.ReactNode;
  color: string;
  size: string;
}

// 评分图标
// fix: 2550
const RateIcon: React.FC<RateIconProps> = ({ icon, ...props }) => {
  const { StarFilledIcon } = useGlobalIcon({ StarFilledIcon: TdStarFilledIcon });
  if (React.isValidElement(icon)) {
    return React.cloneElement(icon, props);
  }
  return <StarFilledIcon {...props} />;
};

const Rate = React.forwardRef<HTMLDivElement, RateProps>((originalProps, ref) => {
  const props = useDefaultProps<RateProps>(originalProps, rateDefaultProps);

  const { allowHalf, color, count, disabled, gap, showText, size, icon, className, style, onChange, texts, clearable } =
    props;
  const [locale, t] = useLocaleReceiver('rate');

  const displayTexts = texts.length ? texts : t(locale.rateText);

  const { classPrefix } = useConfig();
  const [starValue, setStarValue] = useControlled(props, 'value', onChange);

  const [hoverValue, setHoverValue] = useState<number | undefined>(undefined);
  const displayValue = hoverValue || starValue;
  const displayText = displayTexts[Math.ceil(displayValue) - 1];

  const rootRef = React.useRef<HTMLUListElement>(null);

  const activeColor = Array.isArray(color) ? color[0] : color;
  const defaultColor = Array.isArray(color) ? color[1] : 'var(--td-bg-color-component)';

  const getStarValue = (event: React.MouseEvent<HTMLLIElement, globalThis.MouseEvent>, index: number) => {
    if (allowHalf) {
      const rootNode = rootRef.current;
      const { left } = rootNode.getBoundingClientRect();
      const firstStar = rootNode.firstChild as HTMLElement;
      const { width } = firstStar.getBoundingClientRect();
      const { clientX } = event;
      const starMiddle = width * (index - 0.5) + gap * (index - 1);
      if (clientX - left >= starMiddle) {
        return index;
      }
      if (clientX - left < starMiddle) {
        return index - 0.5;
      }
    }

    return index;
  };

  const mouseEnterHandler = (event: React.MouseEvent<HTMLLIElement, globalThis.MouseEvent>, index: number) => {
    if (disabled) {
      return;
    }
    setHoverValue(getStarValue(event, index));
  };

  const mouseLeaveHandler = () => {
    if (disabled) {
      return;
    }
    setHoverValue(undefined);
  };

  const clickHandler = (event: React.MouseEvent<HTMLLIElement, globalThis.MouseEvent>, index: number) => {
    if (disabled) {
      return;
    }

    let value = getStarValue(event, index);
    if (clearable && value === starValue) {
      value = 0;
      setHoverValue(undefined);
    }

    setStarValue(value);
  };

  const getStarCls = (index: number) => {
    if (allowHalf && index + 0.5 === displayValue) {
      return `${classPrefix}-rate__item--half`;
    }
    if (index >= displayValue) {
      return '';
    }
    if (index < displayValue) {
      return `${classPrefix}-rate__item--full`;
    }
  };

  return (
    <div
      ref={ref}
      style={style}
      className={classNames(`${classPrefix}-rate`, className)}
      onMouseLeave={mouseLeaveHandler}
    >
      <ul className={`${classPrefix}-rate__list`} style={{ gap }} ref={rootRef}>
        {[...Array(count)].map((_, index) => (
          <li
            key={index}
            className={classNames(`${classPrefix}-rate__item`, getStarCls(index))}
            onClick={(event) => clickHandler(event, index + 1)}
            onMouseMove={(event) => mouseEnterHandler(event, index + 1)}
          >
            {showText ? (
              <TooltipLite key={index} content={displayText}>
                <div className={`${classPrefix}-rate__star-top`}>
                  <RateIcon size={size} color={activeColor} icon={icon} />
                </div>
                <div className={`${classPrefix}-rate__star-bottom`}>
                  <RateIcon size={size} color={defaultColor} icon={icon} />
                </div>
              </TooltipLite>
            ) : (
              <>
                <div className={`${classPrefix}-rate__star-top`}>
                  <RateIcon size={size} color={activeColor} icon={icon} />
                </div>
                <div className={`${classPrefix}-rate__star-bottom`}>
                  <RateIcon size={size} color={defaultColor} icon={icon} />
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
      {showText && <div className={`${classPrefix}-rate__text`}>{displayText}</div>}
    </div>
  );
});

Rate.displayName = 'Rate';

export default Rate;
