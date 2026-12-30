import type { ComponentPropsWithoutRef, CSSProperties, MouseEvent, ReactNode } from 'react';
import type { TdTagPropsBase } from '@tdesign/atomic-shared';
import { forwardRef } from 'react';
import { CloseIcon } from 'tdesign-icons-react';
import { cx, getTagColorStyle, normalizeUnit } from '@tdesign/atomic-shared';
import { tagClassMap, tagCloseVariants, tagVariants } from './tag.variants';

export interface TdTagProps
  extends TdTagPropsBase<ReactNode>, Omit<ComponentPropsWithoutRef<'div'>, 'content' | 'onClick'> {
  renderIcon?: (props: { className: string; 'data-slot': string }) => ReactNode;
}

export const TTag = forwardRef<HTMLDivElement, TdTagProps>((props, ref) => {
  const {
    theme,
    variant,
    shape,
    size,
    closable,
    disabled,
    icon,
    maxWidth,
    color,
    content,
    children,
    onClick,
    onClose,
    className,
    renderIcon,
    ...restProps
  } = props;

  const tagContent = content ?? children;

  const textStyle: CSSProperties | undefined = maxWidth ? { maxWidth: normalizeUnit(maxWidth) } : undefined;

  function handleClick(e: MouseEvent<HTMLDivElement>) {
    if (disabled) return;
    onClick?.({ e: e.nativeEvent });
  }

  return (
    <div
      ref={ref}
      data-slot="tag"
      data-disabled={disabled ? '' : undefined}
      className={cx(tagVariants({ theme, variant, shape, size, disabled }), className)}
      style={getTagColorStyle(color, variant)}
      onClick={handleClick}
      {...restProps}
    >
      {renderIcon
        ? renderIcon({ className: tagClassMap.icon, 'data-slot': 'tag-icon' })
        : icon && (
            <span data-slot="tag-icon" className={tagClassMap.icon}>
              {icon}
            </span>
          )}
      <span
        data-slot="tag-content"
        className={maxWidth ? tagClassMap.contentTruncate : tagClassMap.content}
        style={textStyle}
      >
        {tagContent}
      </span>
      {closable && !disabled && (
        <CloseIcon
          data-slot="tag-close"
          className={cx(tagClassMap.close, tagCloseVariants({ theme, variant }))}
          onPointerDown={(e: MouseEvent) => {
            e.stopPropagation();
            e.nativeEvent.stopPropagation();
          }}
          onMouseDown={(e: MouseEvent) => {
            e.stopPropagation();
            e.nativeEvent.stopPropagation();
          }}
          onClick={(e: MouseEvent) => {
            e.stopPropagation();
            e.nativeEvent.stopPropagation();
            onClose?.({ e: e.nativeEvent });
          }}
        />
      )}
    </div>
  );
});

TTag.displayName = 'TTag';

export default TTag;
