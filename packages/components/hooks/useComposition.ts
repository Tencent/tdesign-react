import { useRef } from 'react';

import { isIMEEvent } from '../_util/event';

import type { CompositionEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { TdInputProps } from '../input';

export default function useComposition() {
  const composingInput = useRef<EventTarget | null>(null);

  const onCompositionStartCapture = (e: CompositionEvent) => {
    composingInput.current = e.target;
  };

  const onCompositionEndCapture = () => {
    composingInput.current = null;
  };

  const isComposingKey = (e: KeyboardEvent) => {
    if (isIMEEvent(e)) return true;
    const input = composingInput.current;
    if (!(input instanceof Node)) return false;
    if (input === e.target) return true;

    // 在 document 上监听时，Shadow DOM 内的键盘事件会被重定向到宿主元素
    const root = input.getRootNode();
    return 'host' in root && root.host === e.target;
  };

  return {
    compositionProps: { onCompositionStartCapture, onCompositionEndCapture },
    isComposingKey,
  };
}

export function useInputComposition(inputProps?: TdInputProps) {
  const { compositionProps, isComposingKey } = useComposition();

  const onCompositionstart: TdInputProps['onCompositionstart'] = (value, context) => {
    compositionProps.onCompositionStartCapture(context.e);
    inputProps?.onCompositionstart?.(value, context);
  };

  const onCompositionend: TdInputProps['onCompositionend'] = (value, context) => {
    compositionProps.onCompositionEndCapture();
    inputProps?.onCompositionend?.(value, context);
  };

  return {
    onCompositionstart,
    onCompositionend,
    isComposingKey: (e: ReactKeyboardEvent) => isComposingKey(e.nativeEvent),
  };
}
