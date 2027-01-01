import React, { useRef, useState } from 'react';
import { formatPrecision } from '@tdesign/common-js/slider/utils';

import { accAdd } from '../_util/number';

import type { TdSliderProps } from './type';

interface SliderRangeTrackProps extends Pick<TdSliderProps, 'min' | 'max' | 'step' | 'onChange' | 'onChangeEnd'> {
  className: string;
  style: React.CSSProperties;
  vertical: boolean;
  value: number[];
  precision: number;
}

interface RangeDrag {
  pointerId: number;
  start: number;
  size: number;
  low: number;
  high: number;
  offset: number;
}

const SliderRangeTrack: React.FC<SliderRangeTrackProps> = (props) => {
  const { className, style, vertical, min, max, step, value, precision, onChange, onChangeEnd } = props;
  const drag = useRef<RangeDrag>(null);
  const suppressClick = useRef(false);
  const [dragging, setDragging] = useState(false);

  const position = (event: React.PointerEvent) => (vertical ? -event.clientY : event.clientX);

  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || event.isPrimary === false || drag.current) return;
    suppressClick.current = false;
    const { width, height } = event.currentTarget.parentElement.getBoundingClientRect();
    const size = vertical ? height : width;
    if (!size || max <= min || step <= 0) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      pointerId: event.pointerId,
      start: position(event),
      size,
      low: value[0],
      high: value[1],
      offset: 0,
    };
    setDragging(true);
  };

  const moveRange = (event: React.PointerEvent) => {
    const { current } = drag;
    if (!current || current.pointerId !== event.pointerId) return;
    const { start, size, low, high } = current;
    const distance = position(event) - start;
    // 点击时允许轻微抖动，拖动后忽略浏览器合成的 click。
    if (!suppressClick.current && Math.abs(distance) < 3) return;
    suppressClick.current = true;

    // 两个游标共用一个偏移量，避免在边界处缩短区间。
    const ticks = Math.round(((distance / size) * (max - min)) / step);
    const delta = formatPrecision(ticks * step, precision);
    const offset = Math.max(accAdd(min, -low), Math.min(accAdd(max, -high), delta));
    if (offset === current.offset) return;
    current.offset = offset;
    onChange([accAdd(low, offset), accAdd(high, offset)]);
  };

  const endDrag = (event: React.PointerEvent) => {
    const { current } = drag;
    if (!current || current.pointerId !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (event.type === 'pointerup' && current.offset !== 0 && (value[0] !== current.low || value[1] !== current.high)) {
      onChangeEnd?.(value);
    }
  };

  return (
    <div
      className={className}
      style={{
        ...style,
        cursor: dragging ? 'grabbing' : 'grab',
        touchAction: vertical ? 'pan-x' : 'pan-y',
      }}
      onPointerDown={startDrag}
      onPointerMove={moveRange}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      onClick={(event) => {
        if (suppressClick.current) {
          event.stopPropagation();
          suppressClick.current = false;
        }
      }}
    >
      <span style={{ position: 'absolute', inset: vertical ? '0 -8px' : '-8px 0' }} />
    </div>
  );
};

export default SliderRangeTrack;
