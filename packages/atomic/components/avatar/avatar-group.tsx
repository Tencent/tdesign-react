import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import type { TdAvatarGroupPropsBase } from '@tdesign/atomic-shared';
import type { TdAvatarGroupContext } from './avatar-group.context';
import { cloneElement, forwardRef, Fragment, isValidElement, useMemo } from 'react';
import { cx } from '@tdesign/atomic-shared';
import TAvatar from './avatar';
import { avatarGroupVariants } from './avatar.variants';
import { TAvatarGroupContext } from './avatar-group.context';

export interface TdAvatarGroupProps extends HTMLAttributes<HTMLDivElement>, TdAvatarGroupPropsBase<ReactNode> {}

export const TAvatarGroup = forwardRef<HTMLDivElement, TdAvatarGroupProps>((props, ref) => {
  const {
    size = 'medium',
    max = Infinity,
    cascading = 'right-up',
    collapseAvatar,
    className,
    children,
    ...restProps
  } = props;
  const childrenArray = useMemo(() => {
    if (!children) return [];
    const flatten = (child: ReactNode): ReactNode[] => {
      if (Array.isArray(child)) {
        return child.flatMap(flatten);
      }
      if (!isValidElement(child)) return [];
      if (child.type === Fragment || Array.isArray((child.props as { children?: ReactNode }).children)) {
        return flatten((child.props as { children?: ReactNode }).children);
      }
      return [child];
    };
    return flatten(children);
  }, [children]);

  const avatarsToRender = useMemo(() => {
    if (childrenArray.length > max) {
      return [
        ...childrenArray.slice(0, max),
        <TAvatar key={`collapse-${max}`} size={size} content={collapseAvatar ?? `+${childrenArray.length - max}`} />,
      ];
    }
    return childrenArray;
  }, [childrenArray, max, collapseAvatar, size]);

  const avatarsWithStyle = useMemo(() => {
    return avatarsToRender.map((child, index) => {
      if (isValidElement<{ style?: CSSProperties }>(child)) {
        const childStyle = typeof child.props.style === 'object' && child.props.style !== null ? child.props.style : {};
        return cloneElement(child, {
          key: child.key ?? index,
          style: {
            '--local-index': avatarsToRender.length - index,
            ...childStyle,
          } as CSSProperties & { '--local-index': number },
        });
      }
      return child;
    });
  }, [avatarsToRender]);

  const contextValue = useMemo<TdAvatarGroupContext>(() => ({ size }), [size]);

  return (
    <div
      ref={ref}
      data-slot="avatar-group"
      className={cx(avatarGroupVariants({ cascading }), className)}
      {...restProps}
    >
      <TAvatarGroupContext.Provider value={contextValue}>
        {max > 0 ? avatarsWithStyle : children}
      </TAvatarGroupContext.Provider>
    </div>
  );
});

TAvatarGroup.displayName = 'TAvatarGroup';

export default TAvatarGroup;
