import type { ComponentPropsWithoutRef } from 'react';
import { forwardRef } from 'react';
import { cx } from '@tdesign/atomic-shared';
import { spinnerClassMap, spinnerInnerStyle } from './spinner.variants';

export interface TdSpinnerProps extends ComponentPropsWithoutRef<'span'> {
  /** Accessible label read by screen readers */
  label?: string;
}

export const TSpinner = forwardRef<HTMLSpanElement, TdSpinnerProps>((props, ref) => {
  const { label = 'Loading', className, ...restProps } = props;

  return (
    <span
      ref={ref}
      role="status"
      aria-label={label}
      data-slot="spinner"
      className={cx(spinnerClassMap.root, className)}
      {...restProps}
    >
      <span className={spinnerClassMap.inner} style={spinnerInnerStyle} />
    </span>
  );
});

TSpinner.displayName = 'TSpinner';

export default TSpinner;
export const Spinner = TSpinner;
