import type { ComponentPropsWithoutRef, KeyboardEvent, ReactNode } from 'react';
import type { TdTagCheckChangeContext, TdTagCheckPropsBase } from '@tdesign/atomic-shared';
import { forwardRef, useState } from 'react';
import { TTag } from './tag';
import { useTagCheckGroupContext } from './tag-check-group.context';

export interface TdTagCheckProps
  extends
    TdTagCheckPropsBase<ReactNode>,
    Omit<ComponentPropsWithoutRef<'div'>, keyof TdTagCheckPropsBase<ReactNode> | 'onChange'> {
  /** 标签唯一标识，一般用于标签组场景 */
  value?: string | number;
  /** 选中状态变化时触发 */
  onChange?: (checked: boolean, context: TdTagCheckChangeContext) => void;
}

export const TTagCheck = forwardRef<HTMLDivElement, TdTagCheckProps>((props, ref) => {
  const {
    checked: controlledChecked,
    defaultChecked = false,
    disabled,
    size,
    content,
    checkedProps,
    uncheckedProps,
    onChange,
    onClick,
    children,
    value,
    ...restProps
  } = props;

  const tagCheckGroupCtx = useTagCheckGroupContext();

  const isControlled = controlledChecked !== undefined;
  const [internalChecked, setInternalChecked] = useState(defaultChecked);

  const checked = (() => {
    if (tagCheckGroupCtx && value !== undefined) {
      return tagCheckGroupCtx.getCheckedValues().map(String).includes(String(value));
    }
    return isControlled ? controlledChecked : internalChecked;
  })();

  const checkTagProps = checked ? { theme: 'primary' as const, ...checkedProps } : { ...uncheckedProps };

  function handleClick(context: { e: MouseEvent }) {
    if (disabled) return;

    onClick?.(context);
    const next = !checked;

    if (tagCheckGroupCtx && value !== undefined) {
      tagCheckGroupCtx.onChange(String(value), next, {
        type: next ? 'check' : 'uncheck',
        e: context.e,
        value,
      });
      return;
    }

    const changeCtx: TdTagCheckChangeContext = { e: context.e, value: value ?? '' };

    if (!isControlled) setInternalChecked(next);
    onChange?.(next, changeCtx);
  }

  function handleKeydown(e: KeyboardEvent<HTMLDivElement>) {
    const code = e.code || e.key?.trim();
    const isCheckedCode = /^(Enter|\s)$/.test(code);
    if (isCheckedCode && !disabled) {
      e.preventDefault();
      const next = !checked;
      const context: TdTagCheckChangeContext = { e: e.nativeEvent, value: value ?? '' };
      if (!isControlled) setInternalChecked(next);
      onChange?.(next, context);
    }
  }

  let displayContent = content ?? children;
  if (Array.isArray(content)) {
    displayContent = checked ? content[0] : content[1];
  }

  return (
    <TTag
      ref={ref}
      data-slot="tag-check"
      data-checked={checked ? '' : undefined}
      tabIndex={disabled ? undefined : 0}
      disabled={disabled}
      size={size}
      onClick={handleClick}
      onKeyDown={handleKeydown}
      {...checkTagProps}
      {...restProps}
    >
      {displayContent}
    </TTag>
  );
});

TTagCheck.displayName = 'TTagCheck';

export default TTagCheck;
