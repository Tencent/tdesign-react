import { useState } from 'react';
import { Tag } from '../../..';

export default function TagDemo09() {
  const [color, setColor] = useState('#0052d9');

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <label className="text-sm">调整颜色查看效果:</label>
        <input
          type="color"
          value={`#${color
            .match(/\d+/g)
            ?.map((x) => parseInt(x, 10).toString(16).padStart(2, '0'))
            .join('')}`}
          onChange={(e) => {
            const hex = e.target.value;
            const r = parseInt(hex.slice(1, 3), 16);
            const g = parseInt(hex.slice(3, 5), 16);
            const b = parseInt(hex.slice(5, 7), 16);
            setColor(`rgb(${r}, ${g}, ${b})`);
          }}
          className="h-8 w-16 cursor-pointer rounded border"
        />
        <span className="text-xs text-gray-500">{color}</span>
      </div>
      <div className="flex flex-wrap gap-4">
        <Tag theme="primary" color={color}>
          默认
        </Tag>
        <Tag color={color} variant="light">
          浅色
        </Tag>
        <Tag color={color} variant="outline">
          outline
        </Tag>
        <Tag color={color} variant="light-outline">
          light-outline
        </Tag>
      </div>
    </div>
  );
}
