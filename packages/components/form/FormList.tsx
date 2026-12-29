import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { castArray, cloneDeep, get, isEqual, merge, set, unset } from 'lodash-es';
import log from '@tdesign/common-js/log/index';

import useLayoutEffect from '../hooks/useLayoutEffect';
import { FormListContext, useFormContext, useFormListContext } from './FormContext';
import { HOOK_MARK } from './hooks/useForm';
import { calcFieldValue, concatName, convertNameToArray, swap } from './utils';

import type { FormItemInstance } from './FormItem';
import type { FormListField, FormListFieldOperation, NamePath, TdFormListProps } from './type';

let globalKey = 0;

const FormList: React.FC<TdFormListProps> = (props) => {
  const { name, rules, children } = props;

  const {
    formMapRef,
    form,
    onFormItemValueChange,
    initialData: initialDataFromForm,
    resetType: resetTypeFromContext,
  } = useFormContext();
  const { fullPath: parentFullPath, initialData: parentInitialData, form: formOfParentFormList } = useFormListContext();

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
      key: (globalKey += 1),
      name: index,
      isListField: true,
    })),
  );

  // 最新的列表数据。同一事件中连续调用 add、remove、move 时，state 尚未更新，需要基于上一次操作的结果计算
  const latestRef = useRef({ fields, formListValue });
  latestRef.current = { fields, formListValue };
  useEffect(
    () => () => {
      // StrictMode 会重复执行挂载时的 effect，此处还原为首次渲染的数据，避免挂载时调用的 add 重复添加
      latestRef.current = { fields, formListValue };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // 暴露给 Form 的当前 FormList 实例
  const formListRef = useRef<FormItemInstance>(null);
  const initializedPath = useRef<string>();
  const mountChange = useRef<FormListField[]>();
  // 存储当前 FormList 下所有的 FormItem 实例
  const formListMapRef = useRef<Map<NamePath, React.RefObject<FormItemInstance>>>(new Map());

  const snakeName = []
    .concat(name)
    .filter((item) => item !== undefined)
    .toString(); // 转化 name

  const updateFormList = (newFields: any, newFormListValue: any) => {
    // 先更新 store，避免 React 17 非批量更新时新挂载的表单项读到旧值
    set(form?.store, fullPath, newFormListValue);
    latestRef.current = { fields: newFields, formListValue: newFormListValue };
    setFields(newFields);
    setFormListValue(newFormListValue);
    // 挂载时等父子列表都注册完毕再通知，保证 getFieldsValue 能读到完整表单
    if (initializedPath.current !== snakeName || mountChange.current) {
      mountChange.current = newFields;
    } else {
      onFormItemValueChange?.(calcFieldValue(fullPath, newFormListValue));
    }
  };

  const operation: FormListFieldOperation = {
    add(defaultValue?: any, insertIndex?: number) {
      const { fields, formListValue } = latestRef.current;
      const newFields = [...fields];
      const index = insertIndex ?? newFields.length;
      newFields.splice(index, 0, {
        key: (globalKey += 1),
        name: index,
        isListField: true,
      });
      // 重新计算插入位置之后所有元素的 name 索引
      newFields.forEach((field, index) => Object.assign(field, { name: index }));
      const newFormListValue = [...formListValue];
      newFormListValue.splice(index, 0, cloneDeep(defaultValue));
      updateFormList(newFields, newFormListValue);
    },
    remove(index: number | number[]) {
      const { fields, formListValue } = latestRef.current;
      const indices = castArray(index);
      const newFields = [...fields].filter((f) => !indices.includes(f.name)).map((field, i) => ({ ...field, name: i }));
      const newFormListValue = [...formListValue].filter((_, i) => !indices.includes(i));
      unset(form?.store, fullPath);
      updateFormList(newFields, newFormListValue);
    },
    move(from: number, to: number) {
      const { fields, formListValue } = latestRef.current;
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
    const { fields, formListValue } = latestRef.current;
    if (isEqual(formListValue, fieldData)) return;
    const newFieldData = [...fieldData];
    const newFields = newFieldData.map((_, index) => {
      const currField = fields[index];
      const oldItem = formListValue[index];
      const newItem = newFieldData[index];
      const noChange = currField && isEqual(oldItem, newItem);
      return {
        key: noChange ? currField.key : (globalKey += 1),
        name: index,
        isListField: true,
      };
    });

    Array.from(formListMapRef.current.values()).forEach((formItemRef) => {
      if (!formItemRef.current) return;
      const { name: childName } = formItemRef.current;
      const data = get(newFieldData, childName);
      if (data !== undefined) callback(formItemRef, data);
    });

    updateFormList(newFields, newFieldData);
  }

  // 在子组件的 useEffect 调用 add 前初始化数据，注册仍与 FormItem 同步以保留校验顺序
  useLayoutEffect(() => {
    if (!name || !formMapRef || initializedPath.current === snakeName) return;
    set(form?.store, fullPath, formListValue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snakeName]);

  useEffect(() => {
    if (!name || !formMapRef) return;
    initializedPath.current = snakeName;
    formMapRef.current.set(fullPath, formListRef);
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      formMapRef.current.delete(fullPath);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snakeName]);

  useEffect(() => {
    if (mountChange.current === fields) {
      mountChange.current = undefined;
      onFormItemValueChange?.(calcFieldValue(fullPath, formListValue));
    }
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
      // null 和 undefined 视为清空列表
      setListFields(fieldData ?? [], (formItemRef, data) => {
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
      if (resetType === 'initial') {
        const currentData = get(form?.store, fullPath);
        if (isEqual(currentData, initialData)) return;
        // store 中的值会随用户输入被直接修改，需要拷贝一份以保留初始值
        const newFormListValue = cloneDeep(initialData);
        set(form?.store, fullPath, newFormListValue);
        setFormListValue(newFormListValue);
        const newFields = initialData?.map((data, index) => ({
          data: { ...data },
          key: (globalKey += 1),
          name: index,
          isListField: true,
        }));
        latestRef.current = { fields: newFields, formListValue: newFormListValue };
        setFields(newFields);
      } else {
        // 重置为空
        unset(form?.store, fullPath);
        latestRef.current = { fields: [], formListValue: [] };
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
