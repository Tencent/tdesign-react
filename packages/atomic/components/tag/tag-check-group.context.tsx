import type { TdTagCheckGroupChangeContext, TdTagCheckGroupValue } from '@tdesign/atomic-shared';
import { createContext, useContext } from 'react';

export interface CheckTagGroupContextValue {
  getCheckedValues: () => TdTagCheckGroupValue;
  onChange: (tagValue: string, checked: boolean, ctx: TdTagCheckGroupChangeContext) => void;
}

export const TagCheckGroupContext = createContext<CheckTagGroupContextValue | null>(null);

export function useTagCheckGroupContext() {
  return useContext(TagCheckGroupContext);
}
