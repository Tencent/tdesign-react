import type { ComponentPropsWithoutRef, MouseEvent as ReactMouseEvent, ReactNode } from 'react';
import type { TdLinkPropsBase } from '@tdesign/atomic-shared';
import type { VariantProps } from 'class-variance-authority';
import { forwardRef } from 'react';
import { Slot } from 'radix-ui';
import { cx, filterForwardedAttrs, mergeRelForTargetBlank } from '@tdesign/atomic-shared';
import { linkClassMap, linkVariants } from './link.variants';

export type TdLinkProps = TdLinkPropsBase<ReactNode> &
  Omit<ComponentPropsWithoutRef<'a'>, 'content'> &
  VariantProps<typeof linkVariants> & {
    /** Whether to merge props with child element using Slot */
    asChild?: boolean;
  };

export const TLink = forwardRef<HTMLAnchorElement, TdLinkProps>((props, ref) => {
  const {
    theme = 'default',
    size = 'medium',
    hover = 'underline',
    underline = false,
    disabled = false,
    href = '',
    target,
    rel,
    download,
    children,
    className,
    asChild,
    prefixIcon,
    suffixIcon,
    content,
    ...restProps
  } = props;
  const Comp = asChild ? Slot.Root : 'a';

  function handleClick(e: ReactMouseEvent<HTMLAnchorElement>) {
    if (disabled) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    props.onClick?.(e);
  }

  const forwardedProps = filterForwardedAttrs(restProps, {
    disabled,
    omitClassName: true,
  });

  return (
    <Comp
      ref={ref}
      href={disabled ? undefined : href || undefined}
      target={target || undefined}
      rel={mergeRelForTargetBlank(target, rel)}
      download={download || undefined}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : undefined}
      data-slot="link"
      data-disabled={disabled || undefined}
      className={cx(linkVariants({ theme, size, hover, underline }), className)}
      {...forwardedProps}
      onClick={handleClick}
    >
      {prefixIcon && <span className={linkClassMap.iconWrapper}>{prefixIcon}</span>}
      <Slot.Slottable>{children ?? content}</Slot.Slottable>
      {suffixIcon && <span className={linkClassMap.iconWrapper}>{suffixIcon}</span>}
    </Comp>
  );
});

TLink.displayName = 'TLink';

export default TLink;
export const Link = TLink;
