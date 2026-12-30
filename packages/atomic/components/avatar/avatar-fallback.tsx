import type { ComponentPropsWithoutRef } from 'react';
import { forwardRef } from 'react';
import { Avatar as RadixAvatar } from 'radix-ui';
import { cx } from '@tdesign/atomic-shared';
import { avatarClassMap } from './avatar.variants';

export type TdAvatarFallbackProps = ComponentPropsWithoutRef<typeof RadixAvatar.Fallback>;

export const TAvatarFallback = forwardRef<HTMLSpanElement, TdAvatarFallbackProps>((props, ref) => {
  const { delayMs = 600, children, className, ...restProps } = props;

  return (
    <RadixAvatar.Fallback
      ref={ref}
      data-slot="avatar-fallback"
      delayMs={delayMs}
      className={cx(avatarClassMap.fallback, className)}
      {...restProps}
    >
      {children}
    </RadixAvatar.Fallback>
  );
});

TAvatarFallback.displayName = 'TAvatarFallback';

export default TAvatarFallback;
