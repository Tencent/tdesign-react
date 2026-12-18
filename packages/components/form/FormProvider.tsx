import React, { useCallback, useContext, useMemo, useRef } from 'react';

import { usePersistFn } from '../hooks/usePersistFn';

import type { FormInstanceFunctions, TdFormProviderProps } from './type';

export interface FormProviderProps extends TdFormProviderProps {
  children?: React.ReactNode;
}

interface FormProviderContextValue {
  registerForm: (name: string, form: FormInstanceFunctions) => () => void;
  createFormSubmitHandler: (
    name: string,
    values: Record<string, any>,
    form: FormInstanceFunctions,
  ) => (() => void) | undefined;
}

export const FormProviderContext = React.createContext<FormProviderContextValue>(null);

const FormProvider: React.FC<FormProviderProps> = ({ children, onFormSubmit }) => {
  const parent = useContext(FormProviderContext);
  const formsRef = useRef(new Map<string, FormInstanceFunctions>());

  const registerForm = useCallback(
    (name: string, form: FormInstanceFunctions) => {
      formsRef.current.set(name, form);
      const unregisterParent = parent?.registerForm(name, form);
      return () => {
        // 同名表单替换时，旧实例的清理不能移除新实例
        if (formsRef.current.get(name) === form) formsRef.current.delete(name);
        unregisterParent?.();
      };
    },
    [parent],
  );

  const createFormSubmitHandler = usePersistFn(
    (name: string, values: Record<string, any>, form: FormInstanceFunctions) => {
      // 异步校验期间表单可能已卸载、改名，或被新的同名实例替换
      if (formsRef.current.get(name) !== form) return;
      const forms = Object.fromEntries(formsRef.current);
      // 先固定各层的通知和快照，避免局部回调同步卸载页面后丢失祖先通知
      const notifyParent = parent?.createFormSubmitHandler(name, values, form);
      return () => {
        onFormSubmit?.(name, values, { forms });
        notifyParent?.();
      };
    },
  );

  const context = useMemo(() => ({ registerForm, createFormSubmitHandler }), [registerForm, createFormSubmitHandler]);

  return <FormProviderContext.Provider value={context}>{children}</FormProviderContext.Provider>;
};

FormProvider.displayName = 'FormProvider';

export default FormProvider;
