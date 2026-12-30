import type { ComponentPropsWithoutRef, ElementType, MouseEvent as ReactMouseEvent, ReactNode } from 'react';
import type { TdButtonPropsBase } from '@tdesign/atomic-shared';
import type { VariantProps } from 'class-variance-authority';
import { forwardRef, useCallback, useState } from 'react';
import { Slot } from 'radix-ui';
import { cx, filterForwardedAttrs } from '@tdesign/atomic-shared';
import { useRipple } from '../../shared';
import { Spinner } from '../spinner';
import { buttonVariants, iconOnlySizeMap } from './button.variants';

export type TdButtonProps = Omit<TdButtonPropsBase<ReactNode>, 'content'> &
  Omit<ComponentPropsWithoutRef<'button'>, 'content'> &
  VariantProps<typeof buttonVariants> & {
    /** 按钮内容；children 优先于 content，content 作为兜底 */
    content?: ReactNode;
    /** Whether to merge props with child element using Slot */
    asChild?: boolean;
  };

export const TButton = forwardRef<HTMLButtonElement, TdButtonProps>((props, ref) => {
  const {
    size = 'medium',
    theme: themeProp,
    variant = 'base',
    ghost = false,
    shape = 'rectangle',
    block,
    type = 'button',
    loading,
    disabled,
    children,
    content,
    tag,
    href,
    className,
    asChild,
    icon,
    suffix,
    onClick,
    ...restProps
  } = props;

  const [btnEl, setBtnEl] = useState<HTMLButtonElement | null>(null);

  const setBtnRef = useCallback(
    (node: HTMLButtonElement | null) => {
      setBtnEl(node);
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref],
  );

  useRipple(btnEl);

  const resolvedTag = tag ?? (href ? 'a' : 'button');
  const Comp: ElementType = asChild ? Slot.Root : resolvedTag;
  const isNativeButton = !asChild && resolvedTag === 'button';
  const isDisabledLike = Boolean(disabled || loading);
  const shouldInterceptClick = !isNativeButton && isDisabledLike;
  const contentNode = children ?? content;
  const iconOnly = !contentNode && !!icon;
  const theme = themeProp ?? (variant === 'base' ? 'primary' : 'default');
  const iconOnlyClass = iconOnly && iconOnlySizeMap[size];
  const onClickHandler = shouldInterceptClick
    ? (event: ReactMouseEvent<HTMLElement>) => {
        event.preventDefault();
        event.stopPropagation();
      }
    : onClick;
  const forwardedProps = filterForwardedAttrs(restProps, {
    disabled: shouldInterceptClick,
    omitClassName: true,
  });

  return (
    <Comp
      type={isNativeButton ? type : undefined}
      ref={setBtnRef}
      data-slot="button"
      href={isNativeButton ? undefined : href}
      disabled={isNativeButton ? isDisabledLike : undefined}
      aria-disabled={!isNativeButton && isDisabledLike ? 'true' : undefined}
      tabIndex={!isNativeButton && isDisabledLike ? -1 : undefined}
      onClick={onClickHandler}
      className={cx(buttonVariants({ variant, size, ghost, theme, shape, block }), iconOnlyClass, className)}
      {...forwardedProps}
    >
      {loading ? <Spinner className="text-current" /> : icon}
      <Slot.Slottable>{contentNode}</Slot.Slottable>
      {suffix}
    </Comp>
  );
});

TButton.displayName = 'TButton';

export default TButton;
export const Button = TButton;
