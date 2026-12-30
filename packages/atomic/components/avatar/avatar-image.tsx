import type { ComponentPropsWithoutRef, CSSProperties } from 'react';
import { forwardRef, useEffect } from 'react';
import { Avatar as RadixAvatar } from 'radix-ui';
import { cx } from '@tdesign/atomic-shared';
import { avatarClassMap } from './avatar.variants';
import { useTAvatarRootContext } from './avatar-root.context';

export type TdAvatarImageProps = ComponentPropsWithoutRef<typeof RadixAvatar.Image>;

export const TAvatarImage = forwardRef<HTMLImageElement, TdAvatarImageProps>((props, ref) => {
  const { alt, className, src, referrerPolicy, style, onError, ...restProps } = props;
  const context = useTAvatarRootContext();
  const { imageProps, setHideOnFailed } = context;
  const resolvedReferrerPolicy = referrerPolicy ?? imageProps?.referrerpolicy;
  const resolvedStyle: CSSProperties | undefined =
    imageProps?.fit || imageProps?.position || style
      ? {
          ...(imageProps?.fit ? { objectFit: imageProps.fit as CSSProperties['objectFit'] } : {}),
          ...(imageProps?.position ? { objectPosition: imageProps.position } : {}),
          ...style,
        }
      : undefined;

  useEffect(() => {
    setHideOnFailed(false);
  }, [src, setHideOnFailed]);

  if (context.hideOnFailed) return null;

  return (
    <RadixAvatar.Image
      ref={ref}
      data-slot="avatar-image"
      alt={alt || imageProps?.alt || context.alt || ''}
      className={cx(avatarClassMap.image, className)}
      src={src}
      referrerPolicy={resolvedReferrerPolicy}
      style={resolvedStyle}
      {...restProps}
      onError={(event) => {
        setHideOnFailed(context.hideOnLoadFailed);
        onError?.(event);
        context.onError?.({ e: event.nativeEvent });
      }}
    />
  );
});

TAvatarImage.displayName = 'TAvatarImage';

export default TAvatarImage;
