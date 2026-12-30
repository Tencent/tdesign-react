import { useState } from 'react';
import { TagCheck } from '../../..';

const styleB = {
  theme: 'default',
  variant: 'outline',
} as const;

const styleC = {
  theme: 'primary',
  variant: 'outline',
} as const;

export default function TagDemo04() {
  const [checked1, setChecked1] = useState(false);
  const [checked2, setChecked2] = useState(false);
  const [checked3, setChecked3] = useState(false);

  return (
    <div className="flex flex-col space-y-4">
      <div className="flex items-center gap-2">
        <span>StyleA</span>
        <TagCheck checked={checked1} onChange={setChecked1} className="mr-8">
          选中/未选态
        </TagCheck>
        <TagCheck checked={true}>选中态</TagCheck>
        <TagCheck checked={false}>未选态</TagCheck>
        <TagCheck checked={true} disabled>
          选中禁用
        </TagCheck>
        <TagCheck checked={false} disabled>
          未选禁用
        </TagCheck>
      </div>

      <div className="flex items-center gap-2">
        <span>StyleB</span>
        <TagCheck checked={checked2} onChange={setChecked2} uncheckedProps={styleB} className="mr-8">
          选中/未选态
        </TagCheck>
        <TagCheck checked={true}>选中态</TagCheck>
        <TagCheck checked={false} uncheckedProps={styleB}>
          未选态
        </TagCheck>
        <TagCheck checked={true} disabled>
          选中禁用
        </TagCheck>
        <TagCheck checked={false} disabled uncheckedProps={styleB}>
          未选禁用
        </TagCheck>
      </div>

      <div className="flex items-center gap-2">
        <span>StyleC</span>
        <TagCheck
          checked={checked3}
          onChange={setChecked3}
          checkedProps={styleC}
          uncheckedProps={styleB}
          className="mr-8"
        >
          Outline Tag
        </TagCheck>
        <TagCheck checked={true} checkedProps={styleC}>
          Checked
        </TagCheck>
        <TagCheck checked={false} uncheckedProps={styleB}>
          Unchecked
        </TagCheck>
        <TagCheck checked={true} disabled checkedProps={styleC}>
          Disabled
        </TagCheck>
        <TagCheck checked={false} disabled uncheckedProps={styleB}>
          Disabled
        </TagCheck>
      </div>
    </div>
  );
}
