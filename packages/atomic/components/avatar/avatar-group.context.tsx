import type { TdAvatarGroupContextBase } from '@tdesign/atomic-shared';
import { createContext, useContext } from 'react';

export type TdAvatarGroupContext = Required<TdAvatarGroupContextBase>;

export const TAvatarGroupContext = createContext<TdAvatarGroupContext | null>(null);

export function useTAvatarGroupContext() {
  return useContext(TAvatarGroupContext);
}
