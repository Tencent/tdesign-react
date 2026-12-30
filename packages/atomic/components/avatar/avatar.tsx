import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react';
import type { TdAvatarPropsBase } from '@tdesign/atomic-shared';
import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import { useElementSize } from '@reactuses/core';
import { isString } from '@tdesign/atomic-shared';
import { avatarClassMap } from './avatar.variants';
import AvatarImage from './avatar-image';
import { TAvatarRoot } from './avatar-root';
import { TAvatarRootContext } from './avatar-root.context';

export type TdAvatarProps = Omit<ComponentPropsWithoutRef<'span'>, 'content' | 'onError'> &
  TdAvatarPropsBase<ReactNode>;

const doubleGap = 8;

export const TAvatar = forwardRef<HTMLSpanElement, TdAvatarProps>((props, ref) => {
  const {
    size,
    shape = 'circle',
    image,
    content,
    default: defaultContent,
    icon,
    hideOnLoadFailed = false,
    onError,
    alt,
    imageProps,
    className,
    children,
    style,
    ...restProps
  } = props;

  const [hideOnFailed, setHideOnFailed] = useState(false);
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const childRef = useRef<HTMLElement | null>(null);

  const [rootWidth] = useElementSize(rootRef);
  const [childWidth] = useElementSize(childRef);

  // 图片切换（包括清空）时重置上一次的加载失败状态
  useEffect(() => {
    setHideOnFailed(false);
  }, [image]);

  const scale = useMemo(() => {
    if (!rootWidth || !childWidth) return 1;
    return childWidth > rootWidth - doubleGap ? (rootWidth - doubleGap) / childWidth : 1;
  }, [rootWidth, childWidth]);

  const localStyle = {
    '--local-scale': scale,
  } as CSSProperties;

  const contextValue = useMemo(
    () => ({
      alt,
      onError,
      imageProps,
      hideOnFailed,
      hideOnLoadFailed,
      setHideOnFailed,
    }),
    [alt, onError, imageProps, hideOnFailed, hideOnLoadFailed],
  );

  const contentOrDefault = content ?? defaultContent;

  const renderContent = () => {
    if (children) return children;

    if (image && !hideOnFailed) {
      return <AvatarImage src={image} />;
    }

    if (contentOrDefault) {
      if (isString(contentOrDefault)) {
        return (
          <span ref={childRef} className={avatarClassMap.content}>
            {contentOrDefault}
          </span>
        );
      }
      return <div className={avatarClassMap.content}>{contentOrDefault}</div>;
    }

    return icon ?? null;
  };

  return (
    <TAvatarRoot
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      }}
      className={className}
      style={{ ...style, ...localStyle }}
      size={size}
      shape={shape}
      alt={alt}
      onError={onError}
      imageProps={imageProps}
      hideOnLoadFailed={hideOnLoadFailed}
      {...restProps}
    >
      <TAvatarRootContext.Provider value={contextValue}>{renderContent()}</TAvatarRootContext.Provider>
    </TAvatarRoot>
  );
});

TAvatar.displayName = 'TAvatar';

export default TAvatar;
