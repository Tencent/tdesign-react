import type { ComponentPropsWithoutRef, CSSProperties } from 'react';
import type { TdAvatarRootPropsBase } from '@tdesign/atomic-shared';
import type { TdAvatarRootContext } from './avatar-root.context';
import { forwardRef, useEffect, useMemo, useState } from 'react';
import { Avatar as RadixAvatar } from 'radix-ui';
import { cx, isCustomAvatarSize } from '@tdesign/atomic-shared';
import { avatarVariants } from './avatar.variants';
import { useTAvatarGroupContext } from './avatar-group.context';
import { TAvatarRootContext } from './avatar-root.context';

export type TdAvatarRootProps = Omit<ComponentPropsWithoutRef<typeof RadixAvatar.Root>, 'onError'> &
  TdAvatarRootPropsBase;

export const TAvatarRoot = forwardRef<HTMLSpanElement, TdAvatarRootProps>((props, ref) => {
  const {
    alt,
    onError,
    hideOnLoadFailed = false,
    size: sizeProp,
    shape = 'circle',
    image,
    imageProps,
    className,
    style,
    children,
    ...restProps
  } = props;

  const tdGroupContext = useTAvatarGroupContext();
  const [hideOnFailed, setHideOnFailed] = useState(false);

  // 图片切换（包括清空）时重置上一次的加载失败状态
  useEffect(() => {
    setHideOnFailed(false);
  }, [image]);

  const avatarSize = sizeProp || tdGroupContext?.size || 'medium';
  const isCustomSize = isCustomAvatarSize(avatarSize);
  const size = isCustomSize ? 'custom' : (avatarSize as 'small' | 'medium' | 'large');

  const localStyle = isCustomSize
    ? ({
        '--local-size': avatarSize,
        '--local-font-size': `${Number.parseInt(avatarSize, 10) / 2}px`,
      } as CSSProperties)
    : undefined;

  const contextValue = useMemo<TdAvatarRootContext>(
    () => ({
      alt,
      onError,
      imageProps,
      hideOnFailed,
      hideOnLoadFailed,
      setHideOnFailed,
    }),
    [alt, onError, hideOnLoadFailed, hideOnFailed, imageProps],
  );

  return (
    <TAvatarRootContext.Provider value={contextValue}>
      <RadixAvatar.Root
        ref={ref}
        data-slot="avatar-root"
        className={cx(avatarVariants({ size, shape }), className)}
        style={{ ...localStyle, ...style }}
        {...restProps}
      >
        {children}
      </RadixAvatar.Root>
    </TAvatarRootContext.Provider>
  );
});

TAvatarRoot.displayName = 'TAvatarRoot';

export default TAvatarRoot;
