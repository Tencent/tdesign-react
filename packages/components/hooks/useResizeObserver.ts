import { canUseDocument } from '../_util/dom';
import useLatest from './useLatest';
import useIsomorphicLayoutEffect from './useLayoutEffect';

type ResizeTarget = Element | React.RefObject<Element | null>;

export default function useResizeObserver(
  target: ResizeTarget | ResizeTarget[] | null,
  callback: (data: ResizeObserverEntry[]) => void,
  enabled = true,
  box: ResizeObserverBoxOptions = 'content-box',
) {
  const callbackRef = useLatest(callback);

  useIsomorphicLayoutEffect(() => {
    if (!enabled || !target || !canUseDocument || !window.ResizeObserver) return;

    const elements = (Array.isArray(target) ? target : [target])
      .map((item) => ('nodeType' in item ? item : item.current))
      .filter((element): element is Element => element?.nodeType === Node.ELEMENT_NODE);
    if (!elements.length) return;

    const observer = new ResizeObserver((entries) => callbackRef.current(entries));
    elements.forEach((element) => observer.observe(element, { box }));
    return () => observer.disconnect();
  }, [target, enabled, box, callbackRef]);
}
