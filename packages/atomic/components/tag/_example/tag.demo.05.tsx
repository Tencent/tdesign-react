import { useState } from 'react';
import { TagCheckGroup } from '../../..';

const styleB = { theme: 'default', variant: 'outline' } as const;
const styleC = { theme: 'primary', variant: 'outline' } as const;

const options = [
  { label: '标签1', value: 1 },
  { label: '标签2', value: 2 },
  { label: <span className="bg-yellow-500">标签3</span>, value: 3 },
  { label: '标签4', value: 4 },
  { label: '标签5', value: '5' },
  { label: '标签6', value: 6 },
];

const avatar = 'https://tdesign.gtimg.com/site/avatar.jpg';
const options2 = [
  { label: 'TAG_A', value: 1, avatar },
  { label: 'TAG_B', value: 2, avatar },
  { label: 'TAG_C', value: 3, avatar },
  { label: 'TAG_D', value: 4, avatar },
  { label: 'TAG_E', value: '5', avatar },
  { label: 'TAG_F', value: 6, avatar },
];

export default function TagDemo05() {
  const [checkTagValue1, setCheckTagValue1] = useState<(string | number)[]>([1]);
  const [checkTagValue2, setCheckTagValue2] = useState<(string | number)[]>([2]);
  const [checkTagValue3, setCheckTagValue3] = useState<(string | number)[]>([3]);
  const [checkTagValue4, setCheckTagValue4] = useState<(string | number)[]>([4, 6]);

  return (
    <div className="flex flex-col space-y-4">
      <div className="flex items-center gap-2">
        <label>StyleA</label>
        <TagCheckGroup value={checkTagValue1} onChange={setCheckTagValue1} options={options} />
      </div>

      <div className="flex items-center gap-2">
        <label>StyleB</label>
        <TagCheckGroup
          value={checkTagValue2}
          onChange={setCheckTagValue2}
          options={options}
          uncheckedProps={styleB}
          multiple
        />
      </div>

      <div className="flex items-center gap-2">
        <label>StyleC</label>
        <TagCheckGroup
          value={checkTagValue3}
          onChange={setCheckTagValue3}
          options={options}
          checkedProps={styleC}
          uncheckedProps={styleB}
          multiple
        />
      </div>

      <div className="flex items-center gap-2">
        <label>CustomContent</label>
        <TagCheckGroup
          value={checkTagValue4}
          onChange={setCheckTagValue4}
          options={options2}
          renderOption={(opt) => (
            <div className="flex items-center">
              <img src={opt.avatar} className="mr-1 size-4 rounded-sm align-[-4px]" />
              <span>
                {opt.label}({opt.value})
              </span>
            </div>
          )}
          checkedProps={styleC}
          uncheckedProps={styleB}
          multiple
        />
      </div>
    </div>
  );
}
