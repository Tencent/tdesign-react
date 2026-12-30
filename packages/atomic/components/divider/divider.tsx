import type { ComponentPropsWithoutRef } from 'react';
import type { TdDividerPropsBase } from '@tdesign/atomic-shared';
import { forwardRef } from 'react';
import { Separator } from 'radix-ui';
import { cx, normalizeUnit } from '@tdesign/atomic-shared';
import { dividerClassMap, dividerVariants } from './divider.variants';

export interface TdDividerProps
  extends TdDividerPropsBase, Omit<ComponentPropsWithoutRef<typeof Separator.Root>, 'orientation'> {
  /** 间距大小 */
  size?: string | number;
}

export const TDivider = forwardRef<HTMLDivElement, TdDividerProps>((props, ref) => {
  const { align, dashed, layout, size, className, style, children, ...restProps } = props;
  const marginStyle = size
    ? {
        margin: layout === 'vertical' ? `0 ${normalizeUnit(size)}` : `${normalizeUnit(size)} 0`,
      }
    : undefined;
  return (
    <Separator.Root
      data-slot="divider"
      ref={ref}
      className={cx(dividerVariants({ align, dashed, layout }), className)}
      style={marginStyle ? { ...marginStyle, ...style } : style}
      {...restProps}
      orientation={layout === 'vertical' ? 'vertical' : 'horizontal'}
    >
      {children && <div className={dividerClassMap.content}>{children}</div>}
    </Separator.Root>
  );
});

TDivider.displayName = 'TDivider';

export default TDivider;
export const Divider = TDivider;
