import type { TdAvatarRootContextBase } from '@tdesign/atomic-shared';
import { createContext, useContext } from 'react';

export interface TdAvatarRootContext extends TdAvatarRootContextBase {
  /** 图片加载失败时是否隐藏（由 Radix Avatar 消费方维护） */
  setHideOnFailed: (value: boolean) => void;
}

export const TAvatarRootContext = createContext<TdAvatarRootContext | null>(null);

export function useTAvatarRootContext() {
  const context = useContext(TAvatarRootContext);
  if (!context) {
    throw new Error('useTAvatarRootContext must be used within TAvatar.Root');
  }
  return context;
}
