import type { ReactNode } from 'react';
import type {
  TdTagCheckGroupChangeContext,
  TdTagCheckGroupOption,
  TdTagCheckGroupPropsBase,
  TdTagCheckGroupValue,
} from '@tdesign/atomic-shared';
import type { CheckTagGroupContextValue } from './tag-check-group.context';
import { forwardRef, isValidElement, useMemo, useState } from 'react';
import { cx, isString } from '@tdesign/atomic-shared';
import { tagClassMap } from './tag.variants';
import TagCheck from './tag-check';
import { TagCheckGroupContext } from './tag-check-group.context';

export interface TdTagCheckGroupProps extends TdTagCheckGroupPropsBase<ReactNode> {
  children?: ReactNode;
  className?: string;
  /** 自定义选项渲染函数,优先级高于 option.label */
  renderOption?: (option: TdTagCheckGroupOption<ReactNode>) => ReactNode;
  /**
   * 选中的标签值列表（受控）
   * @default []
   */
  value?: TdTagCheckGroupValue;
  /**
   * 默认选中的标签值列表（非受控）
   * @default []
   */
  defaultValue?: TdTagCheckGroupValue;
  /** 选中状态变化时触发 */
  onChange?: (value: TdTagCheckGroupValue, context: TdTagCheckGroupChangeContext) => void;
}

export const TTagCheckGroup = forwardRef<HTMLDivElement, TdTagCheckGroupProps>((props, ref) => {
  const {
    value: controlledValue,
    defaultValue,
    multiple,
    options,
    renderOption,
    onChange,
    children,
    className,
    checkedProps,
    uncheckedProps,
  } = props;

  const isControlled = controlledValue !== undefined;
  const [innerValue, setInnerValue] = useState<string[]>((defaultValue ?? []).map(String));

  const getCheckedValues = () => (isControlled ? controlledValue : innerValue);

  function handleCheckTagChange(tagValue: string, checked: boolean, ctx: TdTagCheckGroupChangeContext) {
    const current = getCheckedValues();
    const next = (() => {
      if (checked) return multiple ? [...current, tagValue] : [tagValue];
      return multiple ? current.filter((v) => v !== tagValue) : [];
    })().map(String);
    if (!isControlled) setInnerValue(next);
    onChange?.(next, ctx);
  }

  const contextValue = useMemo<CheckTagGroupContextValue>(
    () => ({
      getCheckedValues,
      onChange: handleCheckTagChange,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isControlled, controlledValue, innerValue, multiple, onChange],
  );

  return (
    <TagCheckGroupContext.Provider value={contextValue}>
      <div ref={ref} data-slot="tag-check-group" className={cx(tagClassMap.checkGroup, className)}>
        {options?.map((option) => {
          let optionContent: ReactNode;
          if (renderOption) {
            optionContent = renderOption(option);
          } else if (isValidElement(option.label) || isString(option.label)) {
            optionContent = option.label;
          } else {
            optionContent = String(option.value);
          }
          return (
            <TagCheck
              key={option.value}
              size={option.size}
              value={option.value}
              disabled={option.disabled}
              data-value={String(option.value)}
              checkedProps={checkedProps}
              uncheckedProps={uncheckedProps}
            >
              {optionContent}
            </TagCheck>
          );
        })}
        {children}
      </div>
    </TagCheckGroupContext.Provider>
  );
});

TTagCheckGroup.displayName = 'TTagCheckGroup';

export default TTagCheckGroup;
