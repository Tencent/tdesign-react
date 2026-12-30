import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react';
import type { TdBadgePropsBase } from '@tdesign/atomic-shared';
import type { VariantProps } from 'class-variance-authority';
import { forwardRef, useMemo } from 'react';
import { cx } from '@tdesign/atomic-shared';
import { badgeClassMap, badgeVariants } from './badge.variants';

export type TdBadgeProps = TdBadgePropsBase<ReactNode> &
  ComponentPropsWithoutRef<'sup'> &
  VariantProps<typeof badgeVariants>;

export const TBadge = forwardRef<HTMLDivElement, TdBadgeProps>((props, ref) => {
  const {
    count = 0,
    color,
    dot,
    maxCount = 99,
    shape,
    showZero,
    size,
    offset,
    className,
    children,
    ...restProps
  } = props;

  const displayCount = useMemo(() => {
    if (Number.isNaN(Number(count))) return String(count);
    const n = Number(count);
    return n > maxCount ? `${maxCount}+` : String(n);
  }, [count, maxCount]);

  const isHidden = useMemo(() => !dot && !showZero && displayCount === '0', [dot, showZero, displayCount]);

  const supStyle: CSSProperties | undefined =
    color || offset
      ? ({
          ...(color ? { background: color } : {}),
          ...(offset
            ? {
                '--td-badge-offset-x': Number.isNaN(Number(offset[0])) ? String(offset[0]) : `${offset[0]}px`,
                '--td-badge-offset-y': Number.isNaN(Number(offset[1])) ? String(offset[1]) : `${offset[1]}px`,
              }
            : {}),
        } as CSSProperties)
      : undefined;

  return (
    <div ref={ref} data-slot="badge" className={badgeClassMap.wrapper}>
      {children}
      {!isHidden && (
        <sup
          data-slot="badge-indicator"
          className={cx(badgeVariants({ shape, size, dot }), className)}
          {...restProps}
          style={{ ...supStyle, ...restProps.style }}
        >
          {!dot && displayCount}
        </sup>
      )}
    </div>
  );
});

TBadge.displayName = 'TBadge';

export default TBadge;
export const Badge = TBadge;
