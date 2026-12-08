import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cloneDeep, get, isEqual } from 'lodash-es';

import { useFormContext } from '../FormContext';

import type { RegisteredFormItem } from '../FormItem';
import type { FormListField } from '../type';

type FieldPath = Array<string | number>;

export interface ListFieldBinding {
  key: string;
  mountChange?: { value: any };
  onChange: (value: any, trigger: string | undefined, commit: (value: any) => void) => void;
}

interface FieldUpdateSource {
  replaced: WeakSet<ListFieldBinding>;
  changed?: ReadonlySet<string>;
}

export interface ListFieldScope {
  getItemKey: (path: FieldPath) => string | undefined;
  sources: FieldUpdateSource[];
  bindField: (path: FieldPath, instance: RegisteredFormItem | null) => ListFieldBinding | undefined;
}

let globalKey = 0;

const pathKey = (path: FieldPath) => JSON.stringify(path.map(String));

export const createListField = (name: number, key = (globalKey += 1)): FormListField => ({
  name,
  key,
  isListField: true,
});

export function useListFieldUpdates(
  fullPath: FieldPath,
  fields: FormListField[],
  value: any[],
  parentScope?: ListFieldScope,
) {
  const { formMapRef } = useFormContext();
  const [replaced] = useState(() => new WeakSet<ListFieldBinding>());
  const pending = useRef<{
    fields: FormListField[];
    value: any[];
    changed: Set<string>;
    previous: ListFieldBinding[];
  }>();
  const parentKey = parentScope?.getItemKey(fullPath);
  const pathLength = fullPath.length;
  const key = pathKey(fullPath);

  const fieldScope = useMemo<ListFieldScope>(() => {
    const update = pending.current;
    const sources = [
      { replaced, changed: update?.fields === fields ? update.changed : undefined },
      ...(parentScope?.sources ?? []),
    ];
    const getItemKey = (path: FieldPath) => {
      const key = fields[path[pathLength]]?.key;
      return key === undefined ? undefined : `${parentKey ?? ''}/${key}`;
    };

    return {
      sources,
      getItemKey,
      bindField(path, instance) {
        const itemKey = getItemKey(path);
        if (itemKey === undefined) return;
        const fieldPath = pathKey(path);
        const key = `${itemKey}:${fieldPath}`;
        // 列表项 key 和字段路径相同，继续使用上一次已提交的绑定。
        if (instance?.listField?.key === key) return instance.listField;

        const changed = instance ? undefined : sources.find((source) => source.changed?.has(fieldPath))?.changed;
        const binding: ListFieldBinding = {
          key,
          onChange(value, trigger, commit) {
            if (sources.some((source) => source.replaced.has(binding))) return;
            if (changed?.has(fieldPath) && trigger !== 'initial') binding.mountChange = { value };
            commit(value);
          },
        };
        return binding;
      },
    };
  }, [fields, pathLength, parentKey, parentScope, replaced]);

  const cancelUpdate = useCallback(
    (keepFields?: FormListField[]) => {
      const update = pending.current;
      if (!update || update.fields === keepFields) return false;
      update.previous.forEach((binding) => replaced.delete(binding));
      update.changed.clear();
      pending.current = undefined;
      return true;
    },
    [replaced],
  );

  useEffect(() => {
    const update = pending.current;
    if (update?.fields === fields) {
      update.changed.clear();
      pending.current = undefined;
    }
  }, [fields]);

  useEffect(
    () => () => {
      cancelUpdate();
    },
    [key, cancelUpdate],
  );

  function startUpdate(nextValue: any[]) {
    const current = pending.current ?? { fields, value };
    if (isEqual(current.value, nextValue)) return;
    const nextFields = nextValue.map((item, index) =>
      createListField(index, isEqual(item, current.value[index]) ? current.fields[index]?.key : undefined),
    );
    cancelUpdate();
    const changed = new Set<string>();
    const previous: ListFieldBinding[] = [];
    // 嵌套 FormList 注册在同一个 Form 中，只处理这次更换 key 的已挂载字段
    for (const [listPath, { current: list }] of formMapRef.current) {
      if (
        !list?.isFormList ||
        listPath.length < fullPath.length ||
        !fullPath.every((part, i) => String(listPath[i]) === String(part))
      ) {
        continue;
      }
      for (const [fieldPath, { current: item }] of list.formListMapRef.current) {
        const relative = fieldPath.slice(fullPath.length);
        const [index] = relative;
        if (!item || fields[index]?.key === nextFields[index]?.key) continue;
        if (item.listField) {
          replaced.add(item.listField);
          previous.push(item.listField);
        }
        if (nextFields[index] && !isEqual(item.value, get(nextValue, relative))) changed.add(pathKey(fieldPath));
      }
    }
    pending.current = { fields: nextFields, value: cloneDeep(nextValue), changed, previous };
    return pending.current;
  }

  return { fieldScope, startUpdate, cancelUpdate };
}
