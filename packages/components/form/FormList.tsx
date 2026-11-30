import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { castArray, cloneDeep, get, isEqual, merge, set, unset } from 'lodash-es';
import log from '@tdesign/common-js/log/index';

import { FormListContext, useFormContext, useFormListContext } from './FormContext';
import { HOOK_MARK } from './hooks/useForm';
import { createListField, useListFieldUpdates } from './hooks/useListFieldUpdates';
import { calcFieldValue, concatName, convertNameToArray, swap } from './utils';

import type { FormItemInstance, FormItemMap } from './FormItem';
import type { FormListField, FormListFieldOperation, TdFormListProps } from './type';

const FormList: React.FC<TdFormListProps> = (props) => {
  const { name, rules, children } = props;

  const {
    formMapRef,
    form,
    onFormItemValueChange,
    initialData: initialDataFromForm,
    resetType: resetTypeFromContext,
  } = useFormContext();
  const {
    fullPath: parentFullPath,
    fieldScope: parentScope,
    initialData: parentInitialData,
    form: formOfParentFormList,
  } = useFormListContext();

  const isSameForm = useMemo(() => isEqual(form, formOfParentFormList), [form, formOfParentFormList]);
  const validParentFullPath = isSameForm ? parentFullPath : undefined;

  const fullPath = concatName(validParentFullPath, name);

  const initialData = useMemo(() => {
    let propsInitialData;
    if (props.initialData) {
      propsInitialData = props.initialData;
    } else if (validParentFullPath && parentInitialData) {
      const relativePath = fullPath.slice(convertNameToArray(validParentFullPath).length);
      propsInitialData = get(parentInitialData, relativePath);
    } else {
      propsInitialData = get(initialDataFromForm, fullPath);
    }
    return cloneDeep(propsInitialData || []);
  }, [props.initialData, fullPath, validParentFullPath, parentInitialData, initialDataFromForm]);

  const [formListValue, setFormListValue] = useState(() => get(form?.store, fullPath) || cloneDeep(initialData));

  const [fields, setFields] = useState<FormListField[]>(() =>
    formListValue.map((data, index) => ({
      data: { ...data },
      ...createListField(index),
    })),
  );

  const lastWrittenListRef = useRef<any[]>();
  const { fieldScope, startUpdate, cancelUpdate } = useListFieldUpdates(
    fullPath,
    fields,
    formListValue,
    isSameForm ? parentScope : undefined,
  );

  // 暴露给 Form 的当前 FormList 实例
  const formListRef = useRef<FormItemInstance>(null);
  // 存储当前 FormList 下所有的 FormItem 实例
  const formListMapRef = useRef<FormItemMap>(new Map());

  const snakeName = []
    .concat(name)
    .filter((item) => item !== undefined)
    .toString(); // 转化 name

  const updateFormList = (newFields: FormListField[], newFormListValue: any[], changedValue = newFormListValue) => {
    cancelUpdate(newFields);
    // React 17 的异步更新不会自动批处理，新行首次渲染前先同步 store
    lastWrittenListRef.current = newFormListValue;
    set(form?.store, fullPath, newFormListValue);
    setFields(newFields);
    setFormListValue(newFormListValue);
    onFormItemValueChange?.(calcFieldValue(fullPath, changedValue));
  };

  const operation: FormListFieldOperation = {
    add(defaultValue?: any, insertIndex?: number) {
      const newFields = [...fields];
      const index = insertIndex ?? newFields.length;
      newFields.splice(index, 0, createListField(index));
      // 重新计算插入位置之后所有元素的 name 索引
      newFields.forEach((field, index) => Object.assign(field, { name: index }));
      const newFormListValue = [...formListValue];
      newFormListValue.splice(index, 0, cloneDeep(defaultValue));
      updateFormList(newFields, newFormListValue);
    },
    remove(index: number | number[]) {
      const indices = castArray(index);
      const newFields = [...fields].filter((f) => !indices.includes(f.name)).map((field, i) => ({ ...field, name: i }));
      const newFormListValue = [...formListValue].filter((_, i) => !indices.includes(i));
      unset(form?.store, fullPath);
      updateFormList(newFields, newFormListValue);
    },
    move(from: number, to: number) {
      const newFields = [...fields];
      const newFormListValue = [...formListValue];
      swap(newFields, from, to);
      swap(newFormListValue, from, to);
      newFields[from].name = from;
      newFields[to].name = to;
      updateFormList(newFields, newFormListValue);
    },
  };

  function setListFields(fieldData: any[], callback: Function) {
    const update = startUpdate(fieldData);
    if (!update) return;
    Array.from(formListMapRef.current.values()).forEach((formItemRef) => {
      if (!formItemRef.current) return;
      const { name: childName } = formItemRef.current;
      const data = get(update.value, childName);
      if (data !== undefined) callback(formItemRef, data);
    });
    updateFormList(update.fields, update.value, fieldData);
  }

  useEffect(() => {
    if (!name || !formMapRef) return;
    formMapRef.current.set(fullPath, formListRef);
    const lastWrittenList = lastWrittenListRef.current;
    if (!lastWrittenList || get(form?.store, fullPath) !== lastWrittenList) {
      set(form?.store, fullPath, formListValue);
    }
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      formMapRef.current.delete(fullPath);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snakeName]);

  useEffect(() => {
    // fields 变化通知 watch 事件
    form?.getInternalHooks?.(HOOK_MARK)?.notifyWatch?.(name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, snakeName, fields]);

  useImperativeHandle(formListRef, (): FormItemInstance => ({
    name,
    fullPath,
    value: formListValue,
    initialData,
    isFormList: true,
    formListMapRef,
    getValue: () => cloneDeep(get(form?.store, fullPath)),
    validate: (trigger = 'all') => {
      const resultList = [];
      const validates = [...formListMapRef.current.values()].map((formItemRef) =>
        formItemRef?.current?.validate?.(trigger),
      );
      return new Promise((resolve) => {
        Promise.all(validates).then((validateResult) => {
          validateResult.forEach((result) => {
            if (typeof result !== 'object') return;
            const errorValue = Object.values(result)[0];
            merge(resultList, errorValue);
          });
          const errorItems = validateResult.filter((item) => {
            if (typeof item !== 'object') return;
            return Object.values(item)[0] !== true;
          });
          if (errorItems.length) {
            resolve({ [snakeName]: resultList });
          } else {
            resolve({ [snakeName]: true });
          }
        });
      });
    },
    // TODO 支持局部更新数据
    setValue: (fieldData) => {
      setListFields(fieldData, (formItemRef, data) => {
        formItemRef?.current?.setValue?.(data);
      });
    },
    setField: (fieldData) => {
      const { value, status } = fieldData;
      const currentValue = get(form?.store, fullPath) || [];
      if (isEqual(currentValue, value)) return;
      setListFields(value, (formItemRef, data) => {
        formItemRef?.current?.setField?.({ value: data, status });
      });
    },
    resetField: (type) => {
      const resetType = type || resetTypeFromContext;
      const hadPendingUpdate = cancelUpdate();
      if (resetType === 'initial') {
        const currentData = get(form?.store, fullPath);
        if (!hadPendingUpdate && isEqual(currentData, initialData)) return;
        const resetValue = cloneDeep(initialData);
        set(form?.store, fullPath, resetValue);
        setFormListValue(resetValue);
        const newFields = initialData?.map((data, index) => ({
          data: { ...data },
          ...createListField(index),
        }));
        setFields(newFields);
      } else {
        // 重置为空
        unset(form?.store, fullPath);
        setFormListValue([]);
        setFields([]);
      }
    },
    setValidateMessage: (fieldData) => {
      [...formListMapRef.current.values()].forEach((formItemRef) => {
        if (!formItemRef.current) return;

        const { name } = formItemRef.current;
        const data = get(fieldData, name);

        formItemRef?.current?.setValidateMessage?.(data);
      });
    },
    resetValidate: () => {
      [...formListMapRef.current.values()].forEach((formItemRef) => {
        formItemRef?.current?.resetValidate?.();
      });
    },
  }));

  if (typeof children !== 'function') {
    log.error('Form', `FormList's children must be a function!`);
    return null;
  }

  return (
    <FormListContext.Provider
      value={{
        name,
        fullPath,
        fieldScope,
        rules,
        formListMapRef,
        initialData,
        form,
      }}
    >
      {children(fields, operation)}
    </FormListContext.Provider>
  );
};

FormList.displayName = 'FormList';

export default FormList;
